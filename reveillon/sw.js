/* Abre sem internet (mercado sem sinal). Sempre tenta a rede primeiro, para nunca servir versão velha com sinal. */
var CACHE = 'reveillon-compras-23';
var FOTOS = ['carla', 'guilherme', 'gustavo', 'heloize', 'marcelo', 'natalia', 'rene', 'tassiane', 'tato', 'valquiria'].map(function (s) { return 'fotos/' + s + '.jpg'; });
var BASE = ['./', 'app.css?v=23', 'dados.js?v=23', 'banco.js?v=23', 'app.js?v=23', 'contas.js?v=23', 'mais.js?v=23', 'festa.js?v=23', 'icone.svg'].concat(FOTOS);
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(BASE.map(function (u) { return new Request(u, { cache: 'reload' }); })); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    var velhos = k.filter(function (n) { return n.indexOf('reveillon-compras-') === 0 && n !== CACHE; });
    // até a 18, o app não sabia se atualizar: quem o trocou aqui também recarrega a página aberta
    var antiga = velhos.some(function (n) { return +n.split('-').pop() < 19; });
    return Promise.all(velhos.map(function (n) { return caches.delete(n); })).then(function () { return self.clients.claim(); }).then(function () { return antiga ? self.clients.matchAll({ type: 'window' }) : []; }).then(function (l) {
      // sem esperar o resultado: a página nova só carrega depois que esta etapa termina
      l.forEach(function (c) { c.navigate(c.url.split('#')[0]).catch(function () {}); });
    });
  }));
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
  if (u.origin !== location.origin || u.searchParams.has('conferir')) return;   // conferir a versão: só vale a resposta do site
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
