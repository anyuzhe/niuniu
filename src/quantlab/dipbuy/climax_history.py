"""Versioned historical accounts and plan-date F5-4 gate for the read-only Web."""
from datetime import datetime, time
from hashlib import sha256
import json
from pathlib import Path
from zoneinfo import ZoneInfo

RESEARCH = Path('/Volumes/Lexar/niuniu-research-ext/e6_fwd_2026Q4')
RECORD = 'verified_web_records/f81_assumed_combinations_v1.json'
SHANGHAI = ZoneInfo('Asia/Shanghai')


def plan_gate(root, asof, plan, now):
    cutoff = min(now.astimezone(SHANGHAI), datetime.combine(
        datetime.fromisoformat(plan).date(), time(9, 25), SHANGHAI))
    eligible = []
    for path in (root / 'M1_4_runs').glob('*/snapshot.json'):
        if not asof.replace('-', '') <= path.parent.name[:8] <= plan.replace('-', ''):
            continue
        try:
            row = json.loads(path.read_text(encoding='utf-8'))
            stamp = datetime.fromisoformat(row['generated_at'])
            config = row['config']
            if (stamp.tzinfo is not None and stamp <= cutoff and row['source_close_date'] == asof
                    and config['version'] == 'M1-1.4-descriptive-regime'
                    and config['phase_schema'] == 'M1.4-six-current-v1'):
                eligible.append((stamp, path.parent.name, row))
        except (KeyError, OSError, TypeError, ValueError):
            continue
    phase = run = None
    if eligible:
        _, run, row = max(eligible, key=lambda item: item[:2])
        if row.get('phase_valid') is True and row.get('phase_name') in ('冰点', '修复', '平稳', '升温', '高潮', '退潮'):
            phase = row['phase_name']
    return dict(asof=asof, plan=plan, phase=phase, run=run, blocked=phase == '高潮')


def web_view(asof, plan, now, root=RESEARCH):
    doc = json.loads((root / RECORD).read_text(encoding='utf-8'))
    if (doc.get('format') != 'niuniu-f81-long-v1'
            or set(doc['strategies']) != {'F7-1', 'F8-1'}):
        raise ValueError('Invalid F7-1 / F8-1 historical release')
    raw = (root / 'verified_web_records/v17_climax_accounts_v1.json').read_bytes()
    if sha256(raw).hexdigest() != 'ab44ca1a47ec1bf60b762c166cc7ff309380a64fa315b03dffc386b01785ddc5':
        raise ValueError('Reviewed v17 combination record changed')
    current = json.loads(raw)
    if current.get('format') != 'v17-climax-official-v1' or set(current['strategies']) != {'F7', 'F7-1', 'F8', 'F8-1'}:
        raise ValueError('Invalid v17 combination release')
    for fid, account in current['strategies'].items():
        doc['strategies'].setdefault(fid, {'capital': account['capital']})['v17_account'] = account
    return {**doc, 'gate': plan_gate(root, asof, plan, now)}

def family_definitions(history):
    """Use the matching full-account curve for each F-family definition."""
    result = []
    for fid in ('F7', 'F7-1', 'F8', 'F8-1'):
        record = history['strategies'][fid]
        account = record['v17_account']
        dates, nav = account['curve']['dates'], account['curve']['nav']
        if not (len(nav) == len(dates) == account['days'] and dates and
                dates[0] == account['first'] and dates[-1] == account['last']):
            raise ValueError(f'{fid} 回测日期与净值不一致')
        row = account['rows'][0]
        years = []
        start_nav = 1.0
        for i, day in enumerate(dates):
            if i + 1 == len(dates) or day[:4] != dates[i + 1][:4]:
                years.append(dict(year=int(day[:4]), f=nav[i] / start_nav - 1))
                start_nav = nav[i]
        idle = ('股票空仓时保留现金。' if fid in ('F7','F7-1') else
                '股票空仓时按 20 日动量选择 ETF，全额使用闲钱。开盘前确认要让位时，回测假设隔夜 ETF 于 09:30 按开盘价全部卖出，扣费后立即回款。')
        rule = 'F5-4 的买卖采用 v17 小单成交时间和价格，按账户实际现金调整股数。前收 M1.4 为高潮时跳过 F5-4 新买点。主策略优先使用资金，D4 只接新信号，允许重选原票。' + idle
        if fid in ('F7','F8'):
            rule = 'F5-4 买卖采用 v17 小单成交。主仓让位结束后，D4 在原到期日前按实际可用现金比例买回。' + idle
            if fid == 'F8':
                rule += 'D4 轮次的隔夜闲钱按年率 2% 计息。'
        result.append(dict(id=fid, kind='combined', research_account=fid!='F7',
            name=fid + (' · 主策略优先，空仓留现金' if fid in ('F7','F7-1') else ' · 主策略优先，闲钱做 ETF'),
            rule=rule, note=('2023-09-07 前的盘中 ETF 单用收盘价模拟，按 15:00 成交。'
                             if fid in ('F8','F8-1') else ''),
            backtest=dict(first=dates[0], last=dates[-1], days=len(dates), capital=record['capital'],
                dates=dates, equity=nav, years=years,
                model=account['basis'], total=dict(cagr=row['cagr'], mdd=row['mdd'], calmar=row['cagr']/abs(row['mdd'])
                           if row['mdd'] else None, mult=nav[-1], f54_filled=row['f54_filled']))))
    return result
