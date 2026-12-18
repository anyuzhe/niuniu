"""在本机模拟页面与只读回执，不访问账户、券商、线上页面或真实用户数据。"""
import json
import os
import sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

web = Path(sys.argv[1]) / 'web' if len(sys.argv)>1 else Path(__file__).resolve().parents[2]/'web/mobile_bench'
code = (web/'app.js').read_text()
assert code.rstrip().endswith('  load();\n})();')
assert 'onclick=' not in code and ' style=' not in code
test_code = code.rstrip()[:-len('  load();\n})();')] + """
  state.phase='ready';
  state.loadedAt=Date.now();
  state.tab='today';
  state.snap={data_date:'2026-12-11',plan_day:'2026-12-14',generated_at:new Date().toISOString(),
    live_status_access:'mock',history_iv:'mock',f_catalog:{strategies:{P1:{family:'实盘组合',shortName:'历史组合'},G1:{family:'可转债日内',shortName:'原版'}},conditions:[]}};
  NOW_FAKE=Date.parse('2026-12-14T11:29:30Z');
  window.mockUpdate=function(t){ liveTrade={loaded:true,data:t,receivedAt:new Date().toISOString()};updateLiveRegion(); };
  window.mockReload=function(){return fetchLiveTrade().then(updateLiveRegion);};
  window.mockClear=function(){clearStatus();};
  render();
})();"""
day='2026-12-14'
past='2026-12-11'
bond=dict(strategy='g4',day=day,status='pending',code='110001',side='sell',qty=10,price=102,
          order_qty=20,order_id='1234',cancel_requested=True,entry_filter='pass',ret2=.002,
          market=dict(day=day,valid=289,total=300,fallback=45,as_of=day+'T11:29:08+08:00'),
          basis_waiting=True,note='<script>throw new Error("demo")</script>')
order=dict(code='110001',side='sell',date=day,htbh='1234',id='1234',quantity=20,filled=10,status='partial',price=102)
fill=dict(code='110001',side='sell',date=day,htbh='1234',quantity=10,price=102,time='11:29:09')
gate=dict(day=day,code='000001',streak_y=4,market_max=4,matches=[past],blocked=True,
          history=[dict(day=past,code='000001')])
state=dict(running=True,mode='live',last_run=day+'T11:29:21+08:00',heartbeat_age_seconds=3,
           f5=dict(day=day),step='核对委托',detail=dict(portfolio='p2',strategy='f7-7',bond_strategy='g4',
           bond_flatten='14:45',g1=bond,g4=bond,orders=[order],f5_4=dict(repeat_top=gate),
           fills=[fill,dict(fill,side='buy',quantity=999),dict(fill,date=past,quantity=777)],
           plan=dict(rows=[dict(at='09:25',label='竞价',state='done'),dict(at='14:52',label='到期',state='todo')]),
           funds=dict(snapshot_age=50)),web_p2=dict(day=day,trading=True,
           preparation=dict(state='published',total=300,paired=285,source='RPT_BOND_CB_LIST',previous=past)),
           denominator_receipts=[dict(day=day,verified=51,expected=53,missing=['000001','000002'])])
