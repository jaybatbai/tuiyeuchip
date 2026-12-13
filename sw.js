// =========================================================================
// SERVICE WORKER (PWA)
// - File của trang (html/css/js): ưu tiên mạng để luôn có bản mới,
//   mất mạng thì lấy bản đã lưu.
// - Thư viện CDN & font: lấy bản đã lưu cho nhanh, rồi cập nhật ngầm.
// - Dữ liệu Firebase (đăng nhập, Firestore) KHÔNG bao giờ được lưu lại.
// Đổi CACHE_VERSION mỗi khi muốn xoá toàn bộ bộ nhớ đệm cũ.
// =========================================================================
const CACHE_VERSION = "goc-nho-v6";

const APP_SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./core.js",
  "./features-notebook.js",
  "./features-memories.js",
  "./feature-music.js",
  "./feature-binder.js",
  "./feature-about-him.js",
  "./feature-book.js",
  "./feature-extras.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

const CDN_HOSTS = [
  "cdn.jsdelivr.net",
  "unpkg.com",
  "cdn.tailwindcss.com",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "www.gstatic.com"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Chỉ cache thư viện Firebase SDK, không đụng vào dữ liệu Firebase
  if (url.hostname === "www.gstatic.com" && !url.pathname.startsWith("/firebasejs/")) return;

  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(req));
  } else if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(staleWhileRevalidate(req));
  }
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE_VERSION);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    if (req.mode === "navigate") {
      const shell = await cache.match("./index.html");
      if (shell) return shell;
    }
    throw err;
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(req);
  const network = fetch(req)
    .then((res) => {
      if (res.ok || res.type === "opaque") cache.put(req, res.clone());
      return res;
    })
    .catch(() => cached);
  return cached || network;
}
