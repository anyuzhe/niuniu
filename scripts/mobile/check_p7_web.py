"""Exercise P7 receipts and encrypted research without connecting to a trading or production host."""
import argparse
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

from check_p5_web import DAY, ORIGIN, TEST_KEY, WEB, fixture, home


def receipt():
    state = fixture()
    d = state['detail']
    d['p4']['active'] = ['R15', 'R17']
    d['p6'] = d['g5'] = dict(
        profile='p6-b-r17-d4r4-g5bdf-v1', validation='preorder-v1', feed_clock='exchange-s',
        main_exit='R17', d4_exit='D4-R4', day=DAY, status='missed_or_incomplete',
        account_verified=True, held=False, pending=False, quantity=0, debit='0',
        feed='unverified', rank='unverified', history='unverified')
    state['web_p2']['g5_ledger'] = dict(day=DAY, state='matched', quantity=0, pending=False)
    d['p7'] = dict(profile='p7-rc1-guarded-v1', name='P7-RC1', execution='guarded',
                   research_sha256='ce7b6f27d5f95345208911e7b955ad78e547de129369410985f5b4efc82234e9',
                   active=['F5-4-R29', 'wide75', 'F5-4-R27', 'F5-4-R37', 'D4-R41', 'D4-R42',
                           'G4-R1', 'G4-R2', 'G4-R3-price', 'G4-R4', 'G4-R5', 'G4-R6-late'],
                   fallback=['F5-4-R25', 'F5-4-R33', 'D4-R54/R55', 'G4-R3-flow', 'G4-R6-flow', 'G5-R1'],
                   account_verified=True, day=DAY)
    return state


def check(browser, folder, width, theme):
    ctx = browser.new_context(viewport=dict(width=width, height=840), service_workers='block',
                              timezone_id='America/New_York', color_scheme=theme)
    page = ctx.new_page()
    page.set_default_timeout(7000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)[:140]))
    state, snap = receipt(), home()
    failed = False

    def route(r):
        u = urlsplit(r.request.url)
        if u.hostname != 'example.invalid' or r.request.method != 'GET':
            errors.append('external request')
            return r.abort()
        if u.path == '/api/trade/status' and not u.query:
            assert 'authorization' in r.request.headers
            return r.fulfill(json=state)
        assert 'authorization' not in r.request.headers
        if u.path == '/home.json':
            return r.fulfill(json=snap)
        if u.path in ('/p7-study.json', '/journal.json'):
            if failed:
                return r.fulfill(json=snap)
            return r.fulfill(path=folder / (Path(u.path).stem + '.test.json'))
        if u.path in ('/', '/index.html', '/style.css', '/app.js', '/manifest.webmanifest',
                      '/icon-180.png', '/icon-192.png', '/icon-512.png', '/journal.html',
                      '/journal.css', '/journal.js'):
            return r.fulfill(path=WEB / (u.path[1:] or 'index.html'))
        errors.append('unexpected ' + u.path)
        return r.abort()

    page.route('**/*', route)
    page.add_init_script(f"localStorage.setItem('niuniu_mobile_pass','{TEST_KEY}')")
    loc = page.locator

    def verify(selector):
        loc(selector).first.wait_for()
        assert not errors, errors
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width, selector)

    try:
        page.goto(ORIGIN+'#live')
        verify('[data-portfolio="P7-RC1"]')
        assert loc('.pv-leg').count() == 4 and loc('.pv-cash').count() == 1
        for leg, part in (('F5-4', 'R29'), ('D4', '22 日'), ('G4', '价格条件'), ('G5', '仅第一名')):
            assert part in loc(f'[data-leg="{leg}"]').first.inner_text()
        assert loc('[data-g5-checks]').count() and not loc('[data-p7-years]').count()
        loc('[data-keep="p7-scope"] summary').first.click()
        verify('[data-keep="p7-scope"] li')
        assert 'R54' in loc('[data-keep="p7-scope"]').first.inner_text()
        for key, value in [('account_verified', False), ('day', '1999-01-01'), ('active', []),
                           ('profile', 'unknown'), ('research_sha256', 'unknown'), ('fallback', [])]:
            state['detail']['p7'][key] = value
            page.reload()
            verify('[data-portfolio="版本待核对"]')
            assert not loc('[data-p7-scope], [data-portfolio="P6 B"]').count()
            assert '组合版本待核对' in loc('.p2-badge').first.inner_text()
            state = receipt()
        page.reload()
        verify('[data-p7-scope]')
        failed = True
        loc('.pv-board a[href="#P7"]').first.click()
        verify('[data-retry-p7]')
        failed = False
        loc('[data-retry-p7]').click()
        verify('[data-p7-years]')
        assert loc('[data-p7-years] tbody tr').count() == 7
        assert '不能代表受限版' in loc('main').inner_text()
        for part in ('182.14', '163.66', '11.10%', '10.16%'):
            assert part in loc('[data-p7-recent]').inner_text(), part
        assert not loc('.pv-cash').count()
        page.reload()
        verify('[data-p7-years]')
        loc('a[href="journal.html#definition_p7_v1"]').first.click()
        verify('#report h2')
        assert 'P7-RC1' in loc('#report').inner_text()
        page.goto(ORIGIN+'journal.html#p6_p7_x5_1221')
        page.wait_for_function("document.querySelector('#report').innerText.includes('p6_p7_x5_1221')")
        verify('#report h2')
        print('P7 OK', width, theme, flush=True)
    finally:
        ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path, help='Directory with p7-study.test.json and journal.test.json')
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), headless=True)
        try:
            folder = parser.parse_args().folder
            for size, color in [(320, 'dark'), (390, 'light'), (768, 'dark'), (1280, 'light')]:
                check(browser, folder, size, color)
        finally:
            browser.close()