base=dict(base=10,current=12,base_dd=1,current_dd=2,gain=6000,wins=4)
rows=[dict(base,period=str(x)) for x in range(2020,2027)]+[dict(base,period='2024+')]
study=dict(P2=rows,G4=rows,version=1,rules=dict(P2=['模拟 P2 规则'],G4=['模拟 G4 规则']))
def run(browser,width,height,theme,large=False):
    errors=[]
    calls=[]
    failed=set()
    ctx=browser.new_context(viewport=dict(width=width,height=height),timezone_id='America/New_York',
                            service_workers='block',color_scheme=theme,reduced_motion='reduce')
    p=ctx.new_page()
    p.set_default_timeout(3500)
    p.on('pageerror',lambda e: errors.append(str(e)[:180]))
    def route(r):
        u=urlsplit(r.request.url)
        if u.hostname!='example.invalid' or r.request.method!='GET':
            errors.append('unexpected network request')
            return r.abort()
        if u.path=='/api/trade/status':
            call='study' if u.query=='view=p2_study' else 'status'
            calls.append(call)
            if 'authorization' not in r.request.headers:
                errors.append('missing mock auth')
            if call in failed:return r.fulfill(status=503,body='off')
            return r.fulfill(json=study if call=='study' else state)
        if u.path=='/app.js':return r.fulfill(body=test_code,content_type='application/javascript')
        if u.path=='/style.css':
            return r.fulfill(body=(web/'style.css').read_text()+('body,main p,main b,main span {font-size:19px !important}' if large else ''),content_type='text/css')
        if u.path in ['/','/index.html','/manifest.webmanifest','/icon-180.png','/icon-192.png','/icon-512.png']:
            return r.fulfill(path=web/(u.path.lstrip('/') or 'index.html'))
        errors.append('unexpected path '+u.path)
        return r.abort()
    p.route('**/*',route)
    def check(selector):
        assert not errors,errors
        try:p.locator(selector).first.wait_for(state='visible')
        except Exception:
            print('failed',selector,'errors',errors,'calls',calls,'mock text',p.locator('body').inner_text()[:210])
            raise
    def fits():
        assert p.evaluate('document.documentElement.scrollWidth<=window.innerWidth'),(width,p.evaluate('document.documentElement.scrollWidth'))
    def update(data):
        p.evaluate('(t)=>mockUpdate(t)', data)
    try:
        p.goto('https://example.invalid/')
        check('[data-p2-board]')
        check('[data-g4]')
        fits()
        body=p.locator('main').inner_text()
        for label in ['撤单待确认','51/53','95.0%','289/300','命中，跳过且不递补','保留定时平仓','11:26:57','11:28:57','14:45','14:55','11:29:21']:
            assert label in body,label
        assert 'G1 闲置' not in body and '14:30' not in body and '买入清单已是旧的' not in body
        assert p.locator('[data-g4] script').count()==0
        panel=p.locator('[data-repeat-top]').first
        assert '旧版规则' in panel.inner_text()
        now_gate=dict(gate,rule_version='nonlimit-repeat-v2',open_lim=False,streak_y=2,market_max=6,
                      history=[dict(day='2026-12-09',code='000001',open_lim=True),
                               dict(day='2026-12-10',code='000001'),dict(day=past,code='000001',open_lim=False)])
        def show_gate(r):
            update(dict(state,detail=dict(state['detail'],f5_4=dict(repeat_top=r))))
        show_gate(now_gate)
        assert '非一字重复居首，跳过' in p.locator('main').inner_text()
        assert '开盘未涨停' in panel.inner_text() and '最高板' not in panel.inner_text()
        assert panel.locator('li.match').count()==1
        assert panel.locator('li small').all_inner_texts()==['涨停开','未知','非一字']
        fits()
        show_gate(dict(now_gate,open_lim=True,blocked=False))
        assert '同分第二名' in panel.inner_text() and '未命中' in panel.inner_text()
        assert '非一字重复居首，跳过' not in p.locator('main').inner_text()
        fits()
        update(state)
        contract=p.locator('details[data-keep^="contract"]')
        contract.locator('summary').focus()
        p.keyboard.press('Enter')
        assert contract.locator('li').count()==1
        p.evaluate('window.scrollTo(0,160)')
        update(dict(state,detail=dict(state['detail'],orders=[dict(order,filled=15)])))
        assert contract.get_attribute('open') is not None
        assert '已成 15' in contract.inner_text() and '剩余 5' in contract.inner_text()
        assert p.evaluate("document.activeElement.id.startsWith('contract-')") and p.evaluate('scrollY')==160
        update(dict(state,heartbeat_age_seconds=301))
        assert '心跳待确认' in p.locator('.p2-badge').inner_text()
        update(dict(state,detail=dict(state['detail'],orders=[])))
        assert '快照没有未完成' not in p.locator('main').inner_text()
        update(dict(state,detail=dict(state['detail'],g4=dict(bond,day=past,status='done',qty=0))))
        assert '已结束' not in p.locator('[data-g4]').inner_text()
        update(dict(state,step='等待开盘竞价',f5=dict(day=day,no_trade_reason='平稳段',prep=dict(day=day,n_cands=53,calm=True,ok=False)),
                    detail=dict(state['detail'],orders=[],g4=dict(day=past,status='skipped'),f5_4={}),
                    web_p2=dict(day=day,trading=True,gate=dict(count=57,phase='退潮'),preparation=dict(state='previous',day=past)),
                    denominator_receipts=[dict(day=day,verified=53,expected=53,missing=[])]))
        main=p.locator('main').inner_text()
        for text in ['平稳段，跳过','候选 53 只','分母验收 53/53','资料覆盖 57 只','上次账本 2026-12-11']:
            assert text in main,text
        assert '已跳过' not in p.locator('[data-g4]').inner_text()
        fits()
        update(dict(state,detail=dict(state['detail'],portfolio='p1',g1=dict(bond,strategy='g1'))))
        assert 'G1 闲置资金选券' in p.locator('main').inner_text()
        assert not p.locator('[data-g4]').count()
        update(state)
        failed.add('status')
        p.evaluate('mockReload()')
        check('#live-refresh')
        assert not p.locator('[data-p2-board]').count()
        failed.clear()
        p.locator('#live-refresh').click()
        check('[data-p2-board]')
        p.locator('[data-p2-board] a[href="#live"]').click()
        check('.tab-live [data-g4]')
        fits()
        assert p.locator('.tab-live [data-p2-board]').count()==1
        failed.add('study')
        p.locator('[data-p2-board] a[href="#P2"]').click()
        check('[data-retry-study]')
        failed.clear()
        p.locator('[data-retry-study]').click()
        check('.p2-highlight')
        assert '模拟 P2 规则' in p.locator('main').inner_text()
        p.locator('[data-p2-study] summary').click()
        assert p.locator('[data-p2-study] details tbody tr').count()==7
        fits()
        p.locator('main a[href="#G4"]').first.click()
        check('main .p2-rules:has-text("模拟 G4 规则")')
        check('.p2-highlight')
        assert '模拟 G4 规则' in p.locator('main').inner_text()
        assert calls.count('study')==2
        fits()
        p.locator('[data-tab="strategies"]').click()
        check('#strategy-query')
        p.locator('#strategy-query').fill('G4')
        check('main [data-open="G4"]')
        assert not errors,errors
        print('PASS',width,height,theme,'large',large,'GET',len(calls))
    finally:
        if errors:print('browser errors',errors)
        ctx.close()

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path=os.environ.get('CHROME_BIN'),headless=True,args=['--no-sandbox'])
    try:
        for size in [(375,812,'light'),(320,640,'dark',True),(844,390,'light'),(1024,768,'dark'),(1440,900,'light')]:
            run(browser,*size)
    finally:
        browser.close()
