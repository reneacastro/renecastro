// Funciona sem internet: tenta a rede e cai na cópia guardada.
const C = 'cifracoach-2026.12.30-1213', A = ['./', 'estilo.css', 'musica.js', 'musicas.js', 'escuta.js', 'som.js', 'video.js', 'nota.js', 'trilha.js', 'batida.js', 'capas.js', 'capas/seducao.webp', 'capas/rosas.webp', 'capas/cilada.webp', 'capas/amar.webp', 'capas/aprendi.webp', 'capas/faixa.webp', 'capas/gamei.webp', 'capas/destino.webp', 'capas/leva.webp', 'capas/oz.webp', 'capas/sentimento.webp', 'cabeca.webp', 'pista.js', 'letra.js', 'acervo.js', 'indice.json', 'palavras.json', 'app.js', 'manifest.webmanifest', 'banjo.jpg', 'mao.jpg', 'icone-180.png', 'icone-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(A.map((x) => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('cifracoach-') && x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.url.includes('versao.json')) return; // sempre direto da rede
  if (e.request.method !== 'GET' || !e.request.url.startsWith('http') || /youtube/.test(new URL(e.request.url).host)) return;
  if (e.request.url.includes('/cifracoach/maos/')) { e.respondWith(caches.open('maos-1.5.0').then((c) => c.match(e.request).then((g) => g || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; })))); return; } // 22 MB da câmera: baixam uma vez só, não a cada versão do app
  const meu = e.request.url.startsWith(self.location.origin), pede = meu && e.request.mode !== 'navigate' ? new Request(e.request, { cache: 'no-cache' }) : e.request; // pergunta ao servidor se mudou, sem esperar os 10 minutos do cache
  e.respondWith(fetch(meu && e.request.mode === 'navigate' ? e.request.url : pede, meu ? { cache: 'no-cache' } : undefined).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || Response.error())));
});
