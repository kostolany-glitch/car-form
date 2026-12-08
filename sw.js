/**
 * 檔案名稱：sw.js
 * 功能說明：PWA Service Worker 離線快取與版本管理腳本，採用網路優先策略確保每次開啟皆能取得 GitHub 最新版程式，無網路時自動切換本機快取（含自製圖示快取）
 */

const CACHE_NAME = "formgo-v4";
const ASSETS = [
  "./",
  "./index.html",
  "./config.js",
  "./i18n.js",
  "./share-utils.js",
  "./fetcher.js",
  "./parser.js",
  "./app.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

// 安裝時快取核心靜態檔案並立即接管
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

// 啟動時自動清除舊版本快取
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// 網路優先策略：優先抓取最新檔案並更新快取，離線時才回傳舊快取
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || e.request.url.includes("script.google.com")) return;

  e.respondWith(
    fetch(e.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, responseClone));
        }
        return networkResponse;
      })
      .catch(() => caches.match(e.request))
  );
});
