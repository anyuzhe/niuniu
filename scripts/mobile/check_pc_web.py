"""Desktop site checks. Local server and synthetic or scrubbed fixtures only, no external traffic.

python scripts/mobile/check_pc_web.py FIXTURE_DIR --only NAME

FIXTURE_DIR holds home.json, research.json, data.json, the three journal files and p5/p6/p7-study.json,
all encrypted with the test passphrase. parity proves that every phone page is fully
present on the desktop: same text, same controls.
"""
import argparse
import csv
import json
import os
import re
import sys
import tempfile
import time
from pathlib import Path

from playwright.sync_api import Error, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / 'src'), str(ROOT / 'scripts/mobile')]
import build_pc  # noqa: E402
from check_load import PASS, Site  # noqa: E402
from check_p5_web import TEST_KEY  # noqa: E402
from quantlab.dipbuy.mobile_export import decrypt_envelope  # noqa: E402

DATA = ('home.json', 'research.json', 'data.json', 'journal.json', 'journal-early.json', 'journal-book.json', 'p5-study.json', 'p6-study.json', 'p7-study.json')
IDLE = "!/正在读取|加载中|正在下载/.test(document.body.innerText)"
READ = r"""()=>{const m=document.querySelector('main'),out=[];
 m.querySelectorAll('details').forEach(d=>d.open=true);
 const w=document.createTreeWalker(m,NodeFilter.SHOW_TEXT);
 while(w.nextNode()){const p=w.currentNode.parentElement;if(p.closest('.section-picker,script'))continue;
  const t=w.currentNode.textContent.replace(/\s+/g,' ').trim();if(t)out.push(t);}
 const c={};for(const a of ['open','pick','ff','f','code','btall','fy','impact','annual-peer','trade-query','trade-leg','condition','follow','view','home-mode','scroll-section'])c[a]=m.querySelectorAll('[data-'+a+']').length;
 c.chart=m.querySelectorAll('svg.chart').length;c.input=m.querySelectorAll('input,select').length;return [out,c]}"""


def wait(page, script, arg=None, limit=9.0):
    """Poll with evaluate: wait_for_function needs eval, which the site policy forbids."""
    end = time.monotonic() + limit
    while time.monotonic() < end:
        try:
            if page.evaluate(script, arg):
                return
        except Error as e:                                    # page is navigating
            if 'context' not in str(e) and 'navigat' not in str(e):
                raise
        page.wait_for_timeout(60)
    raise AssertionError('timed out: ' + script)


def clean(text):
    """Clock readings and ages differ between two page loads."""
    return re.sub(r'\d+ (?:秒|分钟)前|\d{1,2}:\d{2}(?::\d{2})?', '#', text)


class Run:
    def __init__(self, browser, folder):
        self.browser, self.folder = browser, Path(folder)
        self.site_dir = Path(tempfile.mkdtemp(prefix='pc-site-'))
        for name, body in build_pc.build().items():
            (self.site_dir / name).write_bytes(body)
        self.files = {n: (self.folder / n).read_bytes() for n in DATA}

    def site(self, web=None):
        return Site(web or self.site_dir, self.files, headers={'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; "
                    "connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"})

    def page(self, w=1440, h=900, theme='light', workers='block', scripts=(PASS,)):
        ctx = self.browser.new_context(viewport=dict(width=w, height=h), color_scheme=theme, service_workers=workers,
                                       timezone_id='Asia/Shanghai', accept_downloads=True)
        page = ctx.new_page()
        page.set_default_timeout(9000)
        page.bad = []
        page.on('pageerror', lambda e: page.bad.append(str(e)[:200]))
        page.on('console', lambda m: m.type == 'error' and page.bad.append(m.text[:200]))
        for s in scripts:
            page.add_init_script(s)
        return page


def go(page, site, route):
    page.goto(site.url + route) if page.url == 'about:blank' else page.evaluate('r=>{location.hash=r}', route)
    page.wait_for_timeout(60)
    wait(page, IDLE)


