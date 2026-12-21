/* 牛牛策略（手机只读版）：离线外壳。页面文件先缓存，断网时显示上次快照。
   data.json 网络优先，失败时回退缓存；命中缓存时响应头带 x-sw-cache: true，页面据此显示离线提示。 */
const CACHE = 'niuniu-bench-p7-v112';
const SNAPSHOT_CACHE = 'niuniu-bench-encrypted-data';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map(path => new Request(path, {cache:'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k.startsWith('niuniu-bench-') && k !== CACHE && k !== SNAPSHOT_CACHE);
    const data = await caches.open(SNAPSHOT_CACHE);
    if (!(await data.match('data.json'))) {
      for (const key of old.slice().reverse()) {
        const hit = await (await caches.open(key)).match('data.json');
        if (hit && hit.ok) { await data.put('data.json', hit); break; }
      }
    }
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  const scope = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scope)) return;
  const pathname = url.pathname.slice(scope.length) || './';

  // Only the encrypted snapshot and the known app shell may be stored offline.
  if (!SHELL.includes(pathname) && !['home.json','research.json','data.json','p5-study.json','p6-study.json','p7-study.json'].includes(pathname)) return;
  if (['home.json','research.json','data.json','p5-study.json','p6-study.json','p7-study.json'].includes(pathname)) {
    // 加密快照：网络优先，失败回退缓存；命中缓存时标记头部，页面据此提示离线
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            e.waitUntil(caches.open(SNAPSHOT_CACHE).then((c) => c.put(pathname, copy)).catch(() => {}));
          }
          return res;
        })
        .catch(() => caches.open(SNAPSHOT_CACHE).then(c => c.match(pathname)).then((hit) => {
          if (hit) {
            const hdrs = new Headers(hit.headers);
            hdrs.set('x-sw-cache', 'true');
            return new Response(hit.body, { status: hit.status, statusText: hit.statusText, headers: hdrs });
          }
          return Response.error();
        }))
    );
    return;
  }

  e.respondWith(
    fetch(req, { cache: 'no-store' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(pathname, copy)).catch(() => {}));
        }
        return res;
      })
      .catch(() => caches.match(pathname).then((hit) => hit || Response.error()))
  );
});
