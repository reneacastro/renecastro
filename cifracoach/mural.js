// Classificados do Cifra Coach: aulas, músicos e quem procura músico. Aqui ficam as contas, sem tela (as telas estão em mural-telas.js).
// O telefone nunca vai no anúncio: quem se interessa manda um pedido com o próprio WhatsApp, e só o dono do anúncio vê.
const Mural = (() => {
  const TIPOS = [['aula', 'Aulas', 'Dou aula'], ['toco', 'Músicos', 'Toco em festas e eventos'], ['procuro', 'Procuram músico', 'Procuro músico']], VALE = 90; // dias no ar
  const UFS = 'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' '), MODOS = [['p', 'Presencial'], ['o', 'On-line'], ['d', 'Presencial e on-line']];
  const limpo = (s) => String(s ?? '').normalize('NFC').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(), chave = (s) => limpo(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const contato = (s) => /https?:|www\.|\w\.(com|net|br|me|app|link)\b|@\w|(\d[\s().-]*){8,}/i.test(s);
  const tam = (s, a, b) => s.length >= a && s.length <= b;
  function erroAnuncio(o) { // devolve [campo, recado] ou null
    if (!tam(o.n, 2, 40)) return ['n', 'Diga seu nome artístico ou o do grupo.']; if (!tam(o.i, 2, 80)) return ['i', 'Diga os instrumentos.']; if (!tam(o.c, 2, 60)) return ['c', 'Diga a cidade.']; if (!UFS.includes(o.u)) return ['u', 'Escolha o estado.'];
    if (!tam(o.s, 20, 400)) return ['s', 'Conte um pouco mais: de 20 a 400 letras.']; if (o.v && o.v.length > 40) return ['v', 'Use até 40 letras no valor.'];
    for (const k of ['n', 'i', 'c', 's', 'v']) if (contato(o[k] || '')) return [k, 'Tire telefone, link e @. O contato chega pelo app.']; return null;
  }
  const anuncio = (f) => { const o = { n: limpo(f.n), i: limpo(f.i), c: limpo(f.c), u: f.u, m: f.m || 'p', s: limpo(f.s) }; if (limpo(f.v)) o.v = limpo(f.v); return o; };
  const fone = (s) => { let d = String(s ?? '').replace(/\D/g, '').replace(/^0+/, ''); if (/^55\d{10,11}$/.test(d)) d = d.slice(2); return /^[1-9]\d(9\d{8}|[2-5]\d{7})$/.test(d) ? '55' + d : ''; }; // DDD + número, com ou sem 55
  function erroPedido(o) { if (!tam(limpo(o.n), 2, 40)) return ['n', 'Diga seu nome.']; if (!fone(o.w)) return ['w', 'Confira o WhatsApp, com DDD.']; if (!tam(limpo(o.m), 5, 400)) return ['m', 'Escreva uma mensagem curta, até 400 letras.']; if (!o.ok) return ['ok', 'Marque para continuar.']; return null; }
  const zap = (w, t) => 'https://wa.me/' + String(w).replace(/\D/g, '') + '?text=' + encodeURIComponent(t);
  const noAr = (a, hoje = Date.now()) => !!a && hoje - a.em < VALE * 864e5, resta = (a, hoje = Date.now()) => Math.max(0, Math.ceil(VALE - (hoje - a.em) / 864e5));
  function lista(o, { t = '', q = '', m = '', uf = '' } = {}, hoje = Date.now()) {
    const l = []; for (const [u, x] of Object.entries(o || {})) for (const [k, a] of Object.entries(x || {})) if (TIPOS.some(([y]) => y === k) && noAr(a, hoje)) l.push({ ...a, uid: u, t: k }); const p = chave(q).split(' ').filter(Boolean);
    return l.filter((a) => (!t || a.t === t) && (!uf || a.u === uf) && (!m || a.m === 'd' || a.m === m) && p.every((w) => chave([a.n, a.c, a.u, a.i, a.s].join(' ')).includes(w))).sort((a, b) => b.em - a.em);
  }
  function resumo(D, sem, hoje) { // o que o professor vê: nada além do treino
    const g = D.jogo || {}, dias = Object.keys(g.d || {}).sort().slice(-7), notas = Object.entries(D.notas || {}).map(([id, l]) => { const i = l.filter((x) => x.t); return i.length ? { id, n: Math.max(...i.map((x) => x.n)), d: i.at(-1).d, q: i.length } : null; }).filter(Boolean).sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 8);
    const aulas = Object.entries(D.trilha || {}).map(([id, o]) => { const f = Object.entries(o).filter(([k]) => k !== '$'); return { id, p: Math.round(o.$ || 0), ok: f.filter(([, v]) => v?.ok).length }; }).filter((x) => x.ok).slice(-12);
    return { xp: sem, seq: g.seq || 0, ult: g.ult || '', min: Math.round(dias.filter((d) => (Date.parse(hoje) - Date.parse(d)) / 864e5 < 7).reduce((a, d) => a + (g.d[d].seg || 0), 0) / 60), notas, aulas };
  }
  function leResumo(j) { try { const r = JSON.parse(j), n = (x) => Number.isFinite(+x) ? +x : 0; return { xp: n(r.xp), seq: n(r.seq), min: n(r.min), ult: /^\d{4}-\d\d-\d\d$/.test(r.ult) ? r.ult : '', notas: (Array.isArray(r.notas) ? r.notas : []).slice(0, 8).map((x) => ({ id: String(x.id), n: n(x.n), q: n(x.q) })), aulas: (Array.isArray(r.aulas) ? r.aulas : []).slice(0, 12).map((x) => ({ id: String(x.id), p: n(x.p), ok: n(x.ok) })) }; } catch { return null; } } // vem de outro aparelho: só passa o esperado
  const juntaPedidos = (a = {}, b = {}) => { const r = { ...b }; for (const [k, v] of Object.entries(a)) if (!r[k] || (v.q || 0) >= (r[k].q || 0)) r[k] = v; return r; };
  return { TIPOS, UFS, MODOS, VALE, limpo, chave, contato, erroAnuncio, anuncio, fone, erroPedido, zap, noAr, resta, lista, resumo, leResumo, juntaPedidos };
})();
if (typeof module !== 'undefined') module.exports = Mural;
