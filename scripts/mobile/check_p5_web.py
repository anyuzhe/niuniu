"""Headless checks using synthetic balances and build_p5.py --test. Block all external traffic."""
import argparse
from base64 import b64encode
from datetime import datetime, timezone, timedelta
from hashlib import pbkdf2_hmac
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from playwright.sync_api import sync_playwright

WEB = Path(__file__).resolve().parents[2] / 'web/mobile_bench'
TEST_KEY = 'isolated-fixture'
ORIGIN = 'https://example.invalid/'
NOW = datetime.now(timezone(timedelta(hours=8)))
DAY = NOW.date().isoformat()


def home():
    data = dict(format='niuniu-mobile-snapshot-v1', data_date=DAY,
                plan_day=(NOW.date()+timedelta(days=1)).isoformat(), generated_at=NOW.isoformat(),
                live_status_access='mock', history_iv='mock', f_catalog=dict(strategies={}, conditions=[]))
    fmt = 'niuniu-mobile-envelope-v1'
    salt, iv = os.urandom(16), os.urandom(12)
    key = pbkdf2_hmac('sha256', TEST_KEY.encode(), salt, 5000, 32)
    cipher = AESGCM(key).encrypt(iv, json.dumps(data).encode(), fmt.encode())
    return dict(format=fmt, salt=b64encode(salt).decode(), iv=b64encode(iv).decode(),
                ct=b64encode(cipher).decode(), iterations=5000)


def fixture():
    bond = dict(strategy='g4', day=DAY, status='waiting', qty=0)
    return dict(running=True, mode='live', step='等待盘中信号', last_run=NOW.isoformat(),
                heartbeat_age_seconds=2, position=None, pending=None,
                f5=dict(day=DAY, no_trade_reason='大盘处于平稳段，今天不买入', prep=dict(calm=True, n_cands=49, day=DAY)),
                web_p2=dict(day=DAY, trading=True, preparation=dict(state='published', paired=386, total=390)),
                denominator_receipts=[dict(day=DAY, expected=49, verified=49)],
                detail=dict(portfolio='p4', strategy='f7-7', pick_rule='f5-4', bond_strategy='g4', bond_flatten='14:45',
                            p4=dict(profile='r15-book-v1'), g4=bond, g1=bond, positions=[],
                            d4=dict(note='P5 原 D4 闸门关闭', gate_open=None, positions=[]),
                            funds=dict(available_cash=267890.1, market_value=0, repo_locked=40000,
                                       total_assets=307890.1, snapshot_age=4),
                            equity=dict(last=307890.1, day=DAY, pnl=124.10, pct=0.04),
                            plan=dict(rows=[dict(at='09:30', label='D4 买入篮子', state='done', note='篮子缺失')])))


