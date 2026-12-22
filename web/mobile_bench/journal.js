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
  let payload, envelope, filtered = [], current, listScroll = 0, offline = false;
  const from64 = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
  const attr = (node, key, val) => {node.setAttribute(key, val); return node;};
  const title = row => row.docs[0].title;
  const stamp = row => row.date.slice(0,10);
  const tidy = line => line.replace(/!?\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[*~`]/g,'');
  const fold = text => text.toLowerCase().normalize('NFKC').replace(/[\s\-－—]/g,'');
  function excerpt(row) {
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
  function show(docIndex=0, jump=false) {
    const report=$('report'), i=filtered.indexOf(current);
    report.replaceChildren();
    $('counter').textContent=i<0?'':(i+1)+' / '+filtered.length;
    $('prev').disabled=i<=0;$('next').disabled=i<0||i+1>=filtered.length;
    if (i<0) {report.append(el('p','没有符合条件的记录，请调整搜索词或清除筛选。','empty'));return;}
    const doc=current.docs[docIndex]||current.docs[0];
    const meta=el('div',undefined,'meta');
    meta.append(el('b',current.group),el('span',stamp(current)),el('span','历史研究 · 只读'));
    report.append(meta,el('h2',title(current)));
    const select=attr(el('select',undefined,'files'),'aria-label','跳转到章节或附录');
    const sections=[], frag=document.createDocumentFragment();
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
  function route(jump=false) {
    if (!payload) return;
    const key=location.hash.slice(1);
    const found=filtered.find(x=>x.id===key);
    current=found||filtered[0];
    const isOpen=!!found;
    $('journal').classList.toggle('open',isOpen);
    for(const a of $('list').querySelectorAll('a')) {
      if(current && a.hash==='#'+current.id) {
        a.setAttribute('aria-current','page');
        if(!mobile.matches && jump) a.scrollIntoView({block:'nearest'});
      } else a.removeAttribute('aria-current');
    }
    show(0,jump && (!mobile.matches||isOpen));
    if(mobile.matches&&!isOpen) {
      document.title='研究日志 · 牛牛策略';
      if(jump) scrollTo(0,listScroll);
    }
  }
  function filter(clearHash=true) {
    if(!payload)return;
    const group=$('group').value,day=$('day').value,term=fold($('query').value);
    if(term)index();
    if(clearHash && location.hash)history.replaceState(null,'',location.pathname+location.search);
    filtered=payload.items.filter(r=>(!group||group===r.group)&&(!day||day===stamp(r))&&(!term||r.search.includes(term)));
    $('count').textContent=filtered.length+' / '+payload.items.length+' 篇';
    $('hint').hidden=!(day||term||group);
    const list=$('list');list.replaceChildren();
    let last='';
    for (const row of filtered) {
      if(last!==stamp(row)) {last=stamp(row);list.append(el('h3',last,'dayname'));}
      const a=el('a',undefined,'entry');a.href='#'+row.id;
      const line=el('small');line.append(el('b',row.group),el('span',row.docs.length>1?'含 '+(row.docs.length-1)+' 份附录':row.date.slice(11,16)));
      a.append(line,el('strong',title(row)),el('span',row.brief,'excerpt'));
      a.onclick=()=>{if(mobile.matches)listScroll=window.scrollY;};
      list.append(a);
    }
    if(!filtered.length)list.append(el('p','没有匹配记录。试试编号或更短的关键词。','empty'));
    list.scrollTop=0;route(!clearHash && !!location.hash);
    if(clearHash && !mobile.matches)scrollTo(0,0);
  }
  // 全文索引要扫几百万字，第一次搜索时才建
  function index() {
    for (const r of payload.items) r.search ??= fold([r.id,r.group,r.date,...r.docs.flatMap(d=>[d.title,d.text,d.sha])].join(' '));
  }
  function mount(data) {
    if (data.format!=='niuniu-research-journal-v1'||!data.items?.length||data.items.reduce((n,r)=>n+r.docs.length,0)!==data.count) throw Error();
    payload=data;
    for (const r of data.items) {
      r.brief=excerpt(r);
    }
    for(const s of new Set(data.items.map(r=>r.group))) $('group').add(new Option(s,s));
    for(const d of new Set(data.items.map(stamp))) $('day').add(new Option(d,d));
    $('foot').textContent=(offline?'离线缓存 · ':'')+data.count+' 份文档 · 归档至 '+data.generated_at.slice(0,10)+' · '+data.revision;
    $('journal').hidden=false;$('lock').hidden=false;$('gate').hidden=true;
    filter(false);
  }
  async function open(pass) {
    $('message').textContent='正在本机解密…';$('unlock').hidden=true;
    try {
      const enc = new TextEncoder();
      const secret=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
      const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:from64(envelope.salt),iterations:envelope.iterations,hash:'SHA-256'},secret,{name:'AES-GCM',length:256},false,['decrypt']);
      const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(envelope.iv),additionalData:enc.encode(FORMAT)},key,from64(envelope.ct));
      const text=envelope.zip
        ? await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
        : new TextDecoder().decode(plain);
      mount(JSON.parse(text));
    } catch (_) {
      $('message').textContent='解密失败，请检查口令或重新加载日志。';$('retry').hidden=false;
      $('unlock').hidden=false;$('pass').focus();
    }
  }
  async function load() {
    $('message').textContent='正在加载加密日志…';$('retry').hidden=true;$('unlock').hidden=true;
    if(!window.crypto?.subtle){$('message').textContent='请使用 HTTPS 和支持本机解密的浏览器。';return;}
    try {
      // 20 秒收不到新数据才算失败，慢网可以慢慢下完
      const ctrl=new AbortController();
      let timer;
      const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>ctrl.abort(),20000);};
      arm();
      try {
        const r=await fetch('journal.json',{cache:'no-cache',signal:ctrl.signal});
        if (!r.ok) throw Error();
        offline=r.headers.get('x-sw-cache')==='true';
        const reader=r.body.getReader(), parts=[];
        for (let got=0;;) {
          arm();
          const {done,value}=await reader.read();
          if (done) break;
          parts.push(value);got+=value.length;
          $('message').textContent='正在下载日志 '+(got/1048576).toFixed(1)+' MB…';
        }
        envelope=JSON.parse(await new Blob(parts).text());
      } finally {clearTimeout(timer);}
      if (![undefined,'gzip'].includes(envelope.zip) || envelope.format!==FORMAT || envelope.kdf!=='PBKDF2-SHA256'||envelope.iterations!==300000) throw Error();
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
    $('journal').replaceChildren();payload=current=null;filtered=[];
    location.replace(location.pathname);
  };
  addEventListener('storage',e=>{if(payload && (!e.key||e.key===KEY))location.reload();});
  addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  $('clear').onclick=()=>{for(const id of ['group','day','query'])$(id).value='';filter();$('query').focus();};
  // 中文输入法选词期间不筛选；连续输入停顿一下再算
  let typing;
  const search=e=>{
    clearTimeout(typing);
    if(!e.isComposing)typing=setTimeout(filter,150);
  };
  $('query').oninput=search;$('query').addEventListener('compositionend',search);
  $('group').onchange=$('day').onchange=()=>filter();
  $('prev').onclick=()=>{location.hash=filtered[filtered.indexOf(current)-1].id;};
  $('next').onclick=()=>{location.hash=filtered[filtered.indexOf(current)+1].id;};
  $('back').onclick=()=>{history.replaceState(null,'',location.pathname+location.search);route(true);};
  addEventListener('hashchange',()=>route(true));
  load();
})();
