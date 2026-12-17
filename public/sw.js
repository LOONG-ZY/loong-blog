/* LOONG 的小站 Service Worker：静态资源缓存优先，页面网络优先离线兜底 */
const CACHE = 'loong-blog-v5';
const CORE = [
  '/loong-blog/',
  '/loong-blog/favicon.svg',
  '/loong-blog/manifest.webmanifest',
  '/loong-blog/wallpapers/thumb/pink-clouds.webp',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return; // 外部 API 不缓存
  const isAsset = /\.(?:webp|svg|css|js|woff2?)$/.test(url.pathname);
  if (isAsset) {
    e.respondWith(
      caches.match(request).then((hit) =>
        hit || fetch(request).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
          return res;
        }),
      ),
    );
  } else {
    e.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match('/loong-blog/'))),
    );
  }
});
