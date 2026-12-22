/* 个人小站 Service Worker：静态资源缓存优先，页面网络优先离线兜底 */
const CACHE = 'loong-blog-v12';
const CORE = [
  '/loong-blog/',
  '/loong-blog/favicon.svg',
  '/loong-blog/icon-192.png',
  '/loong-blog/icon-512.png',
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
  // 媒体文件和分段（Range）请求一律不拦截：浏览器直接向服务器拿，
  // 否则 Service Worker 经手 206 分段响应会在部分手机浏览器上让 <video> 一直缓冲、播不出来。
  if (/\.(?:mp4|webm|mp3|m4a|ogg|wav)$/.test(url.pathname)) return;
  if (request.headers.has('range')) return;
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
