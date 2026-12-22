"""手机版快照：把策略工作台里“今日信号 / 前向跟踪 / 我的持仓”（另带研究线 E6 的前向记录，见 _e6_view）算成一份加密的 JSON，推到自己的服务器，
手机上的网页（PWA，源码在 web/mobile_bench/）下载后在本地解密显示。

  * 只读：手机页只显示，没有任何写入；持仓仍然只在本机录入、修改；
  * 数据在本机加密后才离开电脑（AES-256-GCM，口令经 PBKDF2-SHA256 派生密钥）；服务器上只有静态页面和密文，看不到持仓和信号；
  * 口令存在 <output>/_home/mobile_passphrase（权限 600），推送配置存在 <output>/_home/mobile_publish.json；都在 artifacts/ 里，不进 git；
  * 每次数据变新、台账记完（autorecord.run_if_new）后自动推一次；持仓改了想立刻看到，手动：
        python -m quantlab.dipbuy.mobile_export push --output artifacts
  * 除了结算前向记录（沿用工作台的 settle_ledger，和打开页面时做的事一样）之外，不改任何状态。
"""
from __future__ import annotations

import csv
import gzip
import hashlib
import shlex
import base64
import json
import math
import re
import os
import secrets
import subprocess
import tempfile
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import numpy as np

from quantlab.dipbuy import autorecord, engine, fusion, industry, mobile_overview, portfolio, tracker

SNAPSHOT_FORMAT = 'niuniu-mobile-snapshot-v1'
ENVELOPE_FORMAT = 'niuniu-mobile-envelope-v1'
CONFIG_FORMAT = 'niuniu-mobile-publish-v1'
KDF_ITERATIONS = 300_000
MIN_PASSPHRASE = 12
MAX_LIST = 40            # 信号里的长列表（行业、候选…）手机上只看前面这些
MAX_CURVE = 400          # 净值曲线最多这么多个点
MAX_RECORDS = 12         # 每本台账给手机最近这么多条记录
MAX_TRADES = 30
FUSION_VARIANTS = ('D', 'D1', 'D2', 'D3', 'D4')
KIND_OF = {'D': 'fusion', 'D1': 'fusion1', 'D2': 'fusion2', 'D3': 'fusion3', 'D4': 'fusion4'}
# 策略 F（组合层，用户 2026-10-21 定名）：E6 一份 + D4 一份，每月第一个开市日调回比例。值 = E6 那份占总资产的比例
F_SPLIT = {'F1': 0.30, 'F2': 0.50}
F_FILTER = ('F3', 'F4', 'F5', 'F5-1', 'F5-2', 'F5-4', 'F6')   # F3（10-21）、F4（10-22）、F5（10-23）、F6（10-27）、F5-1（10-29 用户定名，候选）：不是两份钱的组合，是 E6 全仓一只票再加条件；没有 D4 那份、不调仓
# F5-1 = F5 + 持仓日开板放巨量就卖：同 F5，只收汇总数字（量比按本地逐笔算，逐笔数据不进快照）
# F6 = F5 + 下单那一刻别的昨日涨停一只都没封就不买：同 F5，只收汇总数字
# F5 = F4 的日子 + 30 秒涨速提前买：成交按本地逐笔数据推断，这里只收汇总数字（用户 10-23 同意），逐笔数据不进快照


# ---------------------------------------------------------------- 文件与配置
def _home(output) -> Path:
    return Path(output).resolve() / '_home'


def _config_path(output) -> Path:
    return _home(output) / 'mobile_publish.json'


def _passphrase_path(output) -> Path:
    return _home(output) / 'mobile_passphrase'


def _write_private(path: Path, text: str) -> None:
    if path.parent.is_symlink() or path.is_symlink():
        raise ValueError('目录或文件不能是符号链接')
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + '.tmp')
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8') as f:
        f.write(text)
    os.replace(tmp, path)
    os.chmod(path, 0o600)


def load_config(output) -> dict | None:
    """没配置（或配置不完整）返回 None。配置：{host, remote_dir, url}；host 是 ssh 能直接连的地址，如 root@1.2.3.4。"""
    path = _config_path(output)
    if not path.is_file() or path.is_symlink():
        return None
    try:
        value = json.loads(path.read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return None
    if not isinstance(value, dict) or value.get('format') != CONFIG_FORMAT:
        return None
    if not all(isinstance(value.get(k), str) and value[k] for k in ('host', 'remote_dir')):
        return None
    config = dict(host=value['host'], remote_dir=value['remote_dir'], url=value.get('url') or '', enabled=bool(value.get('enabled', True)))

    if value.get('share_live_status') is True:
        config['share_live_status'] = True
    if value.get('compress') is True:          # 线上页面到 v116 之后才能打开
        config['compress'] = True
    return config


def save_config(output, *, host: str, remote_dir: str, url: str = '', enabled: bool = True) -> dict:
    if not host or any(c in host for c in ' ;&|$`\'"\n'):
        raise ValueError('host 不合法')
    if not remote_dir.startswith('/') or any(c in remote_dir for c in ' ;&|$`\'"\n') or '..' in remote_dir:
        raise ValueError('remote_dir 必须是不含空格和特殊字符的绝对路径')
    value = dict(format=CONFIG_FORMAT, host=host, remote_dir=remote_dir.rstrip('/'), url=url, enabled=bool(enabled))
    previous = load_config(output) or {}
    if previous.get('share_live_status') and all(previous.get(k)==value[k] for k in ('host','remote_dir','url')):
        value['share_live_status'] = True
    if previous.get('compress') and all(previous.get(k)==value[k] for k in ('host','remote_dir','url')):
        value['compress'] = True
    _write_private(_config_path(output), json.dumps(value, ensure_ascii=False, indent=1))
    return value


def load_passphrase(output) -> str | None:
    env = os.environ.get('NIUNIU_MOBILE_PASSPHRASE')
    if env:
        return env
    path = _passphrase_path(output)
    if not path.is_file() or path.is_symlink():
        return None
    text = path.read_text(encoding='utf-8').strip()
    return text or None


def set_passphrase(output, passphrase: str | None = None) -> str:
    """不给口令就随机生成一个（4 组 4 位小写字母数字，约 82 位熵，手机上好输入）。已有口令会被换掉，手机要重新输入。"""
    if passphrase is None:
        alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
        passphrase = '-'.join(''.join(secrets.choice(alphabet) for _ in range(4)) for _ in range(4))
    if len(passphrase) < MIN_PASSPHRASE:
        raise ValueError(f'口令至少 {MIN_PASSPHRASE} 位')
    _write_private(_passphrase_path(output), passphrase + '\n')
    return passphrase


# ---------------------------------------------------------------- 加密
def _derive(passphrase: str, salt: bytes, iterations: int) -> bytes:
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
    return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=iterations).derive(passphrase.encode('utf-8'))


