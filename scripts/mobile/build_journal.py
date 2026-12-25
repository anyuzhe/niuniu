"""Build the encrypted, read-only research journal. Read committed reports only.

python scripts/mobile/build_journal.py /opt/automation OUTPUT_DIR [--publish LIVE_JOURNAL_JSON]
Writes three files: the trade repo research, the early research loaded afterwards, and the workbook.
"""
from pathlib import Path
import argparse
import base64
import importlib.util
import json
import os
import re
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'src'))
CARD = 1600        # 记录卡每栏最多字数，原文在卡片下方完整显示
RESERVED = re.compile(r'(?i)(?:BEGIN [A-Z ]*PRIVATE KEY|ssh-(?:rsa|ed25519) |(?:token|password|passphrase|api[_-]?key|密钥|口令|密码)\s*[:=：]\s*\S+|://[^/\s]*@|[?&](?:key|token|signature)=)')
LONG = re.compile(r'[A-Za-z0-9+/_-]{80,}')


def clean(text):
    checked = re.sub(r'https://disc\.static\.szse\.cn/[A-Za-z0-9_./-]+\.PDF', '', text)
    # 长串只放行由短词组成的文件路径，像密钥的一律拦下
    odd = [m for m in LONG.findall(checked) if '+' in m or len(re.split('[/_-]', m)) < 5 or max(map(len, re.split('[/_-]', m))) >= 45]
    if RESERVED.search(checked) or odd:
        raise ValueError('疑似敏感字段，终止打包')
    text = re.sub(r'(?<!\w)/(?:opt|tmp|mnt|Users|Volumes|root|home|www|var)/[^\s，。；、（）()「」【】\x60<>\[\]"\'|]+', '〔本地路径〕', text)
    text = re.sub(r'(?i)[a-z]:\\[^\s，。；、（）()\x60<>\[\]"\'|]+', '〔本地路径〕', text)
    text = re.sub(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', '〔地址〕', text)
    return text.strip()


def ledger(repo):
    """研究的整理规则只有一份，在交易仓 tools/research_log.py。"""
    spec = importlib.util.spec_from_file_location('research_log', Path(repo) / 'tools/research_log.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


PATHS = ('files', 'docs', 'digest', 'archive')        # 仓库内相对路径和摘要，不是正文


def scrub(value):
    if isinstance(value, str): return clean(value) if value.strip() else value
    if isinstance(value, dict): return {k: v if k in PATHS else scrub(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)): return [scrub(v) for v in value]
    return value


def web_item(x):
    docs = []
    for path in x['docs']:
        body = x['text'][path].lstrip('\ufeff').strip()
        head, _, text = body.partition('\n')
        title = head.lstrip('# ').strip() if head.startswith('#') else ''
        commit = x['stamps'][path]
        docs.append(dict(file=Path(path).name, title=title or Path(path).stem, text=(text if title else body).strip() or '（空文档）', sha=commit[0],
                         digest=x['digest'][path], date=commit[1]))
    fields = {k: v if len(v) <= CARD else v[:CARD] + '……\n后面见下方原文。' for k, v in x['fields'].items()}
    return dict(id=x['id'], group=x['group'], date=x['date'], docs=docs,
                record=dict(title=x['title'], state=x['state'], checked=x['checked'], start=x['start'], fields=fields, src=x['src'],
                            commits=x['commits'], files=[[n.removeprefix('research/' + x['id'] + '/'), z] for n, z in x['files']], archive=x['archive']))


def snapshots(repo):
    """返回 主日志、早期研究、总表 三份数据。"""
    tool = ledger(repo)
    data = tool.collect(Path(repo))
    for x in data['items']:
        x['archive'] = [re.sub(r'^.*?(?=trade-archive)', '', a) for a in x['archive']]
    data['items'] = [scrub(x) for x in data['items']]
    wrap = lambda items, **more: dict(format='niuniu-research-journal-v1', generated_at=data['generated_at'], revision=data['revision'],
                                      count=sum(len(i['docs']) for i in items), items=items, **more)
    main = [web_item(x) for x in data['items'] if x['source'] == '交易仓']
    early = [web_item(x) for x in data['items'] if x['source'] != '交易仓']
    ids = [i['id'] for i in main + early]
    if len(ids) != len(set(ids)) or not all(re.fullmatch('[a-z0-9_-]+', i) for i in ids):
        raise ValueError('研究编号重复或不合规')
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / 'book.xlsx'
        tool.excel(data, path)
        sheet = base64.b64encode(path.read_bytes()).decode()
    return {'journal': wrap(main, early=bool(early), book=True), 'journal-early': wrap(early) if early else None,
            'journal-book': dict(format='niuniu-research-book-v1', generated_at=data['generated_at'], name='策略研究总表_%s.xlsx' % data['generated_at'][:10], xlsx=sheet)}


def build(repo, folder, test=False):
    from quantlab.dipbuy.mobile_export import encrypt_snapshot, decrypt_envelope, load_passphrase
    key = 'isolated-fixture' if test else load_passphrase(ROOT / 'artifacts')
    if not key:
        raise RuntimeError('缺少本站口令，停止构建')
    folder.mkdir(parents=True, exist_ok=True)
    made = []
    for name, data in snapshots(repo).items():
        if data is None:
            continue
        dest = folder / (name + ('.test.json' if test else '.json'))
        if dest.is_symlink():
            raise ValueError('目标文件不符合要求')
        env = encrypt_snapshot(data, key, compress=True)        # 需要线上 journal.js 为 v117 或更新
        tmp = dest.with_suffix('.part')
        with tmp.open('x', encoding='utf-8') as out:
            json.dump(env, out, separators=(',', ':'))
        os.replace(tmp, dest)
        assert decrypt_envelope(json.loads(dest.read_bytes()), key) == data
        made.append(dest)
        print(dest.name, dest.stat().st_size, data.get('count', ''), len(data.get('items', [])))
    return made


def missing(new, old):
    """线上已有的研究和文档必须都还在。同一篇允许更新内容。"""
    have = {(i['id'], d['file'], d['title']) for part in new if part for i in part['items'] for d in i['docs']}
    have |= {(i['id'], d['file']) for part in new if part for i in part['items'] for d in i['docs']}
    return [(i['id'], d['file']) for i in old['items'] for d in i['docs'] if (i['id'], d['file'], d['title']) not in have and (i['id'], d['file']) not in have]


def publish(folder, live, others):
    """先核对不丢条目，再依次发早期研究、总表，最后发主日志。主日志放最后，页面不会读到半套数据。"""
    from quantlab.dipbuy.mobile_export import decrypt_envelope, load_config, load_passphrase, push_bytes
    key, target = load_passphrase(ROOT / 'artifacts'), load_config(ROOT / 'artifacts')
    if not key or not target:
        raise SystemExit('缺少本站口令或发布配置')
    read = lambda path: decrypt_envelope(json.loads(path.read_bytes()), key)
    lost = missing([read(folder / 'journal.json'), read(folder / 'journal-early.json')], read(live))
    if lost:
        raise SystemExit('新版少了线上已有的内容，停止发布 %s' % lost[:10])
    main = target['remote_dir'].rstrip('/')
    for name in ('journal-early.json', 'journal-book.json', 'journal.json'):
        for where in [main] + ([] if name == 'journal.json' else others):
            push_bytes(target['host'], where.rstrip('/') + '/' + name, (folder / name).read_bytes(), timeout=600)
            print('已发布', where, name)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('repo', type=Path)
    p.add_argument('folder', type=Path, help='输出目录，写入 journal、journal-early、journal-book 三个文件')
    p.add_argument('--test', action='store_true', help='用公开测试口令，文件名带 .test')
    p.add_argument('--publish', type=Path, metavar='LIVE', help='LIVE 是刚取回的线上 journal.json，确认不丢内容后发布')
    p.add_argument('--also', action='append', default=[], metavar='DIR', help='早期研究和总表另发一份到的站点目录，如电脑版')
    args = p.parse_args()
    if args.publish and args.test:
        p.error('测试数据不能发布')
    build(args.repo, args.folder, args.test)
    if args.publish:
        publish(args.folder, args.publish, args.also)
