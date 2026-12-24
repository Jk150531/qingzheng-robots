/* 3D 展厅离线缓存：模型 cache-first（第二次打开直接读盘），页面与脚本 network-first（保证能更新）
   注意：换了模型文件一定要把 VER 改掉，否则用户手里还是旧模型。 */
const VER = 'r3d-panelInstall1';
const CACHE = 'robot3d-' + VER;

self.addEventListener('install', (e) => { self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;
  const p = u.pathname;

  if (/\.(glb|webp|png|jpg|jpeg|ktx2)$/i.test(p)) {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const r = await fetch(req);
      if (r && r.ok) c.put(req, r.clone());
      return r;
    }));
    return;
  }

  if (/\.(js|css)$/i.test(p) || p.endsWith('/') || p.endsWith('.html')) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const r = await fetch(req);
        if (r && r.ok) c.put(req, r.clone());
        return r;
      } catch (err) {
        const hit = await c.match(req, { ignoreSearch: true });
        if (hit) return hit;
        throw err;
      }
    })());
  }
});