def parity(run, part=0, parts=1):
    snap = decrypt_envelope(json.loads(run.files['data.json']), TEST_KEY)
    phone_site, desk_site = run.site(ROOT / 'web/mobile_bench'), run.site()
    phone, desk = run.page(390, 844), run.page()
    phone.goto(phone_site.url + '#strategies')
    phone.locator('#f-series-list [data-open]').first.wait_for()
    routes = ['#' + x for x in phone.eval_on_selector_all('#f-series-list [data-open]', 'a=>a.map(x=>x.dataset.open)')]
    routes = list(dict.fromkeys(['#tab-today', '#live', '#tab-holdings', '#tab-market', '#strategies', '#returns', '#f-catalog', '#guide'] + routes))
    assert len(routes) > 40 and set(snap['f_catalog']['strategies']) <= {r[1:] for r in routes}
    texts = 0
    for route in routes[part::parts]:
        go(phone, phone_site, route)
        go(desk, desk_site, route)
        (a, ca), (b, cb) = phone.evaluate(READ), desk.evaluate(READ)
        have = {}
        for t in map(clean, b):
            have[t] = have.get(t, 0) + 1
        lost = []
        for t in map(clean, a):
            if have.get(t, 0):
                have[t] -= 1
            else:
                lost.append(t)
        assert not lost, (route, len(lost), lost[:5])
        assert all(cb[k] >= v for k, v in ca.items()), (route, ca, cb)
        texts += len(a)
    assert not phone.bad and not desk.bad, (phone.bad, desk.bad)
    print('OK parity', len(routes[part::parts]), 'pages', texts, 'texts', flush=True)


def compare(run):
    snap = decrypt_envelope(json.loads(run.files['data.json']), TEST_KEY)
    sc, site, page = snap['site_comparison'], run.site(), run.page()
    go(page, site, '#compare')
    page.locator('[data-plot="nav"] .pc-line').nth(2).wait_for()

    def league():
        return {r[0]: r[1:] for r in page.eval_on_selector_all('[data-pc-name="策略排行"] tbody tr',
                "a=>a.map(r=>[r.querySelector('[data-pick-row]').dataset.pickRow,...[...r.cells].slice(2,8).map(c=>parseFloat(c.textContent))])")}
    full = league()
    assert len(full) >= 28
    for k, v in sc['rows'].items():                       # figures computed here must equal the published ones
        assert abs(full[k][1] - v['cagr'] * 100) < .11 and abs(full[k][2] - v['mdd'] * 100) < .11, (k, full[k], v['cagr'], v['mdd'])
    page.locator('[data-span="2024"]').click()
    year = league()
    for k, v in sc['rows'].items():
        assert abs(year[k][0] - v['annual']['2024'] * 100) < .11, (k, year[k], v['annual']['2024'])
    page.locator('[data-add]').select_option('fusion4')
    assert page.locator('[data-plot="nav"] .pc-line').count() == 4
    page.locator('[data-drop="F5-4"]').click()
    assert page.locator('.pc-chip').count() == 3
    page.locator('[data-from]').fill('2025-03-03')
    page.locator('[data-to]').fill('2025-06-30')
    wait(page, "document.querySelector('[data-pc-name=\"策略排行\"]').closest('section').textContent.includes('2025-03-03 至 2025-06-30')")
    page.locator('[data-from]').fill('2026-01-05')         # reversed range is refused
    page.locator('#nn-toast', has_text='开始日期').wait_for()
    page.locator('[data-span="all"]').click()
    page.locator('[data-order="mdd"]').click()
    col = [v[2] for v in league().values()]
    assert col == sorted(col, reverse=True)
    page.locator('[data-plot="nav"]').scroll_into_view_if_needed()
    box = page.locator('[data-plot="nav"]').bounding_box()
    page.mouse.move(box['x'] + box['width'] / 2, box['y'] + 100)
    assert page.locator('[data-read] b').first.inner_text()[:4] in ('2022', '2023')
    page.locator('[data-log]').uncheck()
    page.reload()
    page.locator('.pc-chip').first.wait_for()
    assert page.locator('.pc-chip').count() == 3 and not page.locator('[data-log]').is_checked()
    with page.expect_download() as got:
        page.locator('section:has([data-pc-name="策略排行"]) .pc-export button').click()
    rows = list(csv.reader(Path(got.value.path()).read_text('utf-8-sig').splitlines()))
    assert len(rows) == len(full) + 1 and '最大回撤' in ''.join(rows[0])
    assert not page.bad, page.bad
    print('OK compare', flush=True)


