"""Exercise P7 receipts and encrypted research without connecting to a trading or production host."""
import argparse
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

from check_p5_web import DAY, ORIGIN, TEST_KEY, WEB, fixture, home


def receipt(legacy=False):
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
    if not legacy:
        d['p7'].update(name='P7-RC2', profile='p7-rc2-five-guarded-v1', bond_data='five-level-v1',
                       research_sha256='00a9f7cda4b62be896bb974e1d15070ab481e18ae9411bf155574e9cbd662b7c',
                       fallback=['F5-4-R25', 'F5-4-R33', 'D4-R54/R55', 'G5-R1'],
                       excluded=['G4-R3-flow', 'G4-R6-flow'])
        d['p6']['p7_depth'] = dict(status='idle', count=0, running=False)
    return state


def check(browser, folder, width, theme):
    ctx = browser.new_context(viewport=dict(width=width, height=360 if width == 812 else 840), reduced_motion='reduce', service_workers='block',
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
        if u.path in ('/p7-study.json', '/journal.json', '/journal-early.json'):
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
        verify('[data-portfolio="P7-RC2"]')
        verify('[data-p7-depth]')
        assert '待采集' in loc('[data-p7-depth]').first.inner_text()
        assert '4 组未启用' in loc('[data-p7-scope]').first.inner_text()
        if width >= 740:
            assert loc('.pv-leg').nth(2).bounding_box()['y'] == loc('.pv-leg').nth(3).bounding_box()['y']
        assert loc('.pv-leg').count() == 4 and loc('.pv-cash').count() == 1
        for leg, part in (('F5-4', 'R29'), ('D4', '22 日'), ('G4', '价格条件'), ('G5', '仅第一名')):
            assert part in loc(f'[data-leg="{leg}"]').first.inner_text()
        assert loc('[data-g5-checks]').count() and not loc('[data-p7-years]').count()
        loc('[data-keep="p7-scope"] summary').first.click()
        verify('[data-keep="p7-scope"] li')
        assert 'R54' in loc('[data-keep="p7-scope"]').first.inner_text()
        assert loc('.p7-scope li').count() == 4
        for token in ('已启用', '未启用', '已排除', 'R33', 'R54', 'R55', 'G5-R1', 'R6 早段'):
            assert token in loc('.p7-scope').first.inner_text()
        state['detail']['g4'].update(status='open', code='118000', qty=10)
        tape = state['detail']['p6']['p7_depth']
        tape.update(day=DAY, code='118000', status='collecting', running=True, count=102, sina=88, qq=14,
                    missing=2, duplicates=21, io_errors=0, morning=15, window_count=53, max_gap=13, last_gap=2)
        page.reload()
        verify('[data-p7-depth]')
        for token in ('采集中', '102 帧', '88 / 14 帧', '53 帧', '13 秒'):
            assert token in loc('[data-p7-depth]').first.inner_text(), token
        if width == 375:
            for mark, word in [('break','午休暂停'),('missing','行情缺失'),('io_errors','记录异常')]:
                tape['status'] = mark
                page.reload()
                verify('[data-p7-depth]')
                assert word in loc('[data-p7-depth]').first.inner_text()
            tape['status'] = 'collecting'
        tape['code'] = '128000'
        page.reload()
        verify('[data-p7-depth]')
        assert '采集待核对' in loc('[data-p7-depth]').first.inner_text()
        assert '102 帧' not in loc('[data-p7-depth]').first.inner_text()
        state = receipt()
        p = state['detail']['p7']
        p.update(profile='p7-five-full-v1',name='P7',execution='full',active=p['active']+p['fallback'],fallback=[])
        info = state['detail']['p6']
        info['p7_history']=dict(status='verified',asof='2026-01-02',forecasts=1600)
        page.reload()
        verify('[data-portfolio="P7"]')
        assert '16 项' in loc('[data-p7-scope]').first.inner_text()
        for leg,part in [('D4','R54'),('F5-4','R33'),('G5','R1')]:
            assert part in loc(f'[data-leg="{leg}"]').first.inner_text()
        loc('[data-keep="p7-scope"] summary').first.click()
        verify('[data-keep="p7-scope"] li')
        assert '第二、第三名' in loc('.p7-scope').first.inner_text()
        assert not loc('[data-p7-range],[data-p7-ambiguous]').count()
        assert not loc('[data-worker]').count()
        assert '进程回报待核对' in loc('[data-p7-workers]').inner_text()
        processes = dict(day=DAY, model='p7-workers-v1', priority='F5-4', execution='single',
                         legs={k:dict(state='ready', age=1, tasks=3, last_ms=0.75, restarts=0,
                                      faults=0, fallbacks=0, error='') for k in ('F5-4','D4','G4','G5')})
        state['detail']['p7_workers'] = processes
        processes['legs']['G5'].update(state='recovering', restarts=2)
        processes['legs']['G4'].update(state='busy')
        processes['legs']['D4'].update(fallbacks=1)
        page.reload()
        verify('[data-worker="F5-4"]')
        assert loc('[data-worker]').count()==4
        assert 'F5-4 优先' in loc('[data-p7-workers]').inner_text()
        for leg, message in [('F5-4','进程就绪'),('G4','正在计算'),('G5','进程恢复中'),('D4','本地复算')]:
            assert message in loc(f'[data-leg="{leg}"] [data-worker]').inner_text()
        if width == 375:
            for key,value in [('day','1999-01-01'),('priority','D4'),('execution','multiple')]:
                state['detail']['p7_workers']=dict(processes,**{key:value})
                page.reload()
                verify('[data-p7-workers]')
                assert not loc('[data-worker]').count()
            state['detail']['p7_workers']=processes
            state['heartbeat_age_seconds']=80
            page.reload()
            verify('[data-p7-workers]')
            assert not loc('[data-worker]').count()
            state['heartbeat_age_seconds']=0
        del state['detail']['p7_workers']
        info['p7_history']['bounded_days']=['2026-11-17','2026-12-10']
        info['p7_batch']=dict(day=p['day'],status='credit_ambiguous')
        page.reload()
        verify('[data-p7-range]')
        assert '2 个交易日' in loc('[data-p7-range]').first.inner_text()
        assert '本批 D4 未开新仓' in loc('[data-p7-ambiguous]').first.inner_text()
        info['p7_batch']['day']='2025-01-01'
        page.reload()
        verify('[data-p7-range]')
        assert not loc('[data-p7-ambiguous]').count()
        def halving(**alert):
            state['detail']['data_node']=dict(at='x', gate_alert=dict(dict(day=p['day'], codes=[], notice=False), **alert))
            page.reload()
            verify('[data-p7-range]')
            box=loc('[data-halving-gap]')
            return box.first.inner_text() if box.count() else ''
        text=halving(codes=['000721','002579'])
        assert '000721、002579' in text and '不会自动减半' in text
        assert '异动公告没有取到' in halving(notice=True)
        assert halving(codes=['000721'], day='2025-01-01') == ''
        assert halving() == ''
        del state['detail']['data_node']
        p['account_verified']=info['account_verified']=False
        page.reload()
        verify('[data-p7-notice]')
        assert '等待当日账户核验' in loc('[data-p7-notice]').first.inner_text()
        assert not loc('[data-p7-scope]').count()
        p['account_verified']=info['account_verified']=True
        info['p7_history']['status']='incomplete'
        info['p7_switch']=dict(day=p['day'],status='settled_missing_basis')
        page.reload()
        verify('[data-p7-notice]')
        assert '暂停依赖' in loc('[data-p7-notice]').first.inner_text()
        assert '卖出回款已核清' in loc('[data-p7-notice]').first.inner_text()
        info['p7_switch']['day']='1999-01-01'
        page.reload()
        verify('[data-portfolio="版本待核对"]')
        assert '卖出回款已核清' not in loc('[data-p7-notice]').first.inner_text()
        state['heartbeat_age_seconds']=600
        page.reload()
        verify('.p2-badge')
        assert not loc('[data-p7-notice]').count()
        state = receipt(legacy=True)
        page.reload()
        verify('[data-portfolio="P7-RC1"]')
        assert not loc('[data-p7-depth]').count()
        state = receipt()
        state['heartbeat_age_seconds'] = 600
        page.reload()
        verify('.p2-badge')
        assert not loc('[data-p7-scope],[data-p7-depth]').count()
        assert '心跳待确认' in loc('.p2-badge').first.inner_text()
        state = receipt()
        for key, value in [('bond_data', 'level1'), ('excluded', []), ('name', 'P7-RC1'),
                           ('account_verified', False), ('day', '1999-01-01'), ('active', []),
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
        release = loc('[data-p7-release]').inner_text()
        assert all(v in release for v in ('到账满九成', '整批结清', '尚未经过真实换仓'))
        assert loc('[data-p7-release] a').get_attribute('href') == 'journal.html#p7_d4fast_1222'
        assert all(v in loc('[data-p7-drawdown]').inner_text() for v in ('45.64%', '50.28%'))
        loc('[data-p7-verification] summary').click()
        verify('[data-p7-verification] ul')
        assert loc('[data-p7-verification] li').count() == 4
        for label in ('R25','R33','R54','R55','G5','仍待验证','新增否决 1 日','2,271 只','18,200 股','整个区间'):
            assert label in loc('[data-p7-verification]').inner_text()
        assert loc('[data-p7-verification] a').first.get_attribute('href') == 'journal.html#p6_p7_full_1221'
        for part in ('1,819,212', '1,633,234', '11.03%', '10.11%'):
            assert part in loc('[data-p7-recent]').inner_text(), part
        for part in ('2,792,088', '2,496,560', '34.70%', '38.96%'):
            assert part in loc('[data-p7-all]').inner_text(), part
        for part in ('963,776 元','192.76%', '11.03%', '824,881 元', '164.98%', '10.11%', '67.60%'):
            assert part in loc('[data-p7-years]').inner_text(), part
        assert '尚无独立回测' in loc('main').inner_text()
        assert not loc('.pv-cash').count()
        loc('[data-keep="p7-data"] summary').focus()
        page.keyboard.press('Enter')
        verify('[data-keep="p7-data"] p')
        loc('[data-keep="p7-archive"] summary').click()
        verify('[data-p7-history]')
        assert '964,885 元' in loc('[data-p7-history]').inner_text()
        assert loc('[data-p7-history] tbody tr').count() == 7
        assert page.evaluate('''Array.from(document.querySelectorAll('.p7-years th,.p7-years td')).every(
            e=>e.scrollWidth<=e.clientWidth+1)''')
        if width == 375:
            page.add_style_tag(content='body {font-size: 125% !important}')
            verify('[data-p7-years]')
        page.reload()
        verify('[data-p7-years]')
        loc('a[href="journal.html#definition_p7_v1"]').first.click()
        verify('#report h2')
        assert 'P7-RC2' in loc('#report').inner_text()
        assert '1,819,212' in loc('#report').inner_text()
        page.goto(ORIGIN+'journal.html#p6_p7_five_1221')
        page.wait_for_function("document.querySelector('#report').innerText.includes('p6_p7_five_1221')")
        verify('#report h2')
        assert 'P7-RC2' in loc('#report').inner_text()
        assert '五档决策对照的分年结果' in loc('#report').inner_text()
        page.goto(ORIGIN+'journal.html#p6_p7_x5_1221')
        page.wait_for_function("document.querySelector('#report').innerText.includes('p6_p7_x5_1221')")
        verify('#report h2')
        page.goto(ORIGIN+'journal.html#p6_p7_full_1221')
        page.wait_for_function("document.querySelector('#report').innerText.includes('p6_p7_full_1221')")
        assert '2021-12-10' in loc('#report').inner_text()
        assert '下一步计划' in loc('#report').inner_text()
        page.goto(ORIGIN+'journal.html#p6_p7_exec_1221')
        verify('#report h2')
        page.wait_for_function("document.querySelector('#report h2').innerText.includes('执行测试与上线核查')")
        assert loc('#list a[aria-current="page"]').first.get_attribute('href') == '#p6_p7_exec_1221'
        assert '下一步计划' in loc('#report').inner_text()
        assert '净回款' in loc('#report').inner_text()
        page.goto(ORIGIN+'#P7')
        verify('[data-p7-verification] summary')
        if not loc('[data-p7-verification] ul').first.is_visible():
            loc('[data-p7-verification] summary').first.click()
        loc('[data-p7-verification] a[href="journal.html#p6_p7_ready_1222"]').first.click()
        page.wait_for_function("document.querySelector('#report h2')?.innerText.includes('回款区间与盘中验收')")
        assert '下一步计划' in loc('#report').inner_text()
        assert '22.42%' in loc('#report').inner_text() and '26.25%' in loc('#report').inner_text()
        page.goto(ORIGIN+'journal.html#p7_d4fast_1222')
        page.wait_for_function("document.querySelector('#report h2')?.innerText.includes('D4 清得更快')")
        assert '到账多少再放行' in loc('#report').inner_text()
        assert not errors, errors
        print('P7 OK', width, theme, flush=True)
    finally:
        ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path, help='Directory with p7-study.test.json and the journal test files')
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), headless=True)
        try:
            folder = parser.parse_args().folder
            for size, color in [(320, 'dark'), (375, 'light'), (390, 'light'), (768, 'dark'), (812, 'light'), (1280, 'light')]:
                check(browser, folder, size, color)
        finally:
            browser.close()