def run(browser, args, width, height, theme):
    state = fixture()
    ctx = browser.new_context(viewport=dict(width=width, height=height), service_workers='block',
                              timezone_id='America/New_York', color_scheme=theme)
    page = ctx.new_page()
    page.set_default_timeout(4500)
    errors, failed = [], set()
    page.on('pageerror', lambda e: errors.append(str(e)[:160]))
    snap = home()

    def route(r):
        u = urlsplit(r.request.url)
        if u.hostname != 'example.invalid' or r.request.method != 'GET':
            errors.append('unexpected request')
            return r.abort()
        if u.path in failed:
            return r.fulfill(status=503, body='unavailable')
        if u.path == '/api/trade/status' and not u.query:
            assert 'authorization' in r.request.headers
            return r.fulfill(json=state)
        if u.path == '/home.json':
            return r.fulfill(json=snap)
        if u.path == '/p6-study.json' and args.p6:
            assert 'authorization' not in r.request.headers
            return r.fulfill(path=args.p6)
        if u.path == '/p5-study.json':
            assert 'authorization' not in r.request.headers
            return r.fulfill(path=args.study)
        if u.path in ['/', '/app.js', '/style.css', '/index.html', '/manifest.webmanifest',
                      '/icon-180.png', '/icon-192.png', '/icon-512.png']:
            return r.fulfill(path=WEB / (u.path[1:] or 'index.html'))
        errors.append('unexpected path ' + u.path)
        return r.abort()

    page.route('**/*', route)
    page.add_init_script("localStorage.setItem('niuniu_mobile_pass','isolated-fixture')")
    loc = page.locator

    def verify(selector):
        loc(selector).first.wait_for()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width, selector)
        assert not errors, errors

    def text(selector):
        return loc(selector).first.inner_text()

    def view(name):
        if args.screens:
            page.screenshot(path=args.screens / (name + str(width) + '.png'))

    try:
        page.goto(ORIGIN+'#live')
        verify('[data-portfolio="P5"]')
        assert loc('.pv-leg').count() == 3 and loc('.pv-cash').count() == 1
        for part in ['307,890.10', '+124.10', '+0.04%', '267,890.10', '40,000.00', '49/49', '平稳段', '不新增']:
            assert part in text('.pv-board'), part
        assert '篮子缺失' not in text('main') and '已跳过' in text('.p2-agenda')
        assert not loc('[data-unassigned]').count()
        if args.p6:
            assert '未接管账户' in text('[data-p6-standby]')
            assert not loc('[data-portfolio="P6"]').count()
        view('live')
        loc('.pv-board a[href="#P5"]').click()
        verify('[data-p5-result]')
        assert loc('.pv-years tbody tr').count() == 7
        for part in ['1692.91%', '2338.57%', '34.73%', '21.11%', '+36.01%', '-13.62', '731.57', '2026-11-06']:
            assert part in text('main'), part
        view('study')
        loc('.pv-rules summary').click()
        assert '三分之一' in text('.pv-rules') and loc('.pv-rules li').count() == 6
        loc('#p5-span').select_option('continuous')
        assert '+25.38%' in text('main') and '+0.05' in text('.pv-change')
        assert loc('.pv-rules').get_attribute('open') is not None
        loc('#p5-span').select_option('since24')
        loc('#p5-fee').select_option('30')
        assert '+36.47%' in text('main')
        for n in range(20, 51, 5):
            loc('#p5-money').select_option(str(n))
            assert '重新投入 '+str(n)+' 万元' in text('main')
        verify('.pv-years')
        loc('.pv-study a[href="#live"]').first.click()
        verify('[data-portfolio="P5"]')
        d = state['detail']
        state['position'] = dict(code='sz.000001', quantity=100)
        d['d4'].update(positions=[dict(code='600000', quantity=200, cost=10)], note='P5 今日新增上限33.33%')
        d['g4'].update(status='open', code='110001', qty=10)
        d['positions'] = [dict(code='000001', quantity=100, market_value=1290),
                          dict(code='600000', quantity=200, market_value=2180),
                          dict(code='110001', quantity=10, market_value=1032.6)]
        d['funds']['market_value'] = 4502.6
        d['funds']['available_cash'] -= 4502.6
        page.reload()
        verify('[data-leg="G4"]')
        assert loc('[data-unassigned]').count() == 0
        for name, value in [('F5-4', '1,290.00'), ('D4', '2,180.00'), ('G4', '1,032.60')]:
            assert value in text('[data-leg="'+name+'"]'), name
        assert '33.33%' in text('[data-leg="D4"]')
        assert '篮子缺失' in text('.p2-agenda')
        d['positions'][1]['quantity'] = 201
        d['funds']['snapshot_age'] = 60
        d['g4'].update(status='pending', cancel_requested=True)
        page.reload()
        verify('[data-unassigned]')
        assert '2,180.00' in text('[data-unassigned]') and '待核对' in text('[data-leg="D4"]')
        assert '撤单待确认' in text('.pv-board') and '快照待更新' in text('.pv-board')
        state['position']['code'] = '600000'
        d['positions'][1]['quantity'] = 200
        d['d4']['note'] = 'P5 暂停新增：<img src=x>'
        page.reload()
        verify('[data-unassigned]')
        assert '待核对' in text('[data-leg="F5-4"]') and not loc('.pv-board img').count()
        assert '篮子缺失' not in text('.p2-agenda') and '待核对' in text('.p2-agenda')
        d['d4']['note'] = '原 D4 闸门关闭'
        del d['positions']
        del d['funds']['available_cash']
        page.reload()
        verify('[data-portfolio="P4"]')
        assert '—' in text('.pv-cash') and '待核对' in text('[data-leg="G4"]')
        assert not loc('[data-portfolio="P5"]').count()
        failed.add('/api/trade/status')
        page.reload()
        verify('#live-refresh')
        assert not loc('.pv-cash').count()
        failed.clear()
        loc('#live-refresh').click()
        verify('[data-portfolio="P4"]')
        failed.add('/p5-study.json')
        page.goto(ORIGIN+'#P5')
        verify('[data-retry-p5]')
        failed.clear()
        loc('[data-retry-p5]').click()
        verify('[data-p5-result]')
        page.goto(ORIGIN+'#strategies')
        verify('#strategy-query')
        loc('#strategy-query').fill('P5')
        verify('main [data-open="P5"]')
        loc('main [data-open="P5"]').first.click()
        verify('[data-p5-result]')
        page.goto(ORIGIN+'#returns')
        verify('main a[href="#P5"]')
        if args.p6:
            failed.add('/p6-study.json')
            loc('main a[href="#P6"]').first.click()
            verify('[data-retry-p6]')
            failed.clear()
            loc('[data-retry-p6]').click()
            verify('[data-p6-result]')
            assert all(k in text('main') for k in ('722.97', '819.26', '20.20%', '-1.90', '+13.32%', '96.29', '10.11'))
            assert '1 / 3' in text('[data-p6-impact]') and '14 / 37' in text('[data-p6-impact]')
            assert loc('.pv-years tbody tr').count() == 7
            loc('.pv-rules summary').click()
            assert loc('.pv-rules li').count() == 6 and '09:30:03' in text('.pv-rules')
            loc('#p6-mode').select_option('tight')
            assert '712.72' in text('[data-p6-result]') and '54.38' in text('main')
            loc('#p6-money').select_option('35')
            assert loc('#p6-mode').input_value()=='normal'
            for v in ['RD','R','D','G','RG','DG','RDG']:
                loc('#p6-variant').select_option(v)
                verify('[data-p6-impact]')
            for n in range(20,51,5):
                loc('#p6-money').select_option(str(n))
                assert '重新投入 '+str(n)+' 万元' in text('main')
            loc('#p6-money').select_option('30')
            loc('#p6-span').select_option('continuous')
            assert '4,493.35' in text('[data-p6-result]')
            page.goto(ORIGIN+'#strategies')
            verify('#strategy-query')
            loc('#strategy-query').fill('P6')
            loc('main [data-open="P6"]').first.click()
            verify('[data-p6-result]')
            page.goto(ORIGIN+'#live')
            verify('[data-portfolio="P4"]')
            assert not loc('[data-portfolio="P6"]').count()
            state.clear()
            state.update(fixture())
            d = state['detail']
            d['p4']['active'] = ['R15', 'R17']
            b = d['p6'] = d['g5'] = dict(
                profile='p6-b-r17-d4r4-g5bdf-v1', validation='preorder-v1', feed_clock='exchange-s',
                main_exit='R17', d4_exit='D4-R4', day=DAY, status='missed_or_incomplete',
                account_verified=True, held=False, pending=False, quantity=0, debit='0',
                feed='unverified', rank='unverified', history='unverified')
            x = state['web_p2']['g5_ledger'] = dict(day=DAY, state='matched', quantity=0, pending=False)

            def check5():
                page.reload()
                verify('[data-portfolio="P6 B"]')
                verify('[data-g5-checks]')
                assert loc('.pv-leg').count() == 4 and loc('.pv-cash').count() == 1
                assert not loc('[data-p6-standby]').count()
                assert 'R17' in text('[data-leg="F5-4"]') and 'R4' in text('[data-leg="D4"]')
                assert '篮子缺失' not in text('.p2-agenda') and 'G5 预算' in text('.p2-agenda')
                assert loc('.pv-board a[href="#P6"]').count() == 1
                return text('[data-leg="G5"]'), text('[data-g5-checks]')

            card, proof = check5()
            assert '已跳过' in card and '空仓' in card and '今天不补买' in proof
            assert '未核验' in proof and '无在途委托' in proof
            assert '实盘运行中' in text('.p2-title')
            view('p6live')
            assert '暂无当日核验记录' in proof
            report = state['web_p2']['g5_market'] = dict(day=DAY,stage='precheck',expected=2301,
                observed_ms=33510000,excluded=[['603159','halt'],['301073','halt']],errors=[],
                retry=['601318'],backup=['000001'])
            assert '预检只作预警' in check5()[1]
            report.update(stage='review',observed_ms=34204000, errors=[['001234','calendar']])
            proof = check5()[1]
            assert '2300 / 2301 只' in proof and '核验未通过' in proof and '09:30:04' in proof
            loc('[data-g5-coverage] summary').click()
            content = text('[data-g5-coverage]')
            for expected in ['深 301073','沪 603159','交易所确认全天停牌','停复牌记录未核实','主源重试恢复','备用源核对']:
                assert expected in content
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            report.update(stage='bars',errors=[],observed_ms=34534000)
            assert '本阶段已核验' in check5()[1]
            report.update(errors=[['<svg/onload=alert()>','quote']])
            assert '核验记录异常' in check5()[1]
            report.update(stage='diagnostic',errors=[])
            assert '未用于当时交易' in check5()[1]
            report.update(stage='bars',errors=[['002002','bar']])
            assert '可能影响首名' in check5()[1]
            report.update(day='2001-01-01',errors=[])
            assert '暂无当日核验记录' in check5()[1]
            del state['web_p2']['g5_market']

            b.update(status='reserved', feed='verified', history='verified', rank='confirmed', first='600001')
            x.update(code='600001', bought=DAY, ceiling='50000', debit='0')
            card, proof = check5()
            assert '已核定预算' in card and '空仓' in card and '50,000.00' in proof and '未确认' in proof
            b.update(held=True, quantity=300, debit='3005', status='holding', preorder='verified')
            x.update(quantity=300, debit='3005', terminal='cancelled', last_fill=300)
            d['positions']=[dict(code='600001', quantity=300, market_value=3150)]
            d['funds']['market_value']=3150
            card, proof = check5()
            assert '300 股' in card and '3,150.00' in card and '3,005.00' in proof
            assert '已通过上次复核' in proof and '已撤单' in proof and not loc('[data-unassigned]').count()
            b.update(status='cancel_wait', pending=True)
            x.update(bought='2026-12-11', side='sell', pending=True, acknowledged=True, cancel=True, requested=200)
            card, proof = check5()
            assert '撤单待确认' in card and '卖出 200 股' in proof and '核定预算上限' not in proof
            assert '在途' in text('[data-g5-pending]') or '保留' in text('[data-g5-pending]')
            assert '委托待核对' in text('.p2-title') and 'G5 隔夜退出' in text('.p2-agenda')
            x.update(acknowledged=False, cancel=False)
            assert '回执待确认' in check5()[0]
            state['position']=dict(code='600001', quantity=300)
            assert '待核对' in check5()[0] and loc('[data-unassigned]').count()==1
            state['position']=None
            d['positions'][0]['quantity']=200
            assert '待核对' in check5()[0] and '3,150.00' in text('[data-unassigned]')
            assert 'G5 待核对' in text('.p2-title')
            state['heartbeat_age_seconds']=310
            card, proof = check5()
            assert '上次回报' in card and '已通过上次复核' not in proof and '心跳待确认' in text('.p2-title')
            state['heartbeat_age_seconds']=2
            x.update(state='review', code='<img src=x>')
            card, proof = check5()
            assert '账本待核对' in card and 'G5 待核对' in text('.p2-title')
            assert not loc('[data-g5-checks] img').count()
            b['day']='2026-12-11'
            assert '上次回报' in check5()[0]
            b.update(day=DAY, account_verified=False)
            assert '账本待核对' in check5()[0]
            b['profile']='unknown'
            page.reload()
            verify('[data-portfolio="P5"]')
            assert not loc('[data-leg="G5"]').count() and '组合版本待核对' in text('.p2-title')
        print('PASS', width, height, theme)
    except Exception:
        print('Fixture failure', width, page.url, errors, text('body')[:450])
        raise
    finally:
        ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('study', type=Path)
    parser.add_argument('--screens', type=Path)
    parser.add_argument('--p6', type=Path)
    args = parser.parse_args()
    assert not args.p6 or args.p6.name == 'p6-study.test.json'
    assert args.study.name == 'p5-study.test.json'
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), headless=True)
        try:
            for size in [(390, 844, 'light'), (320, 640, 'dark'), (768, 960, 'dark'), (1440, 900, 'light')]:
                run(browser, args, *size)
        finally:
            browser.close()
