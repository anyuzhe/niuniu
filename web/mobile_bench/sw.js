/* 牛牛策略（手机只读版）：离线外壳。页面文件先缓存，断网时显示上次快照。
   加密数据网络优先，失败时回退缓存；命中缓存时响应头带 x-sw-cache: true，页面据此显示离线提示。 */
const CACHE = 'niuniu-bench-p7-v117';
const SNAPSHOT_CACHE = 'niuniu-bench-encrypted-data';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'journal.html', 'journal.css', 'journal.js'];
const DATA = ['home.json', 'research.json', 'data.json', 'p5-study.json', 'p6-study.json', 'p7-study.json', 'journal.json', 'journal-early.json'];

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

  // Only encrypted data and the known app shell may be stored offline.
  const data = DATA.includes(pathname);
  if (data || SHELL.includes(pathname)) e.respondWith(networkFirst(e, req, pathname, data));
});

// 网络优先，失败回退缓存。no-cache 会带上次的 ETag 去核对：没变化时服务器只回 304，不重复下载。
async function networkFirst(e, req, pathname, data) {
  const store = data ? SNAPSHOT_CACHE : CACHE;
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (res.ok) e.waitUntil(keep(store, pathname, res.clone()).catch(() => {}));
    return res;
  } catch (error) {
    const hit = await (await caches.open(store)).match(pathname);
    if (!hit) return Response.error();
    if (!data) return hit;
    // 命中缓存时标记头部，页面据此提示离线
    const headers = new Headers(hit.headers);
    headers.set('x-sw-cache', 'true');
    return new Response(hit.body, { status: hit.status, statusText: hit.statusText, headers });
  }
}

async function keep(store, pathname, res) {
  const cache = await caches.open(store), tag = res.headers.get('etag');
  const old = tag && await cache.match(pathname);
  if (old && old.headers.get('etag') === tag) { if (res.body) await res.body.cancel(); return; }
  await cache.put(pathname, res);
}
