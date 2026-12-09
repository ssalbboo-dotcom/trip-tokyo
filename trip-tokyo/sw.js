// 도쿄 여행 오프라인 캐시: 앱 화면은 인터넷이 약해도 열리게, 일정 데이터는 Firebase가 따로 저장해요.
// 나트랑 앱과 같은 주소(github.io)를 쓰니까, 지울 때는 도쿄 것(tk-)만 지워요.
const V = "tk-v1";
const SHELL = ["./", "index.html", "firebase-config.js", "manifest.webmanifest", "img/icon-192.png", "img/icon-512.png"];
const CDN = /^https:\/\/(www\.gstatic\.com\/firebasejs\/|unpkg\.com\/leaflet@|fonts\.(googleapis|gstatic)\.com\/)/;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("tk-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  const same = u.origin === location.origin;
  if (same) {
    if (!u.pathname.startsWith(new URL("./", self.registration.scope).pathname)) return;
    // 우리 파일: 인터넷이 되면 최신본, 안 되면 저장해 둔 것
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match("index.html"))));
  } else if (CDN.test(r.url)) {
    // 라이브러리·글꼴: 저장해 둔 것을 먼저 쓰고 뒤에서 새로 받아 둠
    e.respondWith(caches.match(r).then(m => {
      const net = fetch(r).then(res => { if (res.ok || res.type === "opaque") { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; }).catch(() => m);
      return m || net;
    }));
  }
});
