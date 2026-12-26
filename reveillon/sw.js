/* Abre sem internet (mercado sem sinal). Sempre tenta a rede primeiro, para nunca servir versão velha com sinal. */
var CACHE = 'reveillon-compras-18';
var FOTOS = ['carla', 'guilherme', 'gustavo', 'heloize', 'marcelo', 'natalia', 'rene', 'tassiane', 'tato', 'valquiria'].map(function (s) { return 'fotos/' + s + '.jpg'; });
var BASE = ['./', 'app.css?v=18', 'dados.js?v=18', 'banco.js?v=18', 'app.js?v=18', 'contas.js?v=18', 'mais.js?v=18', 'festa.js?v=18', 'icone.svg'].concat(FOTOS);
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(BASE); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (n) { return n.indexOf('reveillon-compras-') === 0 && n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {   // a letra não muda: guarda e reaproveita
    e.respondWith(caches.match(e.request).then(function (r) {
      return r || fetch(e.request).then(function (n) { if (n.ok) { var c = n.clone(); e.waitUntil(caches.open(CACHE).then(function (x) { return x.put(e.request, c); })); } return n; });
    }));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) { var c = r.clone(); e.waitUntil(caches.open(CACHE).then(function (x) { return x.put(e.request, c); })); }
    return r;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(function (r) { return r || Response.error(); });
  }));
});
