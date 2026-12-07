/**
 * 「药懂你（MedWise）」V10.0 PWA 离线缓存 Service Worker
 * 核心静态资产与 120 项全专科临床知识库本地缓存，支持医院诊室无网环境照常打开审方
 */
const CACHE_NAME = "medwise-v10-static-shell";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./assets/icon.svg",
  "./data/compliance-rules.js",
  "./data/knowledge-base.js",
  "./data/eval-benchmark.js",
  "./js/icons.js",
  "./js/engine.js",
  "./js/graph.js",
  "./js/charts.js",
  "./js/live-apis.js",
  "./js/app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // 外部实时权威 API（OpenFDA / ClinicalTrials.gov / 字体）不走离线核心壳拦截
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200) {
          const clone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return networkRes;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
  );
});
