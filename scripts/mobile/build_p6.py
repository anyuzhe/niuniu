"""Encrypted P6-B replay. Read a pinned trading commit, never a broker snapshot."""
from build_p5 import CASH, PERIODS, ROOT, require
import argparse
import csv
import hashlib
import io
import json
import math
import os
from pathlib import Path
import subprocess
import tempfile

REV = '07bd3c6df58e75cc1983d71e119f46cc0c80a226'
BASE = 'research/p5_eight_1218/data/'
CASES = ('P5', 'R', 'D', 'G', 'RD', 'RG', 'DG', 'RDG')
RULES = [
    ['组合底座', '沿用 P5 的主仓优先、D4 新增预算、G4 午前转债和强赎过滤。三个策略与 G5 共用一个账户。'],
    ['R · F5-4-R17', '当日第一次保护目标为减半时，每五分钟只补卖累计目标与已成交量的差。后续升档按新目标。首次直接清仓仍按原规则。'],
    ['D · D4-R4', '上日上涨家数占比高于上涨股成交额占比至少 10 个百分点，且跌幅达到 5% 的股票占比至少 5%，持有第 2 至 19 个交易日的浮盈仓提前进入尾盘退出。主仓切换优先。'],
    ['G · G5-BDF', '主仓确认空闲才看开盘放量突破第一名。09:35 起四分钟均为主动净买入，同时核对扫单、抛压收复和同行。第一名不合格不递补。'],
    ['G5 的资金上限', '市场上涨不足四成，或含当日近五天有 D4 新买计划就跳过。普通信号最多用闲钱八成，高压力最多用四分之一。为 G4 和 D4 留出昨权益三成、近 20 日转债最高日支出和昨权益三分之一中的最大值。隔夜上限为昨权益两成，近 20 日回撤达 8% 降至一成。'],
    ['G5 的买卖和回款', '09:40 至 09:45 模拟买入，受成交量 2% 和整手限制。次日有主仓候选从 09:30:03 卖，无候选从 14:50:03 卖。未售余量继续占款。模型回款时间仅用于回测。']
]


def study(repo):
    digests = {}

    def rows(name):
        raw = subprocess.check_output(['git', '-C', str(repo), 'show', REV + ':' + BASE + name])
        digests[name] = hashlib.sha256(raw).hexdigest()
        return list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))))

    def key(r):
        return '/'.join(r[k] for k in ('cap', 'mode', 'period', 'case'))

    series = {}
    for r in rows('results.csv'):
        k = key(r)
        require(k not in series, 'duplicate')
        row = {f: float(r[f]) for f in ('value', 'ret', 'mdd', 'delta_cny', 'delta_dd', 'relative')}
        require(all(math.isfinite(x) for x in row.values()) and 0 <= row['mdd'] <= 100 and row['value'] > 0,
                'bad account')
        require(abs(row['value'] / (int(r['cap']) * 100) - 100 - row['ret']) < 1e-6, 'return')
        series[k] = dict(row, trades=int(r['g5_count']), early=int(r['early']), impact={})
    require(set(series) == {f'{m}/{mode}/{period}/{case}' for m in CASH for mode in ('normal', 'tight')
                            if mode == 'normal' or m == 30 for period in PERIODS for case in CASES}, 'coverage')
    for r in rows('impact.csv'):
        if r['against'] != 'P5':
            continue
        legs = series[key(r)]['impact']
        v = {f: int(r[f]) for f in ('n0', 'n1', 'loss', 'add', 'less', 'more', 'same')}
        both = v['same'] + v['less'] + v['more']
        require(r['leg'] not in legs and min(v.values()) >= 0 and
                v['loss'] + both == v['n0'] and v['add'] + both == v['n1'], 'impact')
        legs[r['leg']] = v
    for r in rows('timing.csv'):
        if r['against'] == 'P5':
            record = series[key(r)]
            require('timing' not in record, 'duplicate timing')
            record['timing'] = [int(r[f]) for f in ('order_loss', 'request_ms_later', 'first_fill_ms_later',
                                                     'last_fill_ms_later')]
    for k, v in series.items():
        base = series[k.rsplit('/', 1)[0] + '/P5']
        require(abs(v['value'] - base['value'] - v['delta_cny']) < .001 and
                abs(v['mdd'] - base['mdd'] - v['delta_dd']) < .00001 and
                abs((v['value'] / base['value'] - 1) * 100 - v['relative']) < .00001, 'delta')
        if not k.endswith('/P5'):
            require(set(v['impact']) == {'F54', 'G4', 'D4'} and min(v['timing']) >= 0, 'missing impact')
    return dict(format='niuniu-mobile-snapshot-v1', kind='p6-b-v1', revision=REV[:9],
                end='2026-11-06', sources=digests, rules=RULES, series=series)


def build(repo, dest, test=False):
    from quantlab.dipbuy.mobile_export import encrypt_snapshot, decrypt_envelope, load_passphrase

    require(dest.name == ('p6-study.test.json' if test else 'p6-study.json'), 'filename')
    require(not dest.is_symlink(), 'destination')
    data = study(repo)
    key = 'isolated-fixture' if test else load_passphrase(ROOT / 'artifacts')
    require(bool(key), 'missing site key')
    env = encrypt_snapshot(data, key)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile('w', dir=dest.parent, delete=False) as tmp:
        json.dump(env, tmp, separators=(',', ':'))
    path = Path(tmp.name)
    try:
        require(decrypt_envelope(json.loads(path.read_bytes()), key) == data, 'cipher verification')
        os.replace(path, dest)
    finally:
        path.unlink(missing_ok=True)
    print(data['revision'], len(data['series']), dest.name)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('repo', type=Path)
    parser.add_argument('destination', type=Path)
    parser.add_argument('--test', action='store_true')
    args = parser.parse_args()
    build(args.repo, args.destination, args.test)