def stocks(run):
    site, page = run.site(), run.page()
    go(page, site, '#stocks')
    page.locator('[data-kline] svg').wait_for()
    total = page.locator('[data-stock]').count()
    page.locator('[data-stock-sort="d20"]').click()
    vals = page.eval_on_selector_all('[data-stock]', 'a=>a.map(r=>parseFloat(r.cells[4].textContent)).filter(x=>!isNaN(x))')
    assert total > 500 and vals == sorted(vals, reverse=True)
    second = page.locator('[data-stock]').nth(1)
    code = second.get_attribute('data-stock')
    second.click()
    assert code[3:] in page.locator('[data-stock-view] h2').first.inner_text()
    page.keyboard.press('ArrowDown')
    assert page.evaluate("document.activeElement.dataset.stock") != code
    box = page.locator('[data-kline]').bounding_box()
    page.mouse.move(box['x'] + 40, box['y'] + 80)
    early = page.locator('[data-kread] b').first.inner_text()
    page.mouse.move(box['x'] + box['width'] - 90, box['y'] + 80)
    assert early < page.locator('[data-kread] b').first.inner_text()
    page.locator('[data-stock-word]').fill(code[3:])
    assert page.locator('[data-stock]').count() == 1
    go(page, site, '#trades')
    rows = page.locator('[data-deals] tbody tr')
    n = rows.count()
    page.locator('[data-deals] th button', has_text='成交价').click()
    prices = [float(t.split(' ~ ')[0]) for t in page.locator('[data-deals] tbody tr td:nth-child(5)').all_inner_texts()]
    assert prices == sorted(prices, reverse=True)
    page.locator('[data-deal-side]').select_option('buy')
    buys = rows.count()
    assert 0 < buys < n and '卖出' not in rows.first.inner_text()
    page.locator('[data-deal-id]').select_option('F5-4')
    assert 0 < rows.count() < buys
    name = rows.first.locator('[data-see]').inner_text()
    page.locator('[data-deal-word]').fill(name)
    assert all(name in t for t in rows.all_inner_texts())
    page.locator('[data-see]').first.click()
    page.locator('[data-kline] svg, [data-stock-view] .empty').first.wait_for()
    assert not page.bad, page.bad
    print('OK stocks and trades', flush=True)


def shell(run):
    fake = "window.sent=[];window.Notification=function(t,o){sent.push(t+' '+o.body)};Notification.permission='granted';Notification.requestPermission=async()=>'granted';"
    site, page = run.site(), run.page(scripts=(PASS, fake))
    page.goto(site.url)
    page.locator('.pc-desk .pv-board').wait_for()              # first visit opens the overview
    assert page.locator('#pc-side [aria-current]').inner_text().strip() == '总览'
    page.locator('.pc-pill.ok, .pc-pill.warn').wait_for()
    for i in range(9):
        page.keyboard.press(str(i + 1))
        wait(page, IDLE)
        assert page.locator('#pc-side nav [aria-current]').first.get_attribute('title').endswith('（%d）' % (i + 1))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), i
    page.go_back()
    wait(page, "location.hash==='#stocks'")
    page.keyboard.press('Control+k')
    page.locator('#pc-find input').fill('F5-4')
    assert 'F5-4' in page.locator('#pc-find li b').first.inner_text()
    page.keyboard.press('Enter')
    page.locator('.pc-pane [aria-current]', has_text='F5-4').wait_for()
    page.locator('.pc-pane input').fill('D4')
    page.locator('.pc-pane button:visible').first.click()
    assert page.locator('.pc-pane input').input_value() == 'D4'
    page.locator('[data-follow]').first.click()
    page.keyboard.press('1')
    page.locator('.pc-fav button').wait_for()
    assert '关注的策略' in page.locator('.pc-desk').inner_text()
    light = page.evaluate("getComputedStyle(document.body).backgroundColor")
    page.locator('[data-theme]').select_option('dark')
    dark = page.evaluate("getComputedStyle(document.body).backgroundColor")
    assert light != dark
    page.reload()
    page.locator('.pc-desk .pv-board').wait_for()
    assert page.evaluate("getComputedStyle(document.body).backgroundColor") == dark
    page.locator('[data-theme]').select_option('light')
    assert page.evaluate("getComputedStyle(document.body).backgroundColor") == light
    page.locator('[data-slim]').click()
    assert page.locator('#pc-side').bounding_box()['width'] < 70
    page.locator('[data-slim]').click()
    page.locator('[data-alerts]').check()
    site.status = lambda t: t.update(step='等待核对委托', pending=dict(code='600000'))
    page.locator('#refresh').click()
    page.locator('[data-pc-log] li', has_text='步骤').wait_for()
    assert '600000 待核对' in page.locator('[data-pc-log]').inner_text() and page.evaluate('sent.length') == 1, page.evaluate('sent')
    page.keyboard.press('6')
    page.locator('.pc-pill').click()
    page.locator('main.tab-live [data-pc-log] li').first.wait_for()
    page.keyboard.press('?')
    page.locator('#pc-help button').click()
    go(page, site, '#F5-4')
    row = page.locator('main tr[data-code]').first
    row.click()
    sheet = page.locator('.sheet').bounding_box()
    assert sheet['x'] > 800 and sheet['y'] == 0
    page.keyboard.press('Escape')
    page.locator('.sheet').wait_for(state='detached')
    hit = page.locator('rect[data-reader]').first
    hit.scroll_into_view_if_needed()
    hit.hover()
    page.locator('#nn-tip').wait_for()
    assert not page.bad, page.bad
    print('OK shell', flush=True)


