// Service worker do app Rotinas.
// Guarda a moldura do app e os relatórios CIFRADOS (os mesmos arquivos do site) para ler sem internet,
// e mostra os avisos de relatório novo que o Mac manda ao publicar.
const VERSAO = 'rotinas-app-v1';
const DADOS = 'rotinas-dados', FONTES = 'rotinas-fontes', META = 'rotinas-meta';
const BASE = new URL('./', self.location).href;
const MOLDURA = ['./', 'manifest.webmanifest', 'icone.svg', 'icone-180.png', 'icone-192.png', 'icone-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(MOLDURA)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('rotinas-app-') && k !== VERSAO) await caches.delete(k);
    await self.clients.claim();
  })());
});

const semBusca = (url) => { const u = new URL(url); u.search = ''; u.hash = ''; return u.href; };

async function redePrimeiro(req, cache, chave) {
  try {
    const r = await fetch(req);
    if (r.ok) (await caches.open(cache)).put(chave, r.clone());
    return r;
  } catch (err) {
    const c = await caches.match(chave);
    if (!c) throw err;
    // avisa o app que esta resposta é a cópia guardada (sem internet ou sinal ruim)
    const h = new Headers(c.headers); h.set('x-rotinas-guardado', '1');
    return new Response(c.body, { status: c.status, statusText: c.statusText, headers: h });
  }
}
async function guardadoPrimeiro(req, cache, chave) {
  const c = await caches.match(chave);
  if (c) return c;
  const r = await fetch(req);
  if (r.ok) (await caches.open(cache)).put(chave, r.clone());
  return r;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.href.startsWith(BASE)) {
    const rel = url.pathname.slice(new URL(BASE).pathname.length);
    if (req.mode === 'navigate' || rel === '' || rel === 'index.html') {
      e.respondWith(redePrimeiro(req, VERSAO, BASE).catch(() => caches.match(BASE)));
    } else if (rel.startsWith('r/')) {
      e.respondWith(guardadoPrimeiro(req, DADOS, semBusca(req.url)));
    } else if (rel === 'chave.json' || rel === 'manifesto.json') {
      e.respondWith(redePrimeiro(req, DADOS, semBusca(req.url)));
    } else if (MOLDURA.includes(rel)) {
      e.respondWith(redePrimeiro(req, VERSAO, url.href));
    }
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(guardadoPrimeiro(req, FONTES, req.url).catch(() => new Response('', { status: 504 })));
  }
});

// contador do ícone: o app manda o número de não lidos; cada aviso soma 1 até o app abrir de novo
async function lerContador() { const r = await caches.match('/__contador'); return r ? Number(await r.text()) || 0 : 0; }
async function gravarContador(n) { await (await caches.open(META)).put('/__contador', new Response(String(n))); }

self.addEventListener('message', (e) => {
  const m = e.data || {};
  if (m.tipo === 'manter') {
    e.waitUntil((async () => {
      const manter = new Set(m.arquivos.map((a) => new URL(a, BASE).href));
      const c = await caches.open(DADOS);
      for (const req of await c.keys()) if (req.url.startsWith(BASE + 'r/') && !manter.has(req.url)) await c.delete(req);
    })());
  } else if (m.tipo === 'contador') {
    e.waitUntil(gravarContador(m.n || 0));
  }
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { corpo: e.data && e.data.text() }; }
  e.waitUntil((async () => {
    await self.registration.showNotification(d.titulo || 'Relatório novo', {
      body: d.corpo || 'Saiu um relatório novo nas Rotinas.',
      tag: d.id || 'rotinas', data: { id: d.id || '' }, icon: 'icone-192.png', badge: 'icone-192.png',
    });
    const n = (await lerContador()) + 1;
    await gravarContador(n);
    try { await self.navigator.setAppBadge(n); } catch {}
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const alvo = BASE + (e.notification.data && e.notification.data.id ? '#' + e.notification.data.id : '');
  e.waitUntil((async () => {
    const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const j of janelas) {
      if (j.url.startsWith(BASE)) { await j.focus(); try { await j.navigate(alvo); } catch {} return; }
    }
    await self.clients.openWindow(alvo);
  })());
});
