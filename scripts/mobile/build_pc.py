"""Assemble the desktop site from web/pc_bench and the shared mobile sources.

python scripts/mobile/build_pc.py OUTPUT_DIR

The desktop pages run the same app.js, style.css and journal.js as the phone. Asset
links carry a content hash, so a changed file is always fetched. No data is written.
"""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MOBILE, PC = ROOT / 'web/mobile_bench', ROOT / 'web/pc_bench'
SHARED = ['app.js', 'style.css', 'journal.js', 'journal.css', 'icon-180.png', 'icon-192.png', 'icon-512.png']
OWN = ['pc.js', 'pc.css', 'pc-theme.js', 'pc-journal.js', 'pc-journal.css']


def swap(text, old, new):
    if text.count(old) != 1:
        raise ValueError('expected exactly one: ' + old)
    return text.replace(old, new)


def build():
    files = {n: (MOBILE / n).read_bytes() for n in SHARED}
    files.update({n: (PC / n).read_bytes() for n in OWN})
    journal = (MOBILE / 'journal.html').read_text(encoding='utf-8')
    journal = re.sub(r'(journal\.(?:css|js))\?v=\d+', r'\1', journal)
    journal = swap(journal, '<link rel="stylesheet" href="journal.css">',
                   '<link rel="stylesheet" href="journal.css">\n<link rel="stylesheet" href="pc-journal.css">\n<script src="pc-theme.js"></script>')
    journal = swap(journal, '</head>', '<script defer src="pc-journal.js"></script>\n</head>')
    journal = swap(journal, '牛牛策略</a>', '牛牛工作台</a>')
    pages = {'index.html': (PC / 'index.html').read_text(encoding='utf-8'), 'journal.html': journal}
    for name, html in pages.items():
        def stamp(m):
            return '%s="%s?v=%s"' % (m[1], m[2], hashlib.sha256(files[m[2]]).hexdigest()[:10])
        files[name] = re.sub(r'(href|src)="([\w-]+\.(?:css|js))"', stamp, html).encode()
    manifest = json.loads((MOBILE / 'manifest.webmanifest').read_text(encoding='utf-8'))
    manifest.update(name='牛牛工作台', short_name='牛牛工作台', orientation='any')
    files['manifest.webmanifest'] = json.dumps(manifest, ensure_ascii=False, indent=1).encode()
    release = hashlib.sha256(b''.join(files[n] for n in sorted(files))).hexdigest()[:12]
    worker = (MOBILE / 'sw.js').read_text(encoding='utf-8')
    worker, n = re.subn(r"const CACHE = '[^']+';", "const CACHE = 'niuniu-bench-pc-%s';" % release, worker)
    if n != 1:
        raise ValueError('sw.js cache name not found')
    files['sw.js'] = swap(worker, "'journal.js'];", "'journal.js', " + ', '.join("'%s'" % x for x in OWN) + '];').encode()
    return files


if __name__ == '__main__':
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    made = build()
    for name, body in made.items():
        (out / name).write_bytes(body)
    print(len(made), 'files', sum(map(len, made.values())) // 1024, 'KB')
