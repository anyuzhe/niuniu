"""Loading, caching and offline checks against a local server with synthetic data. No external traffic.

python check_load.py JOURNAL_TEST_JSON            run the checks
python check_load.py JOURNAL_TEST_JSON --bench    print timings and bytes on a slow link
"""
import argparse
import gzip
import hashlib
import json
import os
import random
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / 'src'), str(ROOT / 'scripts/mobile')]
from check_p5_web import DAY, NOW, TEST_KEY  # noqa: E402
from check_p7_web import receipt  # noqa: E402
from quantlab.dipbuy.mobile_export import decrypt_envelope, encrypt_snapshot  # noqa: E402

TYPES = {'.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json',
         '.png': 'image/png', '.webmanifest': 'application/manifest+json'}


def pack(obj, zipped):
    kw = dict(compress=True) if zipped else {}
    return json.dumps(encrypt_snapshot(obj, TEST_KEY, **kw), separators=(',', ':')).encode()


def snapshots(zipped, rows=11000):
    """Synthetic pages with the size and compressibility of the published ones."""
    rnd, base = random.Random(7), dict(
        format='niuniu-mobile-snapshot-v1', data_date=DAY, plan_day=DAY, generated_at=NOW.isoformat(),
        live_status_access='mock', f_catalog=dict(strategies={'P1': {}, 'G1': {}}, conditions=[]))
    pad = [dict(date='2026-%02d-%02d' % (i // 28 % 12 + 1, i % 28 + 1), code='sh.60%04d' % (i % 900), name='合成样本', side='buy',
                price=round(10 + (i % 97) / 100 + rnd.randrange(9) / 100, 2), qty=100 * (i % 40), ret=round(rnd.randrange(400) / 1e4, 4),
                note='模拟成交记录') for i in range(rows)]
    full = dict(base, pad=pad + pad[:rows // 2])
    research = pack(full, zipped)
    light = dict(base, pad=pad, history_iv=json.loads(research)['iv'])
    return {'home.json': pack(light, zipped), 'research.json': research, 'data.json': pack(full, False) if zipped else research}


class Site:
    def __init__(self, web, files, rate=0, delay=0.0, headers=None):
        self.headers, self.status = headers or {}, lambda t: None      # extra response headers, live receipt edits
        self.web, self.files, self.rate, self.delay = Path(web), files, rate, delay
        self.log, self.mode, self.lock = [], {}, threading.Lock()
        site = self

        class Handler(BaseHTTPRequestHandler):
            protocol_version = 'HTTP/1.1'

            def log_message(self, *a):
                pass

            def do_GET(self):
                name = self.path.split('?')[0].lstrip('/') or 'index.html'
                how = site.mode.get(name) or site.mode.get('*')
                if how == 'down':
                    self.close_connection = True
                    return self.connection.close()
                time.sleep(site.delay)
                if name == 'api/trade/status':
                    state = receipt()
                    site.status(state)
                    body = json.dumps(state).encode()
                elif name in site.files:
                    body = site.files[name]
                elif (site.web / name).is_file() and '..' not in name:
                    body = (site.web / name).read_bytes()
                else:
                    self.send_response(404)
                    self.send_header('Content-Length', '0')
                    return self.end_headers()
                tag = None if name.startswith('api/') else 'W/"' + hashlib.sha256(body).hexdigest()[:12] + '"'
                if tag and not how and self.headers.get('If-None-Match') == tag:
                    site.log.append((name, 304, 0))
                    self.send_response(304)
                    self.send_header('ETag', tag)
                    self.send_header('Cache-Control', 'no-cache')
                    return self.end_headers()
                data = gzip.compress(body, 2)
                site.log.append((name, 200, len(data)))
                self.send_response(200)
                self.send_header('Content-Type', TYPES.get(Path(name).suffix, 'application/json'))
                self.send_header('Content-Encoding', 'gzip')
                self.send_header('Content-Length', str(len(data)))
                self.send_header('Cache-Control', 'no-cache' if tag else 'private, no-store')
                if tag:
                    self.send_header('ETag', tag)
                for key, value in site.headers.items():
                    self.send_header(key, value)
                self.end_headers()
                try:
                    if how == 'stall':
                        self.wfile.write(data[:len(data) // 2])
                        self.wfile.flush()
                        return time.sleep(6)
                    if how == 'slow':                      # keeps arriving, but takes longer than the idle limit overall
                        size = len(data) // 14 + 1
                        for i in range(0, len(data), size):
                            self.wfile.write(data[i:i + size])
                            self.wfile.flush()
                            time.sleep(0.2)
                        return
                    if site.rate:
                        for i in range(0, len(data), 16384):
                            with site.lock:
                                self.wfile.write(data[i:i + 16384])
                                self.wfile.flush()
                                time.sleep(len(data[i:i + 16384]) / site.rate)
                        return
                    self.wfile.write(data)
                except (BrokenPipeError, ConnectionResetError):
                    pass

        self.server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
        self.server.daemon_threads = True
        self.url = 'http://localhost:%d/' % self.server.server_port
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def took(self):
        out, self.log = self.log, []
        return out


# 15 and 20 second idle limits become 0.75 and 1 second
FAST = "const t0=window.setTimeout;window.setTimeout=(f,ms,...a)=>t0(f,ms>=15000&&ms<=20000?ms/20:ms,...a);"
PASS = "localStorage.setItem('niuniu_mobile_pass','%s');" % TEST_KEY


def open_page(browser, *scripts, workers='allow', cpu=1):
    ctx = browser.new_context(viewport=dict(width=390, height=844), service_workers=workers, timezone_id='Asia/Shanghai')
    page = ctx.new_page()
    page.set_default_timeout(9000)
    page.bad = []
    page.on('pageerror', lambda e: page.bad.append(str(e)[:160]))
    for s in scripts:
        page.add_init_script(s)
    if cpu > 1:
        ctx.new_cdp_session(page).send('Emulation.setCPUThrottlingRate', dict(rate=cpu))
    return page


def checks(browser, site):
    page = open_page(browser, PASS)
    board = page.locator('.pv-board')
    page.goto(site.url + '#live')
    board.first.wait_for()
    page.wait_for_function("navigator.serviceWorker.controller")
    assert not [x for x in site.took() if x[0] == 'data.json']
    page.reload()
    board.first.wait_for()
    page.wait_for_timeout(300)
    site.took()
    page.reload()
    board.first.wait_for()
    page.wait_for_timeout(300)
    again = {n: s for n, s, _ in site.took()}
    assert again['home.json'] == again['app.js'] == again['style.css'] == 304, again
    page.goto(site.url + 'journal.html')
    page.locator('.entry').first.wait_for()
    assert '离线' not in page.locator('#foot').inner_text()
    page.wait_for_timeout(400)
    site.mode = {'*': 'down'}
    page.reload()
    page.locator('.entry').first.wait_for()
    assert '离线缓存' in page.locator('#foot').inner_text()
    page.goto(site.url + '#tab-market')
    page.reload()
    page.locator('.banner.warn', has_text='离线缓存').first.wait_for()
    site.mode = {}
    page.evaluate("dispatchEvent(new Event('online'))")
    page.wait_for_function("!document.querySelector('main').innerText.includes('离线缓存')")
    assert not page.bad, page.bad
    page.context.close()
    print('OK cache, offline and recovery', flush=True)


def journal_checks(browser, site):
    site.mode = {'journal.json': 'slow'}
    page = open_page(browser, PASS, FAST, workers='block')
    page.goto(site.url + 'journal.html')
    page.locator('.entry').first.wait_for()
    total = page.locator('.entry').count()
    fire = """([v,type,composing])=>{const q=document.querySelector('#query');q.value=v;
        q.dispatchEvent(type==='input'?new InputEvent('input',{isComposing:composing}):new CompositionEvent(type));}"""
    page.evaluate(fire, ['zhu cang', 'input', True])
    page.wait_for_timeout(400)
    assert page.locator('.entry').count() == total
    page.evaluate(fire, ['D4-R35', 'compositionend', False])
    page.wait_for_function("n=>{const k=document.querySelectorAll('.entry').length;return k>0&&k<n}", arg=total)
    page.evaluate(fire, ['无效搜索词000no', 'input', False])
    page.wait_for_function("!document.querySelector('.entry')")
    page.locator('#clear').click()
    assert page.locator('.entry').count() == total
    site.mode = {'journal.json': 'stall'}
    page.reload()
    page.locator('#retry').wait_for()
    assert '下载失败' in page.locator('#message').inner_text()
    assert not page.bad, page.bad
    page.context.close()
    print('OK journal slow link, stall and search', flush=True)


def layout_checks(browser, site):
    page = open_page(browser, PASS, workers='block')
    page.goto(site.url + '#live')
    page.locator('.pv-leg').first.wait_for()
    for leg in page.locator('.pv-leg h3').all():          # the strategy code stays on one line
        assert leg.evaluate('''e=>{const r=document.createRange();r.selectNode([...e.childNodes].find(n=>n.nodeType===3));
            return r.getClientRects().length}''') == 1
    page.goto(site.url + '#P7')
    assert page.locator('header h1').inner_text() == 'P7 · 五档组合'
    page.goto(site.url + '#strategies')
    page.locator('main [data-open]').first.wait_for()
    a, b = (page.locator('header .btn').nth(i).bounding_box() for i in (0, 1))
    assert 0 < b['x'] - a['x'] - a['width'] < 20
    page.goto(site.url + 'journal.html')
    page.locator('.excerpt').first.wait_for()
    assert not [t for t in page.locator('.excerpt').all_inner_texts() if t.startswith('>')]
    assert not page.bad, page.bad
    page.context.close()
    print('OK layout', flush=True)


def home_checks(browser, site):
    site.mode = {'home.json': 'slow'}
    page = open_page(browser, PASS, FAST, workers='block')
    page.goto(site.url + '#live')
    page.locator('.pv-board').first.wait_for()
    site.mode = {'home.json': 'stall', 'data.json': 'stall'}
    page.reload()
    page.locator('#retry').wait_for()
    assert '下载超时' in page.locator('main,.gate').first.inner_text()
    site.mode = {}
    page.locator('#retry').click()
    page.locator('.pv-board').first.wait_for()
    assert not page.bad, page.bad
    page.context.close()
    site.took()
    page = open_page(browser, PASS, 'delete window.DecompressionStream;', workers='block')
    page.goto(site.url + '#live')
    page.locator('.pv-board').first.wait_for()
    names = [n for n, _, _ in site.took()]
    assert 'data.json' in names and 'home.json' not in names
    page.context.close()
    page = open_page(browser, workers='block')
    page.goto(site.url + '#live')
    page.locator('#pass').fill('wrong-passphrase')
    page.locator('#unlock button[type=submit]').click()
    page.locator('.err', has_text='口令不对').wait_for()
    page.locator('#pass').fill(TEST_KEY)
    page.locator('#unlock button[type=submit]').click()
    page.locator('.pv-board').first.wait_for()
    page.context.close()
    print('OK home slow link, stall, old browser and passphrase', flush=True)


def bench(browser, site):
    def visit(page, path, ready):
        site.took()
        start = time.perf_counter()
        page.goto('about:blank')
        page.goto(site.url + path)
        page.locator(ready).first.wait_for(timeout=60000)
        sec = time.perf_counter() - start
        page.wait_for_timeout(500)
        return round(sec, 2), sum(b for _, _, b in site.took()) // 1024
    page = open_page(browser, PASS, cpu=4)
    for label, path, ready in (('home', '#live', '.pv-board'), ('journal', 'journal.html', '.entry')):
        first = visit(page, path, ready)
        page.wait_for_timeout(1500)
        visit(page, path, ready)
        print(label, 'first', first, 'again', visit(page, path, ready), '(seconds, KB)', flush=True)
    page.context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('journal', type=Path, help='journal.test.json from build_journal.py --test')
    parser.add_argument('--bench', action='store_true')
    parser.add_argument('--web', type=Path, default=ROOT / 'web/mobile_bench')
    parser.add_argument('--plain', action='store_true', help='serve the old uncompressed envelopes')
    parser.add_argument('--only', choices=('cache', 'journal', 'home', 'layout'))
    args = parser.parse_args()
    data = decrypt_envelope(json.loads(args.journal.read_bytes()), TEST_KEY)
    data.pop('early', None)                                  # the follow-up file is covered by check_journal.cjs
    files = dict(snapshots(not args.plain), **{'journal.json': pack(data, not args.plain)})
    with sync_playwright() as driver:
        chrome = driver.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), headless=True)
        try:
            if args.bench:
                bench(chrome, Site(args.web, files, rate=500_000, delay=0.08))     # 4 Mbit/s, 80 ms
            else:
                for name, run in (('cache', checks), ('journal', journal_checks), ('home', home_checks), ('layout', layout_checks)):
                    if args.only in (None, name):
                        run(chrome, Site(args.web, files))
        finally:
            chrome.close()
