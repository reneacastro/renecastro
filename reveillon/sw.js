/* Abre sem internet (mercado sem sinal). Sempre tenta a rede primeiro, para nunca servir versão velha com sinal. */
var CACHE = 'reveillon-compras-19';
var FOTOS = ['carla', 'guilherme', 'gustavo', 'heloize', 'marcelo', 'natalia', 'rene', 'tassiane', 'tato', 'valquiria'].map(function (s) { return 'fotos/' + s + '.jpg'; });
var BASE = ['./', 'app.css?v=19', 'dados.js?v=19', 'banco.js?v=19', 'app.js?v=19', 'contas.js?v=19', 'mais.js?v=19', 'festa.js?v=19', 'icone.svg'].concat(FOTOS);
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(BASE.map(function (u) { return new Request(u, { cache: 'reload' }); })); })); });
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
  // o servidor manda guardar por 10 minutos; a página em si sempre confere se mudou
  var pagina = e.request.mode === 'navigate';
  var rede = fetch(e.request, pagina ? { cache: 'no-cache' } : {}).then(function (r) {
    if (r.ok) { var c = r.clone(); e.waitUntil(caches.open(CACHE).then(function (x) { return x.put(e.request, c); })); }
    return r;
  });
  function guardado() { return caches.match(e.request, { ignoreSearch: pagina }); }
  // sinal ruim: depois de 4 segundos abre com o que está guardado
  var espera = new Promise(function (ok) { setTimeout(function () { guardado().then(function (r) { if (r) ok(r); }); }, 4000); });
  e.respondWith(Promise.race([rede, espera]).catch(function () { return guardado().then(function (r) { return r || Response.error(); }); }));
});
