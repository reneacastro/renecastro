// Acervo: sobe cifrado, abre com o código e fica guardado só neste aparelho.
const Acervo = (() => {
  const K = 'cifracoach-acervo'; let g = null, lista = [], idx = new Map();
  const chave = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const pronto = (m) => { lista = m.map((x) => ({ ...x, id: 'ac' + chave(x.t + x.a), b: chave(x.t) + ' ' + chave(x.a) })); idx = new Map(lista.map((x) => [x.id, x])); };
  try { g = JSON.parse(localStorage.getItem(K)); if (g) pronto(g.m); } catch {}
  const bin = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function abre(codigo) {
    codigo = codigo.toLowerCase().replace(/[^a-z0-9]/g, '');
    const p = await fetch('acervo.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw Error('rede'); return r.json(); });
    if (g?.v === p.v) return lista.length;
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(codigo), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bin(p.salt), iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bin(p.iv) }, k, bin(p.d));
    const m = JSON.parse(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
    g = { v: p.v, codigo, m }; pronto(m); try { localStorage.setItem(K, JSON.stringify(g)); } catch {}
    return m.length;
  }
  const renova = () => { if (g) abre(g.codigo).catch(() => {}); };
  // o índice é aberto: só nome, artista, estilo e nível, para a busca achar tudo mesmo antes de o aparelho ser liberado. Acordes nunca vão nele
  const KI = 'cifracoach-indice'; let ind = []; try { ind = JSON.parse(localStorage.getItem(KI)) || []; } catch {}
  const indice = () => fetch('indice.json', { cache: 'no-cache' }).then((r) => r.ok ? r.json() : null).then((l) => { if (!l) return false; const mudou = JSON.stringify(l) !== JSON.stringify(ind); ind = l; try { localStorage.setItem(KI, JSON.stringify(l)); } catch {} return mudou; }).catch(() => false);
  function pronta(id) { // trechos de pelo menos 8 trocas, sempre no fim de uma linha da cifra
    const x = idx.get(id); if (!x) return null;
    if (x.pr) return x.pr; const partes = []; let at = [];
    for (const l of x.c.split('|')) { at.push(...l.split(' ')); if (at.length >= 8) { partes.push(at); at = []; } }
    if (at.length) at.length < 4 && partes.length ? partes[partes.length - 1].push(...at) : partes.push(at);
    return (x.pr = { partes: partes.map((p, i) => ['Trecho ' + (i + 1), p.join(' '), 1]), ritmo: false, ok: !!x.ok, vs: x.y, s: x.s, c: x.cal, fontes: [x.f, x.ok].filter(Boolean).map((u) => [new URL(u).host.replace(/^www\./, ''), u]) });
  }
  return { abre, renova, indice, get nomes() { return ind.map((x) => ({ ...x, id: 'ac' + chave(x.t + x.a), b: chave(x.t) + ' ' + chave(x.a), preso: true })); }, pronta, chave, pega: (id) => idx.get(id), get lista() { return lista; }, get prontas() { return lista.filter((x) => x.l && x.s?.length); } };
})();
