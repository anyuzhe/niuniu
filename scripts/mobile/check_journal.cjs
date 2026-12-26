// Test only a local directory built with --test, phone pages or the assembled desktop pages. No requests to trading or production services.
const fs=require('fs'),cp=require('child_process'),http=require('http'),os=require('os'),path=require('path'),assert=require('assert/strict');
const dir=process.argv[2],seen=[];
const files={'journal.js':'application/javascript','journal.html':'text/html; charset=utf-8','journal.json':'application/json','journal-early.json':'application/json','journal-book.json':'application/json','journal.css':'text/css','pc-journal.js':'application/javascript','pc-theme.js':'application/javascript','pc-journal.css':'text/css'};
const server=http.createServer((req,res)=>{
 const f=req.url.slice(1).split('?')[0];seen.push(f);
 if(!Object.hasOwn(files,f)){res.writeHead(404).end();return;}
 if(!fs.existsSync(path.join(dir,f))||(f==='journal-early.json'&&seen.filter(x=>x===f).length===1)){res.writeHead(404).end();return;}
 res.setHeader('Content-Type',files[f]);
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
 res.end(fs.readFileSync(path.join(dir,f)));
});
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'journal-offscreen-'));
const chromium=process.env.CHROME||process.env.CHROME_BIN||process.env.HOME+'/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const p=cp.spawn(chromium,['--headless','--disable-ipc-flooding-protection','--remote-debugging-pipe','--disable-background-networking','--disable-component-update','--no-first-run','--disable-sync','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
let i=0,msg='',wait=new Map(),errors=[];
p.stdio[4].setEncoding('utf8');
p.stdio[4].on('data',buf=>{let parts=(msg+buf).split('\0');msg=parts.pop();for(let part of parts){let s=JSON.parse(part);if(s.method==='Runtime.exceptionThrown')errors.push(s.params.exceptionDetails.text);if(wait.has(s.id)){(wait.get(s.id))(s);wait.delete(s.id);}}});
function send(method,params={},sessionId){return new Promise((res,rej)=>{const id=++i;wait.set(id,v=>v.error?rej(Error(v.error.message)):res(v.result));p.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');});}
const watchdog=setTimeout(()=>{p.kill();process.exit(2);},75000);
(async()=>{
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const {targetId}=await send('Target.createTarget',{url:'about:blank'});
const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
const q=(m,a)=>send(m,a,sessionId);
const js=async expression=>{let r=await q('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result.value;};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const ready=async x=>{for(let t=0;t<150;t++){try{if(await js(x))return;}catch(e){if(!/navigated|execution context|Cannot find context/i.test(e.message))throw e;}await pause(50);}throw Error('timeout '+x+' '+await js('document.body.innerText.slice(0,100)'));};
await q('Runtime.enable');
const url='http://127.0.0.1:'+server.address().port+'/journal.html';
await q('Page.navigate',{url});
await ready("document.getElementById('unlock')?.hidden===false");
assert.equal(await js('document.querySelectorAll(".entry").length'),0);
await js("document.querySelector('#pass').value='bad';document.querySelector('#unlock').requestSubmit()");
await ready("document.querySelector('#message').textContent.includes('解密失败')");
await js("document.querySelector('#pass').value='isolated-fixture';document.querySelector('#unlock').requestSubmit()");
await ready("document.querySelectorAll('.entry').length>100");
console.log('unlocked',await js('document.querySelector("#foot").textContent'));
// 早期研究第一次故意返回失败，页面要给出重试，主日志照常可读
const hasEarly=fs.existsSync(path.join(dir,'journal-early.json')),mainOnly=await js("document.querySelectorAll('.entry').length");
if(hasEarly){
 await ready("document.querySelector('#foot button')?.textContent==='重试'");
 await js("document.querySelector('#foot button').click()");
 await ready("document.querySelectorAll('.entry').length>"+mainOnly);
 assert(await js("[...document.querySelector('#group').options].some(o=>o.value.startsWith('早期'))"));
}
const initial=await js("document.querySelectorAll('.entry').length");
console.log('main',mainOnly,'all',initial);
// 还没做完的研究排在目录最前面；状态和系列后面带项数
if(await js("[...document.querySelectorAll('.entry .state')].some(x=>['方向已定','进行中'].includes(x.textContent))"))assert(await js("document.querySelector('.dayname').textContent.startsWith('接下来和正在做')&&['方向已定','进行中'].includes(document.querySelector('.entry .state').textContent)"));
assert(await js("[...document.querySelector('#state').options].slice(1).every(o=>/ · \\d+$/.test(o.textContent)&&!/·/.test(o.value))"));
await js(`window.saved=null;URL.createObjectURL=b=>{b.arrayBuffer().then(x=>saved=[...new Uint8Array(x).slice(0,4)].join()+'|'+x.byteLength);return '#';};HTMLAnchorElement.prototype.click=function(){window.savedAs=this.download;};document.querySelector('#book').click()`);
await ready("window.saved&&!document.querySelector('#book').disabled");
assert((await js('saved')).startsWith('80,75,3,4|'));assert((await js('savedAs')).endsWith('.xlsx'));console.log('book',await js('savedAs+" "+saved'));
await js("delete HTMLAnchorElement.prototype.click");
for(let [width,height,theme] of [[320,640,'dark'],[390,844,'light'],[768,1024,'dark'],[1024,768,'light'],[1440,900,'light']]){
 await q('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 await q('Emulation.setEmulatedMedia',{media:'screen',features:[{name:'prefers-color-scheme',value:theme}]});
 await js("document.querySelector('#clear').click()");
 const find=v=>js("document.querySelector('#query').value="+JSON.stringify(v)+";document.querySelector('#query').dispatchEvent(new Event('input'))").then(()=>pause(250));
 await find('无效搜索词000no');
 assert.equal(await js('document.querySelectorAll(".entry").length'),0);
 await find('D4-R35');
 assert(await js("!!document.querySelector('a[href=\"#d4_clock_1217\"]')"));
 assert(await js('document.documentElement.scrollWidth')<=width);
 assert(await js("document.querySelector('.entry .hit mark')?.textContent.toLowerCase()==='d4-r35'"));
 await js("document.querySelector('a[href=\"#d4_clock_1217\"]').click()");
 await ready("document.querySelector('#journal').classList.contains('open') && document.querySelector('#report h2').innerText.includes('上午反弹')");
 assert(await js('document.querySelectorAll("table").length')>=1);
 assert(await js('document.documentElement.scrollWidth')<=width);
 await js("document.querySelector('.files').selectedIndex=1;document.querySelector('.files').dispatchEvent(new Event('change'))");
 assert(await js('document.activeElement.getBoundingClientRect().top')>95);
 await js("document.querySelector('.jumper').click()");
 assert(await js("(m=>m&&m.getBoundingClientRect().height>0&&m.getBoundingClientRect().top>110&&m.getBoundingClientRect().top<innerHeight)(document.querySelector('mark.now'))"));
 await js("[...document.querySelectorAll('.chips button')].find(x=>x.textContent==='结果').click()");
 assert(await js("(d=>d.open&&Math.abs(d.getBoundingClientRect().top-document.querySelector('.tools').getBoundingClientRect().bottom)<40)(document.querySelector('[data-part=结果]'))"));
 assert.deepEqual(await js("[...document.querySelectorAll('#report .record summary')].map(x=>x.textContent.split(' ')[0])"),['研究方向','方法','过程','结果','结论','下一步计划','全部文件']);
 await js("document.querySelectorAll('#report .record details').forEach(d=>d.open=true)");await pause(60);
 assert(await js("document.querySelectorAll('#report .record details:last-child tr').length")>1);
 assert(await js('document.documentElement.scrollWidth')<=width);
 await js("document.querySelector('#back').click();document.querySelector('#clear').click();document.querySelector('#state').value='没过';document.querySelector('#state').dispatchEvent(new Event('change'))");
 const failed=await js('document.querySelectorAll(".entry").length');
 assert(failed>50&&failed<initial&&await js("[...document.querySelectorAll('.entry .state')].every(x=>x.textContent==='没过')"));
 await js("document.querySelector('#clear').click();document.querySelector('#group').value='D4';document.querySelector('#group').dispatchEvent(new Event('change'))");
 assert(await js('document.querySelectorAll(".entry").length')>20);
 await js("document.querySelector('.entry').click()");
 await ready("location.hash.length>2 && !document.querySelector('#next').disabled");
 const before=await js("document.querySelector('#report h2').textContent");
 await js("document.querySelector('#next').click()");
 await ready("document.querySelector('#report h2').textContent!=="+JSON.stringify(before));
 await js("document.querySelector('#back').click();document.querySelector('#clear').click()");
 assert.equal(await js('document.querySelectorAll(".entry").length'),initial);
 console.log(width,theme,'OK');
}
const check=await js(`(async()=>{
 const entries=Array.from(document.querySelectorAll('.entry'));
 const failures=[];let docCount=0;
 for(const a of entries) {
   history.replaceState(null,'',a.hash);
   dispatchEvent(new HashChangeEvent('hashchange'));
   const report=document.querySelector('article');
   docCount+=[...report.querySelectorAll('.note')].filter(x=>x.textContent.startsWith('来源 · ')).length;if(report.querySelectorAll('.record summary').length!==7)failures.push('card '+a.hash);
   if([...report.querySelectorAll('.record p')].some(x=>/^\\|[\\s:|-]+\\|$/.test(x.textContent)))failures.push('table '+a.hash);
   if(!report.querySelector('.origin')||report.querySelectorAll('.doc').length<1)failures.push('origin '+a.hash);
   if(!report.textContent.includes(a.querySelector('strong').textContent)||report.innerText.length<50||report.querySelector('script,iframe,img,object,embed,a')||document.documentElement.scrollWidth>1440)failures.push(a.hash);
 }
 return [entries.length,docCount,failures];
})()`);
console.log('reports and documents',check);
assert.equal(check[0],initial);assert.deepEqual(check[2],[]);
await js("localStorage.setItem('niuniu_mobile_pass','isolated-fixture')");
await q('Page.navigate',{url:url+'?deep#d4_clock_1217'});
await ready("location.search==='?deep' && document.querySelector('#report h2')?.textContent.includes('上午反弹')");
if(hasEarly){await ready("document.querySelectorAll('.entry').length==="+initial);assert(await js("document.querySelector('#report h2').textContent.includes('上午反弹')"));}
assert.equal(await js("document.querySelectorAll('#report img,#report a,#report script,#report iframe').length"),0);
if(fs.existsSync(path.join(dir,'pc-journal.js'))){await q('Emulation.setDeviceMetricsOverride',{width:1600,height:900,deviceScaleFactor:1,mobile:false});await ready("document.querySelectorAll('#pc-toc button').length>1");}
await js("setTimeout(()=>document.querySelector('#lock').click(),10);true");
await ready("document.getElementById('unlock')?.hidden===false && !localStorage.niuniu_mobile_pass");
assert(!seen.some(s=>s.startsWith('api/')||s==='data.json'||s==='home.json'));
assert.deepEqual(errors,[]);
if(fs.existsSync(path.join(dir,'pc-journal.js')))assert(seen.includes('pc-journal.js'));
console.log('deep link, wrong password, lock, no API traffic OK');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{clearTimeout(watchdog);server.close();await send('Browser.close').catch(()=>p.kill());p.once('exit',()=>fs.rmSync(profile,{recursive:true,force:true}));});
