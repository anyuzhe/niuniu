"""Attach reviewed historical results without changing today's signals or forward portfolios."""
from hashlib import sha256
from pathlib import Path
from math import isclose, isfinite
from datetime import date
import json

RECORD = Path('/Volumes/Lexar/niuniu-research-ext/e6_fwd_2026Q4/verified_web_records/historical_accounts_v62.json')
DIGEST = 'd9ce442a13e5fbfc71b20098645efa61eab945fb1e57555f2d83d281a77a34f3'
REQUIRED = {'F1','F2','F3','F4','F5','F5-1','F5-2','F5-4','F6','F7','F7-1','F8','F8-1'}

def check_daily(fid, b):
    dates, nav = b['dates'], b['equity']
    if not dates or len(dates) != len(nav) or dates != sorted(set(dates)) or (dates[0], dates[-1]) != (b['first'], b['last']):
        raise ValueError(f'{fid}: invalid NAV dates')
    span = (date.fromisoformat(dates[-1])-date.fromisoformat(dates[0])).days
    base = peak = 1.
    mdd = 0.
    annual = {}
    for i, (day, value) in enumerate(zip(dates,nav)):
        if not isfinite(value) or value <= 0:
            raise ValueError(f'{fid}: invalid NAV')
        peak = max(peak,value)
        mdd = min(mdd,value/peak-1)
        if i+1 == len(nav) or day[:4] != dates[i+1][:4]:
            annual[int(day[:4])] = value/base-1
            base = value
    total = b['total']
    metrics = [(total['cagr'], nav[-1]**(365.25/span)-1), (total['mdd'],mdd)]
    if len(annual)!=len(b['years']) or list(annual)!=[r['year'] for r in b['years']]:
        raise ValueError(f'{fid}: invalid annual dates')
    metrics.extend((r['f'],annual[r['year']]) for r in b['years'])
    if not all(isclose(x,y,rel_tol=1e-8,abs_tol=1e-9) for x,y in metrics):
        raise ValueError(f'{fid}: summary differs from daily NAV')

def shared_cash_comparison():
    path = RECORD.with_name('v17_shared_cash_v1.json')
    raw = path.read_bytes()
    if sha256(raw).hexdigest() != '653587fc2d3108c6f5496b492d9399d89ac83078e801594224608a7af2189837':
        raise ValueError('Reviewed v17 shared cash comparison changed')
    return json.loads(raw)


def apply(snap):
    raw = RECORD.read_bytes()
    if sha256(raw).hexdigest()!=DIGEST:
        raise ValueError('Reviewed Web history file changed')
    release = json.loads(raw)
    family = snap.get('f')
    if not family or not family.get('defs') or family.get('error'):
        return
    defs = {d['id']: d for d in family['defs']}
    if set(defs)!=REQUIRED or len(defs)!=len(family['defs']):
        raise ValueError('Incomplete F family historical records')
    for fid,b in release['accounts'].items():
        if fid == 'F7':
            continue  # The current combination release supplies its entire historical account.
        d=defs[fid]
        d['backtest']=b
        extra = (d.get('note') or '').partition(' 前向更新延迟，')
        d['note']=b['model']+(extra[1]+extra[2] if fid=='F7' else '')
    for fid in ('F5-1','F5-2','F5-4','F7','F7-1','F8','F8-1'):
        check_daily(fid,defs[fid]['backtest'])
    family['backtest']=release['common']
    family['note']='F1、F2 按冻结日净值构建月度目标权重指数，调仓使用前收权重；未模拟实际搬仓成本和容量。'
    if snap.get('e6') and not snap['e6'].get('error'):
        snap['e6']['curve']=release['e6']
    registered=snap.get('registered_annual') or {}
    if registered.get('accounts'):
        rows=[]
        for key,a in registered['accounts'].items():
            t=a['total']
            rows.append([a['label'], f"{100*t['cagr']:.2f}%", f"{100*abs(t['mdd']):.2f}%", str(t['trades']), '2 倍' if key=='market' else '1 倍'])
        snap['results']={'head':['策略','审计年化','最大回撤','闭仓笔数','杠杆'],'rows':rows}
    else:
        snap['results']=None
    from .f_series_web import reviewed_file, release_manifest
    snap['site_comparison'] = reviewed_file('site_comparison_web.json', release_manifest())
    snap['v17_shared_cash'] = shared_cash_comparison()
    snap['web_history_version']=62
