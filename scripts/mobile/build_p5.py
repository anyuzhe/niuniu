"""Publish only P5 comparison aggregates, using the mobile journal's encryption boundary."""
import argparse
import csv
import hashlib
import io
import json
import math
import os
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'src'))
REV = '3ed23091af9a41a7b64c6b5088c6abbfc92c953d'
BASE = 'research/d4_logic_1217/'
PERIODS = [str(year) for year in range(2020, 2027)] + ['continuous', 'since24']
CASH = list(range(20, 51, 5))
FIELDS = 'p4_ret p5_ret p4_dd p5_dd p4_end p5_end relative dd_improvement without_top2 main missed smaller'.split()


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def study(repo):
    def read(name):
        return subprocess.check_output(['git', '-C', str(repo), 'show', REV + ':' + BASE + name])

    manifest = {line.split()[1]: line.split()[0] for line in read('fixed.sha256').decode().splitlines()}

    def rows(name):
        raw = read(name)
        require(hashlib.sha256(raw).hexdigest() == manifest[name], name)
        return list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))))

    parity = rows('code_parity.csv')
    require(len(parity) == 144 and all(r['divergent'] == '0' and
            all(r[k] == 'True' for k in ['same_daily', 'same_trades', 'same_orders'])
            for r in parity), 'replay parity')
    pairs = rows('paired.csv')
    require(len(pairs) == 144, 'paired windows')
    series = {}
    for r in pairs:
        if r['money'] == '30_low':
            continue
        row = {k: float(r[k]) for k in FIELDS}
        require(all(math.isfinite(x) for x in row.values()), 'finite values')
        require(all(0 <= row[k] <= 100 for k in ['p4_dd', 'p5_dd']), 'drawdown')
        require(0 <= row['missed'] <= row['main'] and 0 <= row['smaller'] <= row['main'], 'orders')
        for model in ('p4', 'p5'):
            value = row[model + '_end'] / (int(r['money']) * 10000)
            require(abs((value - 1) * 100 - row[model + '_ret']) < 1e-6, 'return')
        require(abs((row['p5_end'] / row['p4_end'] - 1) * 100 - row['relative']) < 1e-6, 'relative')
        require(abs(row['p4_dd'] - row['p5_dd'] - row['dd_improvement']) < 1e-6, 'improvement')
        key = r['money'] + '/' + r['extra_bp'] + '/' + r['period']
        require(key not in series, 'duplicate')
        series[key] = row
    require(set(series) == {f'{m}/{bp}/{period}' for m in CASH for bp in (0, 30) for period in PERIODS},
            'incomplete comparison')
    return dict(format='niuniu-mobile-snapshot-v1', kind='p5-study-v1', revision=REV[:9],
                end='2026-11-06', series=series, rules=[
                    ['F5-4 主仓优先', '主仓沿用 P4 的 R15 盘口执行。D4 与 G4 共用同一账户，先满足主仓的资金需要。'],
                    ['D4 先按原规则选股', '沿用原有恐慌筛选和候选顺序。只在允许买入时，用前一交易日有成交的非 ST 股票判断次日新增预算。'],
                    ['D4-R3 暂停新增', '上涨家数占比比上涨股成交额占比高至少 10 个百分点，且跌幅达到 5% 的股票占比至少为 5% 时，当天暂停新增。'],
                    ['D4-R2 调整买入额度', '上涨家数占比至少一半、高于再前一日，且跌幅达到 5% 的股票占比低于 5% 时，保留原计划。其余可买情形，新增金额不超过账户净值的三分之一。'],
                    ['已有仓位怎么处理', '超出预算就同比缩小订单，按交易单位向下取整，预留费用，未成交的额度不重新分配。旧仓沿用 20 个交易日到期和主仓优先切换规则。'],
                    ['G4 只使用闲钱', '跳过已公告决定强赎的可转债。11:29 核对入场条件，按实际剩余持仓执行日内退出。G5 和试验中的 D4 提前卖出规则未接入。']
                ])


def build(repo, dest, test=False):
    from quantlab.dipbuy.mobile_export import encrypt_snapshot, decrypt_envelope, load_passphrase

    require(dest.name == ('p5-study.test.json' if test else 'p5-study.json'), 'filename')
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
