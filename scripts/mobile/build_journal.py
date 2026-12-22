"""Build an independent encrypted, read-only journal. Read committed reports only."""
from pathlib import Path
from collections import defaultdict
from datetime import datetime, timezone, timedelta
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'src'))
CN = timezone(timedelta(hours=8))
ROOT_REPORTS = re.compile(r'(?i)(?:CB_(?:STANDALONE_COMPARISON|STRATEGY_EXPLORATION)|G1_(?:FIXED_LIMIT|MECHANISM_STUDY|PEER_STUDY|REPLAY|SWITCHED_DAYS|VENUE_LIQUIDITY_STUDY|depth_switch_pilot|overnight_cash_pilot|split_pilot|standalone_account(?:_recovery)?|stock_(?:beta|lead)_pilot)|definition_(?:G[2345]|P[234567])_v1)\.md')
RESEARCH = re.compile(r'research/(?:F54_RISK_INDEX\.md|(?:d4|f54|p[1-7]|g[1-5]|cb|stock)_[a-z0-9_]+/(?:etf/)?[a-zA-Z0-9_-]+\.md)')
RESERVED = re.compile(r'(?i)(?:BEGIN [A-Z ]*PRIVATE KEY|ssh-(?:rsa|ed25519) |(?:token|password|passphrase|api[_-]?key|密钥|口令|密码)\s*[:=：]\s*\S+|://[^/\s]*@|[?&](?:key|token|signature)=|[a-z0-9+/_-]{80,})')


def clean(text):
    checked = re.sub(r'https://disc\.static\.szse\.cn/[A-Za-z0-9_./-]+\.PDF', '', text)
    if RESERVED.search(checked):
        raise ValueError('疑似敏感字段，终止打包')
    text = re.sub(r'(?<!\w)/(?:opt|tmp|mnt|Users|root|home|www|var)/[^\s，。；、（）()「」【】\x60<>\[\]"\'|]+', '〔本地路径〕', text)
    text = re.sub(r'(?i)[a-z]:\\[^\s，。；、（）()\x60<>\[\]"\'|]+', '〔本地路径〕', text)
    text = re.sub(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', '〔地址〕', text)
    return text.strip()


def group(key):
    if key == 'definition_p7_v1' or key.startswith(('p6_p7_', 'p7_')): return 'P7 组合'
    if key.startswith('d4_'): return 'D4'
    if key.startswith(('f54_', 'stock_')): return 'F5-4'
    if key.startswith('p1_'): return 'P1'
    if key.startswith(('g', 'cb_', 'definition_g')): return 'G 系列与转债'
    if key.startswith(('p5_', 'p6_', 'definition_p5_', 'definition_p6_')): return 'P5 与 P6'
    return 'P2 至 P4'


def snapshot(repo):
    def git(*args):
        return subprocess.check_output(['git', '-C', str(repo), *args])
    rev = git('rev-parse', 'HEAD').decode().strip()
    names = git('ls-tree', '-r', '--name-only', rev).decode().splitlines()
    files = {f for f in names if ROOT_REPORTS.fullmatch(f) or RESEARCH.fullmatch(f)}
    unknown = [p for p in names if p.startswith('research/') and p.endswith('.md') and p not in files]
    if unknown:
        raise ValueError('请先检查尚未分类的研究文档 ' + str(unknown))
    if not files:
        raise ValueError('没有历史报告')
    versions = {}
    for line in git('log', '--format=@%H %ct', '--name-only', rev, '--', '*.md').decode().splitlines():
        if line.startswith('@'):
            sha, ts = line[1:].split()
        elif line in files:
            versions.setdefault(line, (sha, int(ts)))
    assert set(versions) == files
    packs = defaultdict(list)
    for name in sorted(files):
        if name.startswith('research/'):
            key = name.split('/')[1].removesuffix('.md').lower()
            if '/etf/' in name: key += '_etf'
            if key in ('p1_g3', 'g1_archive_1213') and Path(name).stem != 'README':
                key += '_' + Path(name).stem.lower()
        else:
            key = Path(name).stem.lower()
        packs[key].append(name)
    items = []
    for key, paths in packs.items():
        docs = []
        def rank(p):
            return ({'report.md':0,'README.md':1,'method.md':2}.get(Path(p).name,3), versions[p][1], p)
        for path in sorted(paths, key=rank):
            raw = git('show', rev + ':' + path)
            body = clean(raw.decode('utf-8-sig'))
            sha, ts = versions[path]
            title, _, text = body.partition('\n')
            title = title.lstrip('# ').strip()
            if not title or not text.strip(): raise ValueError(path)
            docs.append(dict(file=Path(path).name, title=title, text=text.strip(), sha=sha[:9],
                             digest=hashlib.sha256(raw).hexdigest(), date=datetime.fromtimestamp(ts,CN).isoformat(timespec='minutes')))
        assert re.fullmatch('[a-z0-9_-]+', key)
        date = max(d['date'] for d in docs)
        if key.startswith('g1_archive_1213'):
            date = '2026-12-13'
        items.append(dict(id=key, group=group(key), date=date, docs=docs))
    items.sort(key=lambda i:(i['date'],i['id']), reverse=True)
    assert len(files) == sum(len(item['docs']) for item in items)
    return dict(format='niuniu-research-journal-v1', generated_at=datetime.now(CN).isoformat(timespec='minutes'),
                revision=rev[:9], count=len(files), items=items)


def build(repo, dest, test=False):
    from quantlab.dipbuy.mobile_export import encrypt_snapshot, decrypt_envelope, load_passphrase
    data = snapshot(repo)
    key = 'isolated-fixture' if test else load_passphrase(ROOT / 'artifacts')
    if not key:
        raise RuntimeError('缺少本站口令，停止构建')
    env = encrypt_snapshot(data, key, compress=True)        # 需要线上 journal.js 为 v116 或更新
    assert decrypt_envelope(env, key) == data
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.is_symlink() or (test and dest.name != 'journal.test.json'):
        raise ValueError('目标文件不符合要求')
    tmp = dest.with_suffix('.part')
    with tmp.open('x', encoding='utf-8') as out:
        json.dump(env, out, separators=(',', ':'))
    os.replace(tmp, dest)
    assert decrypt_envelope(json.loads(dest.read_bytes()), key) == data
    print(data['revision'], len(data['items']), data['count'], dest.stat().st_size, data['items'][0]['id'])


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('repo', type=Path)
    p.add_argument('dest', type=Path)
    p.add_argument('--test', action='store_true')
    p.add_argument('--publish', action='store_true', help='只更新配置站点的加密日志')
    args = p.parse_args()
    if args.publish and (args.test or args.dest.name != 'journal.json'):
        p.error('发布只允许正式 journal.json')
    build(args.repo, args.dest, args.test)
    if args.publish:
        from quantlab.dipbuy.mobile_export import load_config, push_bytes
        target = load_config(ROOT / 'artifacts')
        if not target:
            raise SystemExit('缺少本站发布配置')
        push_bytes(target['host'], target['remote_dir'].rstrip('/') + '/journal.json', args.dest.read_bytes())
