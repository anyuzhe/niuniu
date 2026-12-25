/* Research documents are untrusted text. Never insert report HTML or follow report links. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const el = (name, text, cls) => {
    const tag = document.createElement(name);
    if (text !== undefined) tag.textContent = text;
    if (cls) tag.className = cls;
    return tag;
  };
  const KEY = 'niuniu_mobile_pass', FORMAT = 'niuniu-mobile-envelope-v1';
  const mobile = matchMedia('(max-width:820px)');
  let payload, envelope, secret, filtered = [], current, listScroll = 0, offline = false;
  const from64 = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
  const attr = (node, key, val) => {node.setAttribute(key, val); return node;};
  const title = row => row.record?.title || row.docs[0].title;
  const state = row => row.record?.state || '';
  const stamp = row => row.date.slice(0,10);
  const tidy = line => line.replace(/!?\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[*~`]/g,'');
  const fold = text => text.toLowerCase().normalize('NFKC').replace(/[\s\-－—]/g,'');
  function excerpt(row) {
    const told = row.record?.fields['结论'] || row.record?.fields['研究方向'];
    if (told) return tidy(told.replace(/\s+/g,' ')).slice(0,135);
    const lines = row.docs[0].text.split('\n').map(x=>x.trim()).filter(x=>x.length>22 && !/^(#|\||!|```|20\d\d[ .年-])/.test(x));
    return tidy((lines[0] || row.docs[0].text).replace(/^>\s*/,'')).slice(0,135);
  }
  function inline(node, line, term) {
    const text = line.replace(/!?\[([^\]]+)\]\(([^)]*)\)/g, (_,a,b)=>a+(b.endsWith('.csv')?'（'+b.split('/').pop()+'）':''));
    for (const part of text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)) {
      if (!part) continue;
      const style = part.startsWith('**') && part.endsWith('**') ? 'strong' : part.startsWith('`') && part.endsWith('`') ? 'code' : '';
      const dest = style ? el(style) : node;
      if (style) node.append(dest);
      let s = style==='strong'?part.slice(2,-2):style?part.slice(1,-1):part;
      const idx = term ? s.toLowerCase().indexOf(term.toLowerCase()) : -1;
      if (idx>=0) {
        dest.append(s.slice(0,idx),el('mark',s.slice(idx,idx+term.length)));
        s = s.slice(idx+term.length);
      }
      dest.append(s);
    }
    return node;
  }
  function body(doc, root, sections, term) {
    const lines = doc.text.replace(/\r/g,'').split('\n'), cells = s => s.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(s=>s.trim().replace(/\\\|/g,'|'));
    let code, list, first = true;
    for (let i=0; i<lines.length; i++) {
      const line=lines[i].trim();
      if (/^```/.test(line)) {
        if (code) code=null;
        else {code=el('pre');root.append(code);}
        continue;
      }
      if (code) {code.append(lines[i]+'\n');continue;}
      if (!line || /^-{3,}$/.test(line)) {list=null;continue;}
      const head=line.match(/^(#{1,6})\s+(.+)/);
      if (head) {
        const h=inline(el(head[1].length<3?'h3':'h4'),head[2],term);
        sections.push([tidy(head[2]),h]);root.append(h);list=null;first=false;continue;
      }
      if (line.includes('|') && /^\s*\|?\s*:?-{1,}:?\s*\|/.test(lines[i+1]||'')) {
        const box=attr(el('div',undefined,'grid'),'tabindex','0');
        box.setAttribute('role','region');box.setAttribute('aria-label','数据表，可左右滚动');
        const table=el('table'), th=el('thead'), tb=el('tbody');
        const row=(text,parent,kind)=>{
          const tr=el('tr');parent.append(tr);
          for (const value of cells(text)) {
            const cell=inline(el(kind),value,term);
            if (kind==='th') cell.scope='col';
            if (value.length>26) cell.className='long';
            tr.append(cell);
          }
        };
        row(line,th,'th');i++;
        while (i+1<lines.length && lines[i+1].includes('|') && !/^#/.test(lines[i+1])) row(lines[++i],tb,'td');
        table.append(th,tb);box.append(table);root.append(box);first=false;list=null;continue;
      }
      const bullet=line.match(/^([-+*]|\d+[.)])\s+(.+)/);
      if (bullet) {
        const name=/^\d/.test(bullet[1])?'ol':'ul';
        if (!list || list.localName!==name) {
          list=el(name);if(name==='ol')list.start=parseInt(bullet[1],10);root.append(list);
        }
        list.append(inline(el('li'),bullet[2],term));continue;
      }
      list=null;
      const block=inline(el(line.startsWith('>')?'blockquote':'p'),line.replace(/^>\s*/,''),term);
      if (first && line.startsWith('**')) block.className='lead';
      root.append(block);
      if (line.length>50 || line.startsWith('**')) first=false;
    }
  }
  // 每项研究先给一张记录卡：方向、方法、过程、结果、结论、下一步和文件，正文原样跟在后面
  function card(row) {
    const r=row.record, box=el('section',undefined,'record');
    attr(box,'aria-label','研究记录');
    const part=(name,note,open)=>{
      const d=el('details'), inner=el('div');d.open=open;
      d.append(el('summary',name),inner);box.append(d);
      if(note)inner.append(el('p',note,'note'));
      return inner;
    };
    const grid=(heads,rows)=>{
      const wrap=attr(el('div',undefined,'grid'),'tabindex','0'),t=el('table'),h=el('tr'),b=el('tbody');
      for(const x of heads)h.append(attr(el('th',x),'scope','col'));
      for(const x of rows){const tr=el('tr');for(const v of x)tr.append(el('td',v));b.append(tr);}
      const head=el('thead');head.append(h);t.append(head,b);wrap.append(t);return wrap;
    };
    for(const name of ['研究方向','方法','过程','结果','结论','下一步计划']) {
      const text=r.fields[name], inner=part(name,r.src[name]?'出处 '+r.src[name]:'',name==='研究方向'||name==='结论');
      if(text)for(const line of text.split(/\n+/))inner.append(el('p',tidy(line)));
      if(name==='过程'&&r.commits.length)inner.append(grid(['时间','提交','做了什么'],r.commits.map(c=>[c[1].slice(0,16).replace('T',' '),c[0],c[2]])));
      else if(!text)inner.append(el('p','原文没有写。'));
    }
    const size=n=>n<1024?n+' 字节':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB';
    const files=part('全部文件 · '+r.files.length+' 个',r.archive.length?'大文件归档 '+r.archive.join('、'):'',false);
    files.parentNode.addEventListener('toggle',()=>{if(!files.querySelector('table'))files.append(grid(['文件','大小'],r.files.map(f=>[f[0],size(f[1])])));},{once:true});
    return box;
  }
  function show(docIndex=0, jump=false) {
    const report=$('report'), i=filtered.indexOf(current);
    report.replaceChildren();
    if (i<0) {report.append(el('p','没有符合条件的记录，请调整搜索词或清除筛选。','empty'));return;}
    const doc=current.docs[docIndex]||current.docs[0];
    const meta=el('div',undefined,'meta');
    meta.append(el('b',current.group));
    if(current.record)meta.append(el('span',state(current)+(current.record.checked?'':'（自动归类）'),'state'),el('span',current.record.start.slice(0,10)+' 至 '+stamp(current)));
    else meta.append(el('span',stamp(current)));
    meta.append(el('span','历史研究 · 只读'));
    report.append(meta,el('h2',title(current)));
    const select=attr(el('select',undefined,'files'),'aria-label','跳转到章节或附录');
    const sections=[], frag=document.createDocumentFragment();
    if(current.record){frag.append(card(current));if(title(current)!==current.docs[0].title)frag.append(el('h3',current.docs[0].title));}
    for (const [j,file] of current.docs.entries()) {
      if(j) {
        const h=el('h3',file.title);
        frag.append(h);sections.push(['附录 · '+file.title,h]);
      }
      body(file,frag,sections,$('query').value.trim());
      frag.append(el('p','来源 · '+file.file+'　版本 '+file.sha,'note'));
    }
    if(sections.length) {
      select.add(new Option('章节与附录 · '+sections.length+' 节',''));
      sections.forEach(([s],n)=>select.add(new Option(s,n)));
      select.onchange=()=>{
        if(select.value==='')return;
        const heading=sections[Number(select.value)][1];
        heading.tabIndex=-1;heading.focus({preventScroll:true});
        scrollBy(0,heading.getBoundingClientRect().top-document.querySelector('.tools').getBoundingClientRect().bottom-16);
        select.value='';
      };
      report.append(select);
    }
    report.append(frag);
    const end=el('button','返回本篇开头');
    end.onclick=()=>{scrollTo(0,0);report.focus({preventScroll:true});};report.append(end);
    document.title=doc.title+' · 研究日志';
    if (jump) {scrollTo(0,0);report.focus({preventScroll:true});}
  }
  function mark(jump=false) {
    for(const a of $('list').querySelectorAll('a')) {
      if(current && a.hash==='#'+current.id) {
        a.setAttribute('aria-current','page');
        if(!mobile.matches && jump) a.scrollIntoView({block:'nearest'});
      } else a.removeAttribute('aria-current');
    }
    const i=filtered.indexOf(current);
    $('counter').textContent=i<0?'':(i+1)+' / '+filtered.length;
    $('prev').disabled=i<=0;$('next').disabled=i<0||i+1>=filtered.length;
  }
  function route(jump=false) {
    if (!payload) return;
    const key=location.hash.slice(1);
    const found=filtered.find(x=>x.id===key);
    current=found||filtered[0];
    const isOpen=!!found;
    $('journal').classList.toggle('open',isOpen);
    mark(jump);
    show(0,jump && (!mobile.matches||isOpen));
    if(mobile.matches&&!isOpen) {
      document.title='研究日志 · 牛牛策略';
      if(jump) scrollTo(0,listScroll);
    }
  }
  function filter(clearHash=true, quiet=false) {
    if(!payload)return;
    const kind=$('state').value,group=$('group').value,day=$('day').value,term=fold($('query').value);
    if(term)index();
    if(clearHash && location.hash)history.replaceState(null,'',location.pathname+location.search);
    filtered=payload.items.filter(r=>(!kind||kind===state(r))&&(!group||group===r.group)&&(!day||day===stamp(r))&&(!term||r.search.includes(term)));
    $('count').textContent=filtered.length+' / '+payload.items.length+' 项';
    $('hint').hidden=!(day||term||group||kind);
    const list=$('list'),was=list.scrollTop;list.replaceChildren();
    let last='';
    for (const row of filtered) {
      if(last!==stamp(row)) {last=stamp(row);list.append(el('h3',last,'dayname'));}
      const a=el('a',undefined,'entry');a.href='#'+row.id;
      const line=el('small');line.append(el('b',row.group));if(state(row))line.append(el('span',state(row),'state'));
      line.append(el('span',row.docs.length>1?'含 '+(row.docs.length-1)+' 份附录':row.date.slice(11,16)));
      a.append(line,el('strong',title(row)),el('span',row.brief,'excerpt'));
      a.onclick=()=>{if(mobile.matches)listScroll=window.scrollY;};
      list.append(a);
    }
    if(!filtered.length)list.append(el('p','没有匹配记录。试试编号或更短的关键词。','empty'));
    list.scrollTop=quiet?was:0;
    if(!quiet||(location.hash&&current?.id!==location.hash.slice(1)))route(!clearHash && !!location.hash);
    else mark();
    if(clearHash && !mobile.matches)scrollTo(0,0);
  }
  // 全文索引要扫几百万字，第一次搜索时才建
  function index() {
    for (const r of payload.items) r.search ??= fold([r.id,r.group,r.date,state(r),...(r.record?[r.record.title,...r.record.commits.map(c=>c[2]),...r.record.files.map(f=>f[0])]:[]),...r.docs.flatMap(d=>[d.title,d.text,d.sha])].join(' '));
  }
  const valid = data => data.format==='niuniu-research-journal-v1' && data.items?.length && data.items.reduce((n,r)=>n+r.docs.length,0)===data.count;
  function choices() {
    for (const [id,pick] of [['state',state],['group',r=>r.group],['day',stamp]]) {
      const box=$(id),was=box.value;
      box.length=1;
      for(const v of new Set(payload.items.map(pick))) if(v)box.add(new Option(v,v));
      box.value=was;
    }
    $('state').hidden=$('state').length<2;
  }
  function foot(note='') {
    $('foot').textContent=(offline?'离线缓存 · ':'')+payload.count+' 份文档 · 归档至 '+payload.generated_at.slice(0,10)+' · '+payload.revision+note;
  }
  function mount(data) {
    if (!valid(data)) throw Error();
    payload=data;
    for (const r of data.items) r.brief=excerpt(r);
    choices();foot();
    $('journal').hidden=false;$('lock').hidden=false;$('gate').hidden=true;
    $('book').hidden=!data.book;
    filter(false);
    if(data.early)more();
  }
  // 早期研究体积大，主日志打开后再在后台取，取到后并入同一个目录
  async function more() {
    foot(' · 正在加载早期研究');
    try {
      const data=await reveal(await fetchEnvelope('journal-early.json'),secret);
      if(!payload||!valid(data))throw Error();
      for (const r of data.items) r.brief=excerpt(r);
      payload.items=[...payload.items,...data.items].sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);
      payload.count+=data.count;
      choices();foot();filter(false,true);
    } catch (_) {
      if(!payload)return;
      foot(' · 早期研究没加载成功 ');
      const again=el('button','重试');again.type='button';again.onclick=more;$('foot').append(again);
    }
  }
  $('book').onclick=async()=>{
    const b=$('book'),name=b.textContent;b.disabled=true;
    try {
      const data=await reveal(await fetchEnvelope('journal-book.json',n=>{b.textContent='正在下载总表 '+(n/1048576).toFixed(1)+' MB…';}),secret);
      if(data.format!=='niuniu-research-book-v1')throw Error();
      const link=el('a'),url=URL.createObjectURL(new Blob([from64(data.xlsx)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
      link.href=url;link.download=data.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
      b.textContent=name;
    } catch (_) {b.textContent='下载失败，点这里重试';}
    b.disabled=false;
  };
  async function reveal(env,pass) {
    const enc = new TextEncoder();
    const raw=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:from64(env.salt),iterations:env.iterations,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['decrypt']);
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(env.iv),additionalData:enc.encode(FORMAT)},key,from64(env.ct));
    return JSON.parse(env.zip
      ? await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
      : new TextDecoder().decode(plain));
  }
  async function open(pass) {
    $('message').textContent='正在本机解密…';$('unlock').hidden=true;
    try {
      const data=await reveal(envelope,pass);
      secret=pass;mount(data);
    } catch (_) {
      $('message').textContent='解密失败，请检查口令或重新加载日志。';$('retry').hidden=false;
      $('unlock').hidden=false;$('pass').focus();
    }
  }
  async function fetchEnvelope(name,tell) {
    // 20 秒收不到新数据才算失败，慢网可以慢慢下完
    const ctrl=new AbortController();
    let timer;
    const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>ctrl.abort(),20000);};
    arm();
    try {
      const r=await fetch(name,{cache:'no-cache',signal:ctrl.signal});
      if (!r.ok) throw Error();
      if (name==='journal.json') offline=r.headers.get('x-sw-cache')==='true';
      const reader=r.body.getReader(), parts=[];
      for (let got=0;;) {
        arm();
        const {done,value}=await reader.read();
        if (done) break;
        parts.push(value);got+=value.length;tell?.(got);
      }
      const env=JSON.parse(await new Blob(parts).text());
      if (![undefined,'gzip'].includes(env.zip) || env.format!==FORMAT || env.kdf!=='PBKDF2-SHA256'||env.iterations!==300000) throw Error();
      return env;
    } finally {clearTimeout(timer);}
  }
  async function load() {
    $('message').textContent='正在加载加密日志…';$('retry').hidden=true;$('unlock').hidden=true;
    if(!window.crypto?.subtle){$('message').textContent='请使用 HTTPS 和支持本机解密的浏览器。';return;}
    try {
      envelope=await fetchEnvelope('journal.json',n=>{$('message').textContent='正在下载日志 '+(n/1048576).toFixed(1)+' MB…';});
    } catch (_) {
      $('message').textContent='日志下载失败或版本不兼容，请稍后重试。';$('retry').hidden=false;return;
    }
    let pass;
    try{pass=localStorage.getItem(KEY);}catch(_){}
    if(pass) return open(pass);
    $('message').textContent='';$('unlock').hidden=false;
  }
  $('unlock').onsubmit=e=>{e.preventDefault();const val=$('pass').value;$('pass').value='';open(val);};
  $('retry').onclick=load;
  $('lock').onclick=()=>{
    try{localStorage.removeItem(KEY);}catch(_){}
    $('journal').replaceChildren();payload=current=secret=null;filtered=[];
    location.replace(location.pathname);
  };
  addEventListener('storage',e=>{if(payload && (!e.key||e.key===KEY))location.reload();});
  addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  $('clear').onclick=()=>{for(const id of ['state','group','day','query'])$(id).value='';filter();$('query').focus();};
  // 中文输入法选词期间不筛选；连续输入停顿一下再算
  let typing;
  const search=e=>{
    clearTimeout(typing);
    if(!e.isComposing)typing=setTimeout(filter,150);
  };
  $('query').oninput=search;$('query').addEventListener('compositionend',search);
  $('state').onchange=$('group').onchange=$('day').onchange=()=>filter();
  $('prev').onclick=()=>{location.hash=filtered[filtered.indexOf(current)-1].id;};
  $('next').onclick=()=>{location.hash=filtered[filtered.indexOf(current)+1].id;};
  $('back').onclick=()=>{history.replaceState(null,'',location.pathname+location.search);route(true);};
  addEventListener('hashchange',()=>route(true));
  load();
})();
