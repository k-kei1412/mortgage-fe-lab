/*
 * Service Worker：オフライン対応
 * - ネット接続があるときは常に最新のファイルを取得し、キャッシュも更新する（ネットワーク優先）
 * - オフラインのときはキャッシュから表示する
 * 問題やコードを更新したら CACHE_VERSION を上げると、古いキャッシュが削除される。
 */
const CACHE_VERSION = 'mbq-v7';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './questions.js',
  './study.js',
  './figures.js',
  './exam-fe.js',
  './exam-fe-a2.js',
  './exam-fe-a3.js',
  './exam-fe-b2.js',
  './exam-fe-study2.js',
  './exam-fe-kit.js',
  './exam-fe-a4.js',
  './exam-fe-a5.js',
  './exam-fe-a6.js',
  './exam-fe-a7.js',
  './exam-fe-a8.js',
  './exam-fe-b3.js',
  './exam-fe-b4.js',
  './exam-fe-b5.js',
  './exam-fe-a9.js',
  './exam-fe-study3.js',
  './exam-zaimu3.js',
  './exam-zaimu3-2.js',
  './exam-zaimu3-study2.js',
  './exam-zaimu3-3.js',
  './exam-zaimu3-4.js',
  './exam-zaimu3-study3.js',
  './exam-homu3.js',
  './exam-homu3-2.js',
  './exam-homu3-study2.js',
  './exam-homu3-3.js',
  './exam-homu3-4.js',
  './exam-homu3-5.js',
  './exam-section-quiz.js',
  './hints-general.js',
  './hints-fe-1.js',
  './hints-fe-2.js',
  './hints-fe-3.js',
  './hints-fe-4.js',
  './hints-fe-5.js',
  './hints-zm-1.js',
  './hints-zm-2.js',
  './hints-hm-1.js',
  './hints-hm-2.js',
  './exam-homu3-study3.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html')))
  );
});
