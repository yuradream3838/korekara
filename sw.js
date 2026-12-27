// オフラインでも開けるように、アプリ本体をキャッシュする
// ファイルを更新したら VERSION を上げる
const VERSION = "v2";
const CACHE = `korekara-${VERSION}`;
const ASSETS = [
  "./",
  "index.html",
  "css/style.css",
  "css/adventure.css",
  "js/shell.js",
  "js/app.js",
  "js/data.js",
  "js/adventure/app.js",
  "js/adventure/roles.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// ネットにつながっていれば最新を取り、だめならキャッシュを返す
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
