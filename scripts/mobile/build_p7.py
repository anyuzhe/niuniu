"""P7-RC2 five-level research and the archived P7-RC1 control. Publish annual aggregates in the encrypted site format."""
from build_p5 import ROOT, require
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import subprocess
import os
import tempfile

REV = '7898374fbe4d6a2fde4bfa61885f155b690a8165'
BASE = 'research/p6_p7_x5_1221/'
CONFIG = 'ce7b6f27d5f95345208911e7b955ad78e547de129369410985f5b4efc82234e9'


FIVE_REV = '900de0a629d2b37329db3c6f7c1da0af98c2706b'
FIVE_BASE = 'research/p6_p7_five_1221/'
FIVE_CONFIG = '00a9f7cda4b62be896bb974e1d15070ab481e18ae9411bf155574e9cbd662b7c'


def five_study(repo):
    """Freeze both fills scenarios and check the five-level account against the original ledgers."""
    def read(name, digest):
        raw = subprocess.check_output(['git', '-C', str(repo), 'show', FIVE_REV + ':' + FIVE_BASE + name])
        require(hashlib.sha256(raw).hexdigest() == digest, name)
        return raw.decode('utf-8-sig')

    def table(name, digest):
        return list(csv.DictReader(io.StringIO(read('results/' + name + '.csv', digest))))

    cfg = json.loads(read('join.json', FIVE_CONFIG))
    require('bx5' in cfg['core'] and cfg['levels']['bx5'] == 6, 'RC2 selection')
    calendar = table('coverage', 'cc369d15fb55f29950bf0f876ea919b65c395c64d107082aa31269aa19d330d1')
    require([(x['first'], x['last'], x['n']) for x in calendar if x['source'] == 'calendar'] ==
            [('2020-01-02', '2026-11-06', '1658')], 'RC2 calendar')
    ledger = table('accounts', '19a8fa371fdf0a166e3400dd32aa716e927cafa030d4c4c8331bc7f7792e3e0b')
    summary = table('summary', '8cb0f9a8b3ab1360544330726a613053144697897489f0362a06a0abf7dbca89')
    result = {}
    for mode in ('normal', 'tight'):
        def years(key):
            return sorted([r for r in ledger if r['m'] == mode and r['k'] == key], key=lambda r: r['y'])
        group = years('bx5')
        require([int(r['y']) for r in group] == list(range(2020, 2027)), 'RC2 year sequence')
        require([dict(r, k='blm') for r in group] == years('blm'), 'X3 / X5 reconciliation')
        result[mode] = []
        for r in group:
            net, ret, dd = (float(r[k]) for k in ('net', 'ret', 'dd'))
            require(0 <= dd <= 100 and abs(net/5000-ret) < .00001 and
                    abs(net-sum(float(r[k]) for k in ('main','d4','g4','g5','repo'))) < .01, 'RC2 legs')
            result[mode].append([int(r['y']), round(net, 2), round(ret, 2), round(dd, 2)])
        for span, sample in [('all', group), ('recent', group[4:])]:
            totals = [r for r in summary if r['m'] == mode and r['k'] == 'bx5' and r['span'] == span]
            require(len(totals) == 1 and
                    abs(sum(float(r['net']) for r in sample)-float(totals[0]['net'])) < .01 and
                    max(float(r['dd']) for r in sample) == float(totals[0]['dd']), 'RC2 totals')
    return dict(kind='p7-rc2-five-research-v1', revision=FIVE_REV[:9], config=FIVE_CONFIG,
                end='2026-11-06', principal=500000, annual=result, production=False)



def study(repo):
    def blob(name, digest=None):
        value = subprocess.check_output(['git', '-C', str(repo), 'show', REV+':'+BASE+name])
        if digest:
            require(hashlib.sha256(value).hexdigest() == digest, name)
        return value
    candidate = json.loads(blob('candidate.json'))
    cfg = json.loads(blob('join.json', CONFIG))
    require(candidate['code'] == 'P7-RC1' and candidate['account_key'] == 'bx5'
            and candidate['config_sha256'] == CONFIG and candidate['budget_cny'] == 500000
            and candidate['last_session'] == '2026-11-06' and not candidate['production']
            and all(cfg[k]['bx5'] == v for k, v in candidate['parameters'].items()), 'release identity')
    raw = blob('results/accounts.csv', 'f5a83224961b9fbfc44b8e1c5b51ad1a3c08ac84c92a40384ca48e0814a707e3')
    rows = [r for r in csv.DictReader(io.StringIO(raw.decode())) if r['k'] == 'bx5']
    annual = {}
    for mode in ('normal','tight'):
        series = sorted((r for r in rows if r['m'] == mode), key=lambda x: x['y'])
        require([int(x['y']) for x in series] == list(range(2020,2027)), 'years')
        require(sum(int(x['days']) for x in series)==1658, 'calendar')
        annual[mode] = []
        for r in series:
            net, ret, dd = [float(r[k]) for k in ('net','ret','dd')]
            require(0 <= dd <= 100 and abs(net/5000-ret)<.00001 and
                    abs(net-sum(float(r[k]) for k in ('main','d4','g4','g5','repo')))<.01, 'reconciliation')
            annual[mode].append([int(r['y']), round(net,2), round(ret,2), round(dd,2)])
    return dict(format='niuniu-mobile-snapshot-v1', kind='p7-rc1-research-v1', revision=REV[:9],
                end=candidate['last_session'], principal=500000, annual=annual,
                # Keep the RC1 root fields intact for older offline clients.
                rc2=five_study(repo))


def build(repo, dest, test=False):
    from quantlab.dipbuy.mobile_export import encrypt_snapshot, decrypt_envelope, load_passphrase
    require(dest.name == ('p7-study.test.json' if test else 'p7-study.json') and not dest.is_symlink(), 'target')
    key = 'isolated-fixture' if test else load_passphrase(ROOT/'artifacts')
    require(bool(key), 'site access')
    data = study(repo)
    with tempfile.NamedTemporaryFile('w',dir=dest.parent,delete=False) as f:
        json.dump(encrypt_snapshot(data,key), f, separators=(',',':'))
    tmp = Path(f.name)
    try:
        require(decrypt_envelope(json.loads(tmp.read_bytes()),key)==data, 'readback')
        os.replace(tmp, dest)
    finally:
        tmp.unlink(missing_ok=True)
    print(data['revision'],dest.name,'14 RC2 + 14 RC1 annual rows')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('repo',type=Path)
    parser.add_argument('destination',type=Path)
    parser.add_argument('--test',action='store_true')
    args=parser.parse_args()
    build(args.repo,args.destination,args.test)