def journal(run):
    site, page = run.site(), run.page()
    page.goto(site.url + '#desk')
    page.locator('#pc-side nav').first.wait_for()
    page.keyboard.press('Control+k')
    page.locator('#pc-find input').fill('D4-R35')
    page.locator('#pc-find li', has_text='研究日志里搜索').click()
    page.wait_for_url('**/journal.html')
    wait(page, "document.querySelector('#count')?.textContent.match(/^\\d+/)?.[0]<200")
    assert page.locator('#query').input_value() == 'D4-R35'
    page.locator('#clear').click()
    page.locator('#pc-toc button').nth(1).wait_for()
    title = page.locator('#report h2').inner_text()
    page.evaluate('document.activeElement.blur()')               # clearing leaves the caret in the search box
    page.keyboard.press('j')
    wait(page, 't=>![undefined,t].includes((document.querySelector("#report h2")||{}).textContent)', title)
    page.keyboard.press('k')
    wait(page, 't=>(document.querySelector("#report h2")||{}).textContent===t', title)
    page.locator('#pc-toc button').nth(3).click()
    wait(page, "document.querySelectorAll('#pc-toc button')[3].getAttribute('aria-current')==='true'")
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.locator('#pc-links a', has_text='对比').click()
    page.locator('[data-plot="nav"] .pc-line').first.wait_for()
    assert not page.bad, page.bad
    print('OK journal', flush=True)


def edges(run):
    site, page = run.site(), run.page(scripts=())
    page.goto(site.url + '#compare')                           # locked: no navigation, no data
    page.locator('#pass').fill('wrong-passphrase')
    page.locator('#unlock button[type=submit]').click()
    page.locator('.err', has_text='口令不对').wait_for()
    assert not page.locator('#pc-side').is_visible()
    page.locator('#pass').fill(TEST_KEY)
    page.locator('#unlock button[type=submit]').click()
    page.locator('[data-plot="nav"] .pc-line').first.wait_for()
    assert not page.bad, page.bad
    page.context.close()
    page = run.page(workers='allow')
    page.goto(site.url + '#desk')
    wait(page, '!!navigator.serviceWorker.controller')
    page.locator('.pc-desk .pv-board').wait_for()
    go(page, site, '#stocks')
    page.locator('[data-kline] svg').wait_for()
    page.wait_for_timeout(400)
    site.mode = {'*': 'down'}
    page.reload()
    page.locator('[data-kline] svg').wait_for()
    go(page, site, '#tab-market')
    page.locator('.banner.warn', has_text='离线缓存').wait_for()
    page.context.close()
    site.mode = {}
    for w, h, theme in ((390, 844, 'light'), (768, 1024, 'dark'), (1024, 768, 'light'), (1280, 720, 'dark'), (1920, 1080, 'light'), (2560, 1440, 'dark')):
        page = run.page(w, h, theme)
        page.goto(site.url + '#desk')
        page.locator('.pc-desk .pv-board').wait_for()
        assert page.locator('nav.tabs').is_visible() == (w < 900) and page.locator('#pc-side').is_visible() == (w >= 900)
        for route in ('#desk', '#live', '#tab-today', '#tab-market', '#tab-holdings', '#strategies', '#returns', '#F7-1', '#P7', '#compare', '#stocks', '#trades'):
            go(page, site, route)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (w, route)
        assert not page.bad, (w, page.bad)
        page.context.close()
    print('OK edges', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path)
    parser.add_argument('--only', default='all')
    args = parser.parse_args()
    parts = dict(parity0=lambda r: parity(r, 0, 3), parity1=lambda r: parity(r, 1, 3), parity2=lambda r: parity(r, 2, 3), compare=compare,
                 stocks=stocks, shell=shell, journal=journal, edges=edges)
    with sync_playwright() as driver:
        chrome = driver.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), headless=True)
        try:
            for key, part in parts.items():
                if args.only in ('all', key):
                    part(Run(chrome, args.folder))
        finally:
            chrome.close()
