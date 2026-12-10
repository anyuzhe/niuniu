"""Verified historical Web records. No trading, forward writes or silent legacy fallback."""
from pathlib import Path
import copy,hashlib,json
REGISTRY=Path('/Volumes/Lexar/niuniu-research-ext/e6_fwd_2026Q4/verified_web_records/registry.json')
def apply_verified_history(value, registry_path=None):
 registry=Path(registry_path or REGISTRY)
 if not registry.is_file():raise RuntimeError('Verified history registry missing; refuse to publish stale fallback')
 reg=json.loads(registry.read_text(encoding='utf8'))
 if reg.get('format')!='niuniu-verified-historical-records-v1':raise ValueError('Bad verified history registry')
 out=copy.deepcopy(value);notes=[]
 for fid,item in reg['records'].items():
  if fid not in ('F5-1','F5-2','F5-4','F7','F8'):raise ValueError('Unsupported strategy')
  file=registry.parent/item['file']
  if file.parent.resolve()!=registry.parent.resolve():raise ValueError('Report path escaped registry')
  raw=file.read_bytes()
  if hashlib.sha256(raw).hexdigest()!=item['sha256']:raise ValueError('Verified report hash changed: '+fid)
  p=json.loads(raw);b=p['backtest'];audit=b.get('audit',{})
  if p['strategy']!=fid or audit.get('certified_actual_return') is not False:raise ValueError('Bad historical identity')
  if not b.get('total') or len(b['dates'])!=len(b['equity']) or len(b['recent'])!=b['n_trades']:raise ValueError('Incomplete approved historical result')
  if b['dates'][0]!=b['first'] or b['dates'][-1]!=b['last']:raise ValueError('Historical interval mismatch')
  out['backtest'][fid]=b
  found=False
  for d in out['defs']:
   if d['id']==fid:d.update(name=p['name'],note=p['note']);found=True
  if not found:raise ValueError('Missing strategy definition')
  notes.append(fid+'：'+audit['version']+'，历史截止'+b['last'])
 out['note']='已接入复核历史版本（条件回测，非实盘认证）：'+'；'.join(notes)+'。历史净值与前向/实盘各自独立；复核版不会随日常旧引擎刷新回退。'
 assert out.get('forward')==value.get('forward')
 return out

