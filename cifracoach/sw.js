// Funciona sem internet: tenta a rede e cai na cópia guardada.
const C = 'cifracoach-11', A = ['./', 'estilo.css', 'musica.js', 'musicas.js', 'som.js', 'video.js', 'nota.js', 'sinc.js', 'gravacao.js', 'pista.js', 'acervo.js', 'app.js', 'manifest.webmanifest', 'banjo.jpg', 'mao.jpg', 'icone-180.png', 'icone-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(A)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('cifracoach-') && x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith('http') || /youtube/.test(new URL(e.request.url).host)) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || Response.error())));
});