def _b64(data: bytes) -> str:
    return base64.b64encode(data).decode('ascii')


def encrypt_snapshot(snapshot: dict, passphrase: str, *, iterations: int = KDF_ITERATIONS, compress: bool = False) -> dict:
    """AES-256-GCM。每次随机盐和随机 12 字节 iv；格式串当作附加认证数据，页面解密时用同一个。

    密文几乎压不动，compress=True 先 gzip 再加密，信封多一个 zip 字段；页面 v116 起认识它。"""
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    if len(passphrase) < MIN_PASSPHRASE:
        raise ValueError(f'口令至少 {MIN_PASSPHRASE} 位')
    salt, iv = os.urandom(16), os.urandom(12)
    key = _derive(passphrase, salt, iterations)
    plain = json.dumps(snapshot, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    if compress:
        plain = gzip.compress(plain, 6, mtime=0)
    ct = AESGCM(key).encrypt(iv, plain, ENVELOPE_FORMAT.encode('ascii'))
    env = dict(format=ENVELOPE_FORMAT, kdf='PBKDF2-SHA256', iterations=int(iterations), salt=_b64(salt), iv=_b64(iv), ct=_b64(ct),
               generated_at=snapshot.get('generated_at'), data_date=snapshot.get('data_date'))
    if compress:
        env['zip'] = 'gzip'
    return env


def decrypt_envelope(envelope: dict, passphrase: str) -> dict:
    """和手机页做的事一样；主要给测试用。口令错或内容被改都会抛 ValueError。"""
    from cryptography.exceptions import InvalidTag
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    if envelope.get('format') != ENVELOPE_FORMAT or envelope.get('zip') not in (None, 'gzip'):
        raise ValueError('不是手机快照')
    key = _derive(passphrase, base64.b64decode(envelope['salt']), int(envelope['iterations']))
    try:
        plain = AESGCM(key).decrypt(base64.b64decode(envelope['iv']), base64.b64decode(envelope['ct']), ENVELOPE_FORMAT.encode('ascii'))
    except InvalidTag as exc:
        raise ValueError('口令不对，或内容被改过') from exc
    if envelope.get('zip'):
        plain = gzip.decompress(plain)
    return json.loads(plain.decode('utf-8'))


# ---------------------------------------------------------------- 组装快照
def _clean(x):
    """变成纯 JSON：numpy 标量转 Python、NaN/inf 变 None。"""
    if isinstance(x, dict):
        return {str(k): _clean(v) for k, v in x.items()}
    if isinstance(x, (list, tuple, set)):
        return [_clean(v) for v in x]
    if isinstance(x, np.ndarray):
        return _clean(x.tolist())
    if isinstance(x, (bool, np.bool_)):
        return bool(x)
    if isinstance(x, (int, np.integer)):
        return int(x)
    if isinstance(x, (float, np.floating)):
        f = float(x)
        return f if math.isfinite(f) else None
    if x is None or isinstance(x, str):
        return x
    return str(x)


def _trim(sig: dict) -> dict:
    """顶层的长列表只留前 MAX_LIST 个，并记下总数。"""
    out = {}
    for k, v in sig.items():
        if isinstance(v, list) and len(v) > MAX_LIST:
            out[k] = v[:MAX_LIST]
            out[k + '_total'] = len(v)
        else:
            out[k] = v
    return out


def _curve(dates, equity) -> dict:
    n = len(dates)
    step = max(1, math.ceil(n / MAX_CURVE))
    idx = list(range(0, n, step))
    if idx and idx[-1] != n - 1:
        idx.append(n - 1)
    return dict(dates=[str(dates[i]) for i in idx], equity=[None if equity[i] is None else round(float(equity[i]), 4) for i in idx])


def _forward_view(output, panel, cls, kind: str) -> dict:
    try:
        settled = tracker.settle_ledger(output, panel, kind=kind)
        if kind == 'market':
            pf = tracker.forward_portfolio(output, panel)
        elif kind == 'industry':
            pf = tracker.forward_portfolio(output, panel, kind='industry', features=lambda cfg: industry.build_inputs(panel, cfg, cls)[:2])
        else:
            pf = fusion.forward_portfolio(output, panel, cls, kind=kind)
    except Exception as exc:       # 一本算不出来不影响其它几本
        return dict(error=f'{type(exc).__name__}: {exc}')
    ledger = settled['ledger']
    records = []
    for r in reversed(settled['records'][-MAX_RECORDS:]):
        res = r.get('result') or {}
        records.append(dict(signal_date=r.get('signal_date'), status=r.get('status'), z=r.get('z'), fired=r.get('fired'),
                            n_picks=len(r.get('picks') or []), mean_ret=res.get('mean_ret'), mean_mtm=res.get('mean_mtm'),
                            n_filled=res.get('n_filled'), n_closed=res.get('n_closed'),
                            rows=[{k: p.get(k) for k in ('sleeve', 'code', 'name', 'ret', 'mtm', 'status', 'in_plan', 'entry_date', 'exit_date')}
                                  for p in (res.get('rows') or r.get('picks') or []) if p.get('in_plan', True)][:MAX_FORWARD_ROWS]))
    view = dict(start_date=ledger.get('start_date'), config_hash=ledger.get('config_hash'), summary=settled['summary'], records=records)
    if pf:
        view['portfolio'] = dict(start_date=pf['start_date'], curve=_curve(pf['dates'], pf['equity']), summary=pf['summary'],
                                 mismatched=pf.get('mismatched') or [], open_positions=(pf.get('open_positions') or [])[:MAX_LIST],
                                 trades=(pf.get('trades') or [])[-MAX_TRADES:], n_trades=len(pf.get('trades') or []))
    return _clean(view)


def _signal_view(kind: str, panel, cls, names, equity) -> dict:
    try:
        if kind in KIND_OF.values():
            cfg = {'fusion': fusion.default_config, 'fusion1': fusion.d1_config, 'fusion2': fusion.d2_config,
                   'fusion3': fusion.d3_config, 'fusion4': fusion.d4_config}[kind]()
            inp = fusion.build_inputs(panel, cfg, cls)
            sig = fusion.latest_fusion_signal(panel, inp, cfg, equity=equity, names=names)
            return _clean(_trim(sig))
        sig, _ = autorecord.build_signal(kind, panel, cls, names)
        return _clean(_trim(sig))
    except Exception as exc:
        return dict(error=f'{type(exc).__name__}: {exc}')


def _holdings_view(output, panel, cls, names, today: date) -> dict:
    data = portfolio.load(output)
    equity = data['equity_wan'] * 1e4
    plans = {}
    rows = None
    keys = ('data_date', 'plan_day', 'stale', 'sells', 'buys', 'spares', 'sleeves', 'notes',
            'invested_after', 'proceeds', 'new_money', 'gate_open', 'fired', 'hold_days')
    d4 = None
    for variant in FUSION_VARIANTS:
        try:
            cfg = fusion.config_for(variant)
            inp = fusion.build_inputs(panel, cfg, cls)
            plan = portfolio.plan_operations(panel, inp, cfg, data['holdings'], equity=equity, names=names, today=today)
        except Exception as exc:
            plans[variant] = dict(error=f'{type(exc).__name__}: {exc}')
            continue
        if variant == 'D4':
            d4 = (cfg, inp)
        if rows is None:
            rows = plan['holdings']
        plans[variant] = {k: plan[k] for k in keys}
    # 策略 F：D4 那份钱 = 总资产 ×（1 − E6 的比例），按这份钱照 D4 的规则算明天的买卖；E6 那份不在这里（9:25 提醒里算）
    for fid, w in F_SPLIT.items():
        if d4 is None:
            plans[fid] = dict(error='D4 没算出来，F 的 D4 那份也算不出来')
            continue
        try:
            plan = portfolio.plan_operations(panel, d4[1], d4[0], data['holdings'], equity=equity * (1 - w), names=names, today=today)
        except Exception as exc:
            plans[fid] = dict(error=f'{type(exc).__name__}: {exc}')
            continue
        p = {k: plan[k] for k in keys}
        p['notes'] = [f'{fid}：D4 那份 = 总资产 × {1 - w:.0%} = {equity * (1 - w) / 1e4:,.1f} 万，按这份钱照 D4 的规则算；'
                      f'E6 那份 = 总资产 × {w:.0%} = {equity * w / 1e4:,.1f} 万，买卖看 9:25 的提醒。'
                      '如果 E6 那只票也录进了持仓又没标层，它会被当成占用 D4 那份的钱。'] + list(p.get('notes') or [])
        p['f'] = dict(w_e6=w, w_d4=round(1 - w, 4), e6_amount=equity * w, d4_amount=equity * (1 - w))
        plans[fid] = p
    return _clean(dict(equity_wan=data['equity_wan'], n_holdings=len(data['holdings']), holdings=rows or [], plans=plans))


E6_FORMAT = 'niuniu-e6-forward-v1'
E6_SOURCE = Path('/Volumes/Lexar/niuniu-research-ext/e6_fwd_2026Q4/e6_fwd_mobile.json')
MAX_E6_SIGNALS = 40


def _e6_view(path=None):
    """策略 E6（龙头扫板，研究中）的前向记录。研究目录里的记录器每个交易日 19:00 写 e6_fwd_mobile.json，这里只挑展示要用的部分带上。
    文件不在返回 None（手机页那一栏显示"还没有"）；读坏了、格式不对给 error，不影响别的页。路径可用环境变量 NIUNIU_E6_FORWARD 改。"""
    p = Path(path or os.environ.get('NIUNIU_E6_FORWARD') or E6_SOURCE)
    if not p.is_file():
        return None
    try:
        value = json.loads(p.read_text(encoding='utf-8'))
    except (OSError, ValueError) as exc:
        return dict(error=f'{type(exc).__name__}: {exc}')
    if not isinstance(value, dict) or value.get('format') != E6_FORMAT:
        return dict(error='E6 前向记录的格式不认识')
    out = {k: value.get(k) for k in ('generated_at', 'data_date', 'fwd_start', 'summary', 'next', 'n_signals')}
    signals = [r for r in (value.get('signals') or []) if isinstance(r, dict)]
    out['signals'] = signals[:MAX_E6_SIGNALS]
    out['holding'] = [r for r in signals if str(r.get('status') or '').startswith('持有中')]
    out['curve'] = _e6_curve(p.parent / E6_CURVE_NAME)
    out['live'] = _e6_live(p.parent / E6_LIVE_NAME)
    return _clean(out)


E6_LIVE_FORMAT = 'niuniu-e6-live-v1'
E6_LIVE_NAME = 'e6_live.json'


def _e6_live(path):
    """当天的 E6 实盘提醒（研究目录 e6_live.py 9:25 和 14:50 写）：第 1 只、云条件单怎么设、持仓封没封住。只是提醒，不下单。"""
    try:
        value = json.loads(Path(path).read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return None
    if not isinstance(value, dict) or value.get('format') != E6_LIVE_FORMAT:
        return None
    out = {k: value.get(k) for k in ('day', 'generated_at', 'open', 'close', 'error', 'watch')}
    if isinstance(out.get('open'), dict) and isinstance(out['open'].get('top'), list):
        out['open'] = dict(out['open'], top=out['open']['top'][:6], missing=(out['open'].get('missing') or [])[:20])
    out['prep'] = _e6_prep(Path(path).parent / E6_CANDS_NAME)
    return out


E6_CANDS_NAME = 'e6_live_cands.json'


def _e6_prep(path):
    """08:40 准备的候选表（e6_live.py prep）：只带日期、几只、有没有出错，手机「今天」页用。"""
    try:
        value = json.loads(Path(path).read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return None
    if not isinstance(value, dict) or value.get('format') != 'niuniu-e6-live-cands-v1':
        return None
    f3 = value.get('f3') if isinstance(value.get('f3'), dict) else None      # F3 的两个条件里按天的那部分：昨收大盘 z 在不在平稳段
    return dict(day=value.get('day'), prev=value.get('prev'), generated_at=value.get('generated_at'),
                n=len(value.get('cands') or []), error=value.get('error'),
                f3=None if f3 is None else {k: f3.get(k) for k in ('z', 'calm', 'error')})


F_FORMAT = 'niuniu-f-combo-v1'
F_SOURCE = Path('/Volumes/Lexar/niuniu-research-ext/e6_fwd_2026Q4/f_combo.json')


def _month_last_day(d: date) -> date:
    return (date(d.year + (d.month == 12), d.month % 12 + 1, 1) - timedelta(days=1))


def _f_view(snap: dict, path=None):
    """策略 F（组合层）：研究目录 f_combo.py 每个交易日 19:30 写 f_combo.json（回测、前向记录）。这里再按账户总资产算两份各多少钱，
    以及下一个开市日（plan_day）是不是调仓日（每月第一个开市日）。文件不在返回 None；读坏了给 error，不影响别的页。"""
    p = Path(path or os.environ.get('NIUNIU_F_COMBO') or F_SOURCE)
    if not p.is_file():
        return None
    try:
        batch = None
        state = {}
        if p == F_SOURCE:
            base = p.parent / '.daily_forward'
            if (base / 'release.json').is_file():
                batch = json.loads((base / 'release.json').read_bytes())
            if (base / 'status.json').is_file():
                state = json.loads((base / 'status.json').read_bytes())
        value = batch['combo'] if batch else json.loads(p.read_text(encoding='utf-8'))
    except (OSError, ValueError) as exc:
        return dict(error=f'{type(exc).__name__}: {exc}')
    if not isinstance(value, dict) or value.get('format') != F_FORMAT:
        return dict(error='策略 F 数据的格式不认识')
    from quantlab.dipbuy.verified_history import apply_verified_history
    value = apply_verified_history(value)
    h = snap.get('holdings') or {}
    equity = float(h.get('equity_wan') or 0) * 1e4 if not h.get('error') else None
    plan_day = date.fromisoformat(str(snap['plan_day'])[:10])
    data_day = date.fromisoformat(str(snap['data_date'])[:10])
    on_plan_day = plan_day.month != data_day.month
    nxt = plan_day if on_plan_day else autorecord.next_open_day(_month_last_day(plan_day).isoformat())
    bt = value.get('backtest') or {}
    defs = []
    for d in value.get('defs') or []:
        fid, w = d.get('id'), float(d.get('w_e6') or 0)
        if fid in F_FILTER:          # F3 / F4：全部钱按 E6 加条件做，回测和 E6 全仓对照
            b = bt.get(fid) or {}
            defs.append(dict(id=fid, kind='e6_filter', name=d.get('name'), rule=d.get('rule'), note=d.get('note'), cond=d.get('cond'), buy=d.get('buy'), peer=d.get('peer'), exit=d.get('exit'), base=d.get('base'),
                             w_e6=1.0, w_d4=0.0, e6_amount=equity, d4_amount=None if equity is None else 0.0,
                             backtest={k: b.get(k) for k in ('first', 'last', 'n_signals', 'n_e6_signals', 'n_trades', 'per_trade', 'win',
                                                              'total', 'e6_total', 'segs', 'years', 'dates', 'equity', 'recent',
                                                              'audit', 'error', 'cmp_label', 'ideal_total', 'n_early', 'n_early_notouch', 'n_grab',
                                                              'n_missing_l2', 'l2_from', 'l2_last', 'n_skip', 'n_volsell', 'volsell_years')}))
            continue
        if fid not in F_SPLIT:
            continue
        b = bt.get(fid) or {}
        defs.append(dict(id=fid, name=d.get('name'), w_e6=w, w_d4=round(1 - w, 4),
                         e6_amount=None if equity is None else equity * w, d4_amount=None if equity is None else equity * (1 - w),
                         backtest={k: b.get(k) for k in ('total', 'segs', 'years', 'dates', 'equity')}))
    fw = value.get('forward') or {}
    # F7（共享资金互补账户）：研究目录独立生成 f7_page.json，这里并进 defs / forward，不改 f_combo.py
    f7_page = None
    try:
        _p7 = p.parent / 'f7_page.json'
        if batch or _p7.is_file():
            _v7 = batch['f7'] if batch else json.loads(_p7.read_text(encoding='utf-8'))
            if isinstance(_v7, dict) and _v7.get('format') == 'niuniu-f7-page-v1':
                f7_page = _v7
    except Exception:
        f7_page = None
    if f7_page:
        d7 = f7_page.get('def') or {}
        f7_dates = (f7_page.get('forward') or {}).get('dates') or []
        if f7_dates and state.get('state') == 'delayed' and state.get('target','') > f7_dates[-1]:
            d7 = dict(d7, note=(d7.get('note') or '') + ' 前向更新延迟，实际有效至 ' +
                      f7_page['forward']['dates'][-1] + '，目标交易日 ' + state['target'] + '。')
        defs.append(dict(id='F7', kind='combined', name=d7.get('name'), rule=d7.get('rule'), note=d7.get('note'),
                         w_e6=None, w_d4=None, e6_amount=None, d4_amount=None,
                         backtest=f7_page.get('backtest') or {}))
    _fw_series = dict(fw.get('series') or {})
    if f7_page:
        _fw_series['F7'] = (f7_page.get('forward') or {}).get('series') or []
    return _clean(dict(generated_at=value.get('generated_at'), rule=value.get('rule'), note=value.get('note'), equity=equity,
                       defs=defs, backtest={k: bt.get(k) for k in ('first', 'last', 'n_days', 'corr_daily', 'E6', 'D4')},
                       forward={k: fw.get(k) for k in ('start', 'e6_data_date', 'd4_start', 'e6_holding', 'f3_holding', 'f3_signals',
                                                       'f4_holding', 'f4_signals', 'f5_holding', 'f5_signals', 'f5_note', 'f5_l2_last',
                                                       'f6_holding', 'f6_signals', 'f6_note', 'f6_l2_last',
                                                       'f5-1_holding', 'f5-1_signals', 'f5-1_note', 'f5-1_l2_last',
                                                       'f5-2_holding', 'f5-2_signals', 'f5-2_note', 'f5-2_l2_last',
                                                       'f5-4_holding', 'f5-4_signals', 'f5-4_note', 'f5-4_l2_last',
                                                       'z_now', 'n', 'note', 'dates')} | dict(series=_fw_series, release_day=batch["day"] if batch else None,
                       **({"f8": batch["f8"]} if batch else {}),
                       **({'f7': {'start': (f7_page.get('forward') or {}).get('start'),
                                  'dates': (f7_page.get('forward') or {}).get('dates') or [],
                                  'series': (f7_page.get('forward') or {}).get('series') or [],
                                  'f54': (f7_page.get('forward') or {}).get('f54') or [],
                                  'd4': (f7_page.get('forward') or {}).get('d4') or []}} if f7_page else {})),
                       rebalance=dict(on_plan_day=on_plan_day, next=nxt.isoformat(), rule='每月第一个开市日')))


E6_CURVE_FORMAT = 'niuniu-e6-curve-v1'
E6_CURVE_NAME = 'e6_curve_hist.json'
MAX_E6_CURVE_POINTS = 400


def _e6_curve(path):
    """E6 的历史账户曲线（研究目录 e6_curve_hist.py 生成，月末点）。没有或读不出就是 None，E6 页只是不画图。"""
    try:
        value = json.loads(Path(path).read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return None
    if not isinstance(value, dict) or value.get('format') != E6_CURVE_FORMAT:
        return None

    def one(v):
        dates, equity = v.get('dates') or [], v.get('equity') or []
        if not isinstance(dates, list) or not isinstance(equity, list) or len(dates) != len(equity) or len(dates) < 2:
            return None
        keep = {k: v.get(k) for k in ('first', 'last', 'slots', 'total', 'years', 'segs', 'note')}
        return dict(keep, dates=dates[-MAX_E6_CURVE_POINTS:], equity=equity[-MAX_E6_CURVE_POINTS:])
    six = one(value)                     # 顶层：每个信号 1/6 资金
    if six is None:
        return None
    full = value.get('full')             # 全仓一只票（可选）
    six['full'] = one(dict(full, first=value.get('first'), last=value.get('last'))) if isinstance(full, dict) else None
    return six


def _registered_annual():
    """Aggregate the frozen registered audit accounts from initial cash and prior year-end closes."""
    folder = F_SOURCE.parent.parent / 'registered_strategy_audit_20261107'
    if not (folder / 'summary.json').is_file():
        return {}
    summary = json.loads((folder / 'summary.json').read_bytes())['strategies']
    accounts, calendar = {}, {}
    review = json.loads((folder / 'independent_review_v2.json').read_bytes())
    for label, key in {'A': 'market', 'B': 'industry', **KIND_OF}.items():
        audit = summary[label]['audit']
        base = float(audit['initial_cash'])
        previous_day = ''
        previous_close = base
        years = []
        ranges = {}
        ledger = folder / f'{label}_audit_daily.csv'
        if hashlib.sha256(ledger.read_bytes()).hexdigest() != review['strategies'][label]['daily_sha256']:
            raise ValueError(f'{label}: reviewed ledger digest changed')
        peak = base
        mdd = 0.
        days = 0
        with ledger.open(newline='') as handle:
            for row in csv.DictReader(handle):
                day = row['date']
                close = float(row['equity'])
                if day <= previous_day or not math.isfinite(close) or close <= 0:
                    raise ValueError(f'Invalid {label} audited NAV on {day}')
                days += 1
                peak = max(peak, close)
                mdd = min(mdd, close/peak-1)
                year = day[:4]
                if year not in ranges:
                    base = previous_close
                    ranges[year] = [day, day]
                    years.append(dict(year=int(year)))
                ranges[year][1] = day
                years[-1]['ret'] = close / base - 1
                previous_day, previous_close = day, close
        if not years or not math.isclose(previous_close, audit['final']) or previous_day != audit['end'] or next(iter(ranges.values()))[0] != audit['start']:
            raise ValueError(f'Incomplete {label} audited NAV')
        if calendar and calendar != ranges:
            raise ValueError(f'Inconsistent {label} audit dates')
        calendar = ranges
        cagr = (previous_close / audit['initial_cash']) ** (245 / days) - 1
        if not math.isclose(cagr, audit['cagr']) or not math.isclose(mdd, audit['max_drawdown']):
            raise ValueError(f'{label}: annualization or drawdown differs from audited NAV')
        accounts[key] = dict(label=label, years=years, total=dict(cagr=cagr, mdd=mdd, trades=audit['trades']))
    return dict(calendar=calendar, first=next(iter(calendar.values()))[0], last=previous_day, accounts=accounts)


def build_snapshot(output, panel, cls, names, *, now: datetime | None = None) -> dict:
    now = now or datetime.now(autorecord.SHANGHAI)
    today = now.astimezone(autorecord.SHANGHAI).date()
    equity = portfolio.load(output)['equity_wan'] * 1e4
    kinds = autorecord.KINDS
    labels = autorecord.LABELS
    snap = dict(format=SNAPSHOT_FORMAT, generated_at=now.isoformat(timespec='seconds'), data_date=str(panel.last_date),
                plan_day=autorecord.next_open_day(str(panel.last_date)).isoformat(),
                fresh=autorecord.is_fresh(str(panel.last_date), now), kinds=list(kinds), labels=dict(labels),
                signals={}, forward={}, holdings=None, results=None,
                note='纸面记录，不下单、不连券商；手机页只读。')
    for kind in kinds:
        snap['signals'][kind] = _signal_view(kind, panel, cls, names, equity)
        snap['forward'][kind] = _forward_view(output, panel, cls, kind)
    try:
        snap['holdings'] = _holdings_view(output, panel, cls, names, today)
    except Exception as exc:
        snap['holdings'] = dict(error=f'{type(exc).__name__}: {exc}')
    try:
        snap['e6'] = _e6_view()
    except Exception as exc:       # E6 是研究线，读不出来不影响抄底这几本
        snap['e6'] = dict(error=f'{type(exc).__name__}: {exc}')
    try:
        snap['f'] = _f_view(snap)
    except Exception as exc:       # 策略 F 读不出来也不影响别的
        snap['f'] = dict(error=f'{type(exc).__name__}: {exc}')
    from quantlab.dipbuy.climax_history import family_definitions, web_view
    try:
        histories = web_view(snap['data_date'], snap['plan_day'], now)
        if isinstance(snap.get('f'), dict) and 'defs' in snap['f']:
            definitions = {d['id']: d for d in snap['f']['defs']}
            for updated in family_definitions(histories):
                existing = definitions.get(updated['id'], {})
                if updated['id'] == 'F7':
                    suffix = (existing.get('note') or '').partition(' 前向更新延迟，')
                    updated['note'] += suffix[1] + suffix[2]
                definitions[updated['id']] = {**existing, **updated}
            snap['f']['defs'] = list(definitions.values())
        snap['climax_combinations'] = histories
    except (KeyError, OSError, TypeError, ValueError):
        snap['climax_combinations'] = dict(error='高潮过滤版的已核验历史结果暂不可用。')
    snap['registered_annual'] = _registered_annual()
    from quantlab.dipbuy.web_history_audit import apply as apply_web_history
    apply_web_history(snap)
    if snap.get('site_comparison'):
        from quantlab.dipbuy.f_series_web import attach_catalog
        attach_catalog(snap)
    snap['overview'] = _overview_view(panel, cls, snap, output)
    _fill_names(snap, names or {})
    snap['stocks'] = _stock_series(panel, snap, names)
    return snap


MAX_FORWARD_ROWS = 40     # 一条前向记录最多列多少只（策略 D 每层最多 20 只）


def _fill_names(x, names: dict) -> None:
    """快照里凡是有代码没名称的行（例如前向组合的模拟持仓），按名称表补上，手机上才不只显示代码。"""
    if isinstance(x, dict):
        c = x.get('code')
        if isinstance(c, str) and _CODE.match(c) and not x.get('name') and names.get(c):
            x['name'] = names[c]
        for v in x.values():
            _fill_names(v, names)
    elif isinstance(x, list):
        for v in x:
            _fill_names(v, names)


STOCK_DAYS = 60          # 手机上点一只股票看的最近走势（交易日）
MAX_STOCKS = 900
_CODE = re.compile(r'^(sh|sz|bj)\.\d{6}$')


def _codes_in(x, out):
    if isinstance(x, dict):
        c = x.get('code')
        if isinstance(c, str) and _CODE.match(c) and c not in out:
            out.append(c)
        for v in x.values():
            _codes_in(v, out)
    elif isinstance(x, list):
        for v in x:
            _codes_in(v, out)
    return out


def _r(v):
    try:
        v = float(v)
    except (TypeError, ValueError):
        return None
    return round(v, 3) if math.isfinite(v) else None


def _stock_series(panel, snap: dict, names, qfq_dir=None) -> dict:
    """快照里出现过的每只股票，附最近 STOCK_DAYS 个交易日的日 K（前复权开高低收 + 成交量），手机上点一行就能看 K 线（不再联网）。
    日 K 读数据清单里 READY 的前复权日线；某只读不到时退回面板里的前复权收盘价（只有收盘，没有开高低）。"""
    try:
        recent = (snap.get('f_catalog') or {}).get('recentStockTrades') or {}
        etfs = {r['code'] for rows in recent.get('accounts', {}).values() for r in rows if r.get('leg') == 'ETF'}
        codes = _codes_in({k: v for k, v in snap.items() if k != 'stocks'}, _codes_in(recent, []))[:MAX_STOCKS]
        index = {str(c): i for i, c in enumerate(panel.codes)}
        n = min(STOCK_DAYS, len(panel.dates))
        rows = slice(len(panel.dates) - n, len(panel.dates))
        dates = [str(d) for d in panel.dates[rows]]
        pos = {d: i for i, d in enumerate(dates)}
        if qfq_dir is None:
            try:
                from quantlab.dipbuy import panel as dpanel
                qfq_dir = dpanel.ready_dirs()[0]
            except Exception:
                qfq_dir = None
        series = {}
        for code in codes:
            item = dict(name=(names or {}).get(code))
            bars = None
            if qfq_dir is not None:
                f = Path(qfq_dir) / (code.replace('.', '_', 1) + '.parquet')
                if f.is_file():
                    try:
                        import pandas as pd
                        df = pd.read_parquet(f, columns=['date', 'open', 'high', 'low', 'close', 'volume'])
                        df['date'] = df['date'].astype(str).str[:10]
                        df = df[df['date'].isin(pos)]
                        bars = {k: [None] * n for k in ('o', 'h', 'l', 'c', 'v')}
                        for d, o, h, lo, c, v in df[['date', 'open', 'high', 'low', 'close', 'volume']].itertuples(index=False):
                            i = pos[d]
                            bars['o'][i], bars['h'][i], bars['l'][i], bars['c'][i] = _r(o), _r(h), _r(lo), _r(c)
                            bars['v'][i] = int(v) if v is not None and math.isfinite(float(v)) else None
                    except Exception:
                        bars = None
            if code in etfs and qfq_dir is not None and (not bars or not any(bars['c'])):
                file = Path(qfq_dir).parent.parent / 'bronze/provider=tdx/etf_kline_daily' / (code.replace('.', '_') + '.parquet')
                if file.is_file():
                    import polars as pl
                    closes = {str(d)[:10]: _r(v) for d, v in pl.read_parquet(file, columns=['date','close']).iter_rows()}
                    bars = dict(c=[closes.get(d) for d in dates], adjust='raw')
            if bars is None or not any(x is not None for x in bars['c']):
                j = index.get(code)
                if j is None:
                    continue
                bars = dict(c=[_r(v) for v in panel.c[rows, j]])
            item.update(bars)
            series[code] = item
        return _clean(dict(dates=dates, adjust='qfq', series=series))
    except Exception as exc:       # 走势算不出来不影响别的
        return dict(error=f'{type(exc).__name__}: {exc}')


def _overview_view(panel, cls, snap: dict, output=None) -> dict:
    """首页「市场概览」。算不出来就给 error，不拖累别的页。"""
    try:
        cfg = fusion.d4_config()
        inp = fusion.build_inputs(panel, cfg, cls)
        sig = snap['signals'].get('fusion4') or {}
        if sig.get('error'):
            raise ValueError(sig['error'])
        ov = mobile_overview.build_overview(panel, inp, sig, snap['signals'], snap.get('holdings'), as_of=snap['data_date'],
                                            plan_day=snap['plan_day'], fresh=snap['fresh'], labels=snap['labels'],
                                            threshold=cfg.z_threshold)
        ov['limit_board'] = mobile_overview.limit_board_view(output, snap['data_date']) if output is not None else None
        return _clean(ov)
    except Exception as exc:
        return dict(error=f'{type(exc).__name__}: {exc}')


# ---------------------------------------------------------------- 推送
def push_bytes(host: str, remote_path: str, data: bytes, *, timeout: float = 60) -> None:
    """走 ssh 把内容写到服务器上的临时文件再 mv 过去（原子替换，读的人不会看到半截文件）。host 用 BatchMode，不会卡在输密码。"""
    if any(c in remote_path for c in ' ;&|$`\'"\n') or not remote_path.startswith('/'):
        raise ValueError('remote_path 不合法')
    temp = shlex.quote(remote_path + '.' + secrets.token_hex(12) + '.tmp')
    final = shlex.quote(remote_path)
    digest = hashlib.sha256(data).hexdigest()
    command = (f'set -e; trap "rm -f {temp}" EXIT; cat > {temp}; '
               f'echo "{digest}  {temp}" | sha256sum -c --status; chmod 644 {temp}; '
               f'mv {temp} {final}; sha256sum {final}')
    proc = subprocess.run(['ssh','-o','BatchMode=yes','-o','ConnectTimeout=15',host,command],
                          input=data, capture_output=True, timeout=timeout)
    if proc.returncode or proc.stdout.split()[:1] != [digest.encode()]:
        raise RuntimeError('远端快照回读校验失败')


def publish(output, panel, cls, names, **options):
    if os.name == 'posix':
        import fcntl
        with (Path(output) / '.mobile-publish.lock').open('a') as handle:
            fcntl.flock(handle, fcntl.LOCK_EX)
            return _publish(output, panel, cls, names, **options)
    return _publish(output, panel, cls, names, **options)


def verify_status_contract(config, access):
    import http.client
    from urllib.parse import urlsplit
    target = urlsplit(config['url'])
    if target.scheme != 'https' or not target.hostname or target.username or target.password:
        raise ValueError('实盘状态地址必须使用 HTTPS')
    client = http.client.HTTPSConnection(target.hostname, target.port or 443, timeout=12)
    try:
        credential = base64.b64encode(('site-reader:' + access).encode()).decode('ascii')
        client.request('GET', '/api/trade/status', headers={'Authorization': 'Basic ' + credential})
        response = client.getresponse()
        if response.status != 200:
            raise ValueError('只读状态查询失败，HTTP %d' % response.status)
        status = json.loads(response.read())
        if not isinstance(status.get('denominator_receipts'), list) or not status['denominator_receipts']:
            raise ValueError('只读状态缺少分母验收回执')
    finally:
        client.close()


def preview_snapshot(snap, full_iv):
    # Keep the directory, rules, plans and current indicators available on first paint.
    # The full authenticated snapshot remains the authoritative source for history.
    from copy import deepcopy
    light = deepcopy({k: v for k, v in snap.items() if k != 'stocks'})
    light['history_iv'] = full_iv
    for records in ((light.get('site_comparison') or {}).get('rows', {}),
                    (light.get('f_catalog') or {}).get('accounts', {})):
        for row in records.values():
            row.pop('equity', None)
    for definition in (light.get('f') or {}).get('defs', []):
        if definition.get('backtest'):
            definition['backtest'].pop('equity', None)
    return light


def _content_receipt(snap, config):
    sections = [k for k in ('G1', 'P1') if k in (snap.get('f_catalog') or {}).get('strategies', {})]
    if snap.get('live_status_access'):
        sections.append('live_status_access')
    if snap.get('web_history_version') == 62:
        sections.append('reviewed_history')
    if (snap.get('site_comparison') or {}).get('schema') == 'niuniu-site-common-1':
        sections.append('site_comparison')
    if len((snap.get('registered_annual') or {}).get('accounts', {})) == 7:
        sections.append('registered_annual')
    if (snap.get('e6') or {}).get('summary'):
        sections.append('E6')
    definitions = (snap.get('f') or {}).get('defs') or []
    if definitions:
        sections.append('F')
    sections.extend(d['id'] for d in definitions if d.get('id') in ('F7-1', 'F8', 'F8-1'))
    if 'F7-3' in (snap.get('f_catalog') or {}).get('accounts', {}):
        sections.append('f_series_conditions')
    target = hashlib.sha256((config['host'] + '\n' + config['remote_dir'].rstrip('/')).encode()).hexdigest()
    return dict(target=target, sections=sorted(set(sections)))


def _publish(output, panel, cls, names, *, now: datetime | None = None, config: dict | None = None, passphrase: str | None = None) -> dict:
    """算快照 → 加密 → 推到服务器的 data.json。没配置或没口令返回 skipped，不抛错（它挂在自动记录后面，不能拖累记录）。"""
    config = config or load_config(output)
    if not config or not config.get('enabled', True):
        return dict(status='skipped', message='没有配置手机版推送')
    passphrase = passphrase or load_passphrase(output)
    if not passphrase:
        return dict(status='skipped', message='没有设置手机版口令')
    try:
        snap = build_snapshot(output, panel, cls, names, now=now)
        if (F_SOURCE.parent / '.daily_forward/release.json').exists() and not (snap.get('f') or {}).get('forward', {}).get('release_day'):
            raise ValueError('Missing verified daily batch')
        if (snap.get('f') or {}).get('error'):
            raise ValueError('F 系列数据生成失败：' + snap['f']['error'])
        if config.get('share_live_status'):
            from .status_reader import attach_status_access
            attach_status_access(snap, config, passphrase)
            if not snap.get('live_status_access'):
                raise ValueError('实盘只读权限缺失')
        receipt_path = _home(output) / 'mobile_content_receipt.json'
        receipt = _content_receipt(snap, config)
        if receipt_path.is_file():
            previous = json.loads(receipt_path.read_bytes())
            if previous['target'] == receipt['target']:
                missing = sorted(set(previous['sections']) - set(receipt['sections']))
                if missing:
                    raise ValueError('快照缺少上次已发布的栏目：' + '、'.join(missing))
        if 'P1' in receipt['sections'] and config.get('share_live_status'):
            verify_status_contract(config, snap['live_status_access'])
        env = encrypt_snapshot(snap, passphrase)
        data = json.dumps(env, separators=(',', ':')).encode('ascii')
        push_bytes(config['host'], config['remote_dir'] + '/data.json', data)
        if 'P1' in receipt['sections']:
            # Older desktop publishers also write data.json. Isolate the complete
            # snapshot used by this reader before exposing the matching preview.
            # data.json stays uncompressed for browsers without DecompressionStream.
            compress = bool(config.get('compress'))
            full = encrypt_snapshot(snap, passphrase, compress=True) if compress else env
            push_bytes(config['host'], config['remote_dir'] + '/research.json',
                       json.dumps(full, separators=(',', ':')).encode('ascii'))
            preview = encrypt_snapshot(preview_snapshot(snap, full['iv']), passphrase, compress=compress)
            push_bytes(config['host'], config['remote_dir'] + '/home.json',
                       json.dumps(preview, separators=(',', ':')).encode('ascii'))
        _write_private(receipt_path, json.dumps(receipt))
    except Exception as exc:
        return dict(status='error', message=f'{type(exc).__name__}: {exc}')
    return dict(status='pushed', message=f"已推送 {len(data) / 1024:.0f} KB，数据截至 {snap['data_date']}", bytes=len(data), data_date=snap['data_date'], sha256=hashlib.sha256(data).hexdigest(),
                forward_day=((snap.get('f') or {}).get('forward') or {}).get('release_day'))


# ---------------------------------------------------------------- 命令行
def _load_inputs(output, catalog_path):
    from quantlab.dipbuy import panel as dpanel
    panel = dpanel.load_panel(output, catalog_path)
    names = dpanel.load_names(catalog_path)
    cls = industry.load_classification_for(panel, catalog_path)
    return panel, cls, names


def main(argv=None) -> int:
    import argparse
    ap = argparse.ArgumentParser(description='手机版快照：配置、推送')
    ap.add_argument('action', choices=['setup', 'push', 'build', 'status'])
    ap.add_argument('--output', required=True)
    ap.add_argument('--catalog', default=None, help='数据清单文件；不给就用默认位置（和桌面版一样）')
    ap.add_argument('--host', help='setup：ssh 地址，如 root@1.2.3.4')
    ap.add_argument('--remote-dir', help='setup：服务器上站点目录（绝对路径）')
    ap.add_argument('--url', default='', help='setup：手机上打开的网址（只用于显示）')
    ap.add_argument('--new-passphrase', action='store_true', help='setup：生成新口令（换掉旧的）')
    ap.add_argument('--out', help='build：把加密文件写到这里而不是推送')
    args = ap.parse_args(argv)
    if args.action == 'setup':
        if not (args.host and args.remote_dir):
            ap.error('setup 需要 --host 和 --remote-dir')
        save_config(args.output, host=args.host, remote_dir=args.remote_dir, url=args.url)
        if args.new_passphrase or not load_passphrase(args.output):
            set_passphrase(args.output)
            print('已生成新口令，保存在 ' + str(_passphrase_path(args.output)) + '（在手机页第一次打开时输入；查看：cat 这个文件）')
        print('配置已保存：', _config_path(args.output))
        return 0
    if args.action == 'status':
        cfg = load_config(args.output)
        print('配置：', cfg or '没有')
        print('口令：', '已设置' if load_passphrase(args.output) else '没有')
        return 0
    catalog = Path(args.catalog) if args.catalog else None
    panel, cls, names = _load_inputs(args.output, catalog)
    if args.action == 'build':
        passphrase = load_passphrase(args.output)
        if not passphrase:
            ap.error('没有口令：先运行 setup')
        env = encrypt_snapshot(build_snapshot(args.output, panel, cls, names), passphrase)
        Path(args.out or 'mobile_data.json').write_text(json.dumps(env, separators=(',', ':')), encoding='ascii')
        print('已写出', args.out or 'mobile_data.json')
        return 0
    result = publish(args.output, panel, cls, names)
    print(result['status'], result['message'])
    return 0 if result['status'] in ('pushed', 'skipped') else 1


if __name__ == '__main__':
    raise SystemExit(main())
