// Telas do Cifra Coach. Músicas e ajustes ficam só neste aparelho (localStorage).
{
const M = Musica, $ = (s, p = document) => p.querySelector(s), app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- dados ----------
const CHAVE = 'cifracoach';
const D = { flip: false, facil: true, vel: 0.75, feito: {}, hist: {}, partes: {}, duvida: {}, sabe: { '7:M': 9 }, dias: {}, notas: {}, canhoto: false, grande: false, semMic: false, instr: 'banjo', nivel: 0, musicas: [
  { id: 'jogo', titulo: 'Jogo de sedução', artista: 'Grupo Revelação', texto: '' },
  { id: 'coracao', titulo: 'Coração radiante', artista: 'Grupo Revelação', texto: '' },
  { id: 'conselho', titulo: 'Conselho', artista: 'Almir Guineto', texto: '' }] };
try { Object.assign(D, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch {}
const salva = () => { try { localStorage.setItem(CHAVE, JSON.stringify(D)); } catch { avisa('Não consegui guardar neste aparelho.'); } };
const CURSO = { samba2: ['Samba de duas posições', 'G G D7 D7 G G D7 D7 G'], samba3: ['Samba de três posições', 'G C D7 G G C D7 G'] };
const achada = (id) => { const d = D.musicas.find((x) => x.id === id), a = !d && Acervo.pega(id); return d || (a ? { id, titulo: a.t, artista: a.a, texto: '', solta: true } : null); };
const dona = (id) => { let m = D.musicas.find((x) => x.id === id); if (!m) { const a = achada(id); if (!a) return null; delete a.solta; D.musicas.unshift(m = a); salva(); } return m; };
function musica(id, tomFixo) {
  const c = CURSO[id], m = c ? { id, titulo: c[0], texto: c[1], curso: true } : achada(id);
  if (!m) return null;
  const pronta = !m.texto && !c && (Prontas[id] || Acervo.pronta(id)) || null;
  const bruto = pronta ? pronta.partes.flatMap(([n, seq, vezes]) => Array.from({ length: vezes }, (_, v) => seq.split(' ').map((x) => { const [a, b] = x.split(':'); return { ac: M.lerAcorde(a), secao: n + (vezes > 1 ? ' · ' + (v + 1) + 'ª vez' : ''), parte: n, linha: '', bar: +(b || 1) }; })).flat()) : M.lerCifra(m.texto || ''), facil = !c && D.facil;
  const tom = c ? 0 : tomFixo ?? m.tom ?? M.tomFacil(bruto, facil);
  const ev = bruto.map((e) => ({ ...e, pos: M.posicao(M.transpoe(facil ? M.simplifica(e.ac) : e.ac, tom)) })).filter((e) => e.pos);
  let ps = 0, conta = 0;
  ev.forEach((e, i) => { // sem seções na cifra: blocos de até 8 trocas
    const ant = ev[i - 1], temSec = bruto.some((x) => x.secao);
    if (i && (temSec ? (e.parte ?? e.secao) !== (ant.parte ?? ant.secao) : conta >= 8 && e.linha !== ant.linha)) { ps++; conta = 0; }
    e.p = ps; conta++; e.dur = PULSO * 8 * (e.bar || 1);
  });
  if (pronta || c) { // sem letra: mostra o caminho das posições, com a atual em destaque
    for (let i = 0; i < ev.length;) { let k = i; while (ev[k] && ev[k].secao === ev[i].secao && k - i < 4) k++; const g = ev.slice(i, k), t = g.map((e) => e.pos.nome).join('  ·  '); let de = 0; g.forEach((e) => { e.linha = t; e.de = de; e.ate = de + e.pos.nome.length; de = e.ate + 5; }); i = k; }
  }
  const partes = Array.from({ length: ev.length ? ps + 1 : 0 }, (_, n) => { const l = ev.filter((e) => e.p === n); return { nome: l[0].parte || l[0].secao || 'Parte ' + (n + 1), ev: l }; });
  const pos = [...new Map(ev.map((e) => [e.pos.id, e.pos])).values()], pares = new Map();
  ev.forEach((e, i) => { const n = ev[i + 1]; if (n && n.pos.id !== e.pos.id) pares.set(e.pos.id + '>' + n.pos.id, [e.pos, n.pos]); });
  return { ...m, m, pronta, partes, ev, pos, tom, original: tom === 0, pares: [...pares.values()] };
}
const PULSO = 60 / 72 / 4;
const P = (s) => M.posicao(M.lerAcorde(s));
const BASICAS = ['D7', 'C', 'E7', 'Am', 'G7', 'Em'].map(P);
const PARES = [['G', 'D7'], ['C', 'D7'], ['G', 'C'], ['E7', 'Am']].map((x) => x.map(P));

// ---------- avisos e microfone ----------
let tAviso;
function avisa(t) { const a = $('#aviso'); a.textContent = t; a.className = 'on'; clearTimeout(tAviso); tAviso = setTimeout(() => (a.className = ''), 5000); }
let micNegado = false;
async function ligaMic() {
  try { await Som.liga(); micNegado = false; D.mic = true; salva(); return true; } catch (e) {
    micNegado = true;
    avisa(e.name === 'NotFoundError' ? 'Não achei microfone neste aparelho.' : 'O microfone está bloqueado. Libere nos ajustes do navegador para este site. Dá para tocar sem valer nota.');
    return false;
  }
}
let picoAntes = 0, ruido = 0.004;
const limiar = () => Math.max(0.0015, Math.min(0.03, ruido * 4));
function ataque() { // detecta uma palhetada nova, acima do barulho do lugar
  const n = Som.nivel(); if (n > 0) ruido = n < ruido ? ruido + (n - ruido) * 0.2 : Math.min(0.01, ruido * 1.0008);
  const novo = n > limiar() && n > picoAntes * 1.5;
  picoAntes = Math.max(n, picoAntes * 0.93);
  return { n, novo };
}

// ---------- desenho do braço ----------
const janela = (...ps) => { const a = ps.filter(Boolean).flatMap((p) => p.f.filter(Boolean)), max = Math.max(0, ...a); const base = max <= 4 ? 0 : Math.min(...a) - 1; return { base, n: Math.max(4, max - base) }; };
const linha = (i) => (D.flip ? i : 3 - i); // i: 0 = corda 4
const lado = (x) => D.canhoto ? 100 - x : x; // canhoto: braço espelhado
const ponto = (p, i, j) => ({ x: lado(11 + (89 / j.n) * (p.f[i] - j.base) - (89 / j.n) * 0.42), y: linha(i) });
const falaPos = (p) => p.d.some(Boolean) ? dedos(p).map((n) => 'dedo ' + n + ' na casa ' + ondeEsta(p, n)[0].casa + ', corda ' + ondeEsta(p, n).map((o) => o.corda).join(' e ')).join('; ') : 'cordas soltas';
const dedos = (p) => [...new Set(p.d.filter(Boolean))].sort();
const ondeEsta = (p, n) => p.d.map((d, i) => d === n ? { casa: p.f[i], corda: 4 - i, i } : null).filter(Boolean);
function braco(p, o = {}) {
  const j = o.j || janela(p, o.prox), mini = o.mini, H = o.H || 198, y = (r) => mini ? 15 + 25 * r : (H - 14) * 0.13 + 6 + (H - 14) * 0.25 * r;
  let h = `<div class="braco${D.canhoto ? ' canhoto' : ''}" ${o.H ? `style="height:${H}px;--d:${Math.round((H - 14) * 0.235)}px"` : ''} role="img" aria-label="${esc(p.nome + ': ' + falaPos(p))}">` + (mini ? '' : '<i class="nut"></i>') + Array.from({ length: j.n }, (_, k) => [3, 5, 7, 10].includes(j.base + k + 1) ? `<i class="marca" style="left:${lado(11 + 89 / j.n * (k + 0.5))}%;top:${(y(1) + y(2)) / 2}px"></i>` : '').join('');
  for (let k = 0; k <= j.n; k++) h += `<i class="traste${k || j.base ? '' : ' pest'}" style="left:calc(${lado(11 + 89 / j.n * k)}% - ${k ? D.canhoto ? 0 : 4 : D.canhoto ? 9 : 0}px)"></i>`;
  for (let r = 0; r < 4; r++) h += `<i class="corda ${dedos(p).length ? '' : 'solta'}" style="top:${y(r) - 1}px;height:${mini ? 1.5 : 2 + (D.flip ? 3 - r : r) * 0.6}px"></i>` + (mini ? '' : `<span class="num" style="top:${y(r) - 13}px">${D.flip ? 4 - r : r + 1}</span>`);
  const por = (q, cls, filtro) => {
    let s = '';
    if (q.pestana && filtro(1)) { const l = ondeEsta(q, 1).map((a) => linha(a.i)), a = Math.min(...l), b = Math.max(...l), pt = ponto(q, ondeEsta(q, 1)[0].i, j), m = mini ? 13 : o.H ? (H - 14) * 0.118 : 22; if (!cls) s += `<div class="barra" style="left:${pt.x}%;top:${y(a) - m}px;height:${y(b) - y(a) + 2 * m}px"></div>`; }
    q.d.forEach((d, i) => { if (d && filtro(d, i)) { const a = ponto(q, i, j); s += `<div class="dedo d${d} ${cls}" style="left:${a.x}%;top:${y(a.y)}px">${d}</div>`; } });
    return s;
  };
  h += por(p, '', (d) => o.ate == null || d <= o.ate);
  if (o.prox) h += por(o.prox, 'vai', (d, i) => i === undefined || !(p.d[i] === d && p.f[i] === o.prox.f[i]));
  h += '</div>';
  if (!mini) h += `<div class="casas" style="grid-template-columns:repeat(${j.n},1fr)">` + Array.from({ length: j.n }, (_, k) => `<span>casa ${j.base + k + 1}</span>`).join('') + '</div>';
  return `<div class="${o.anda ? 'anda ' : ''}${D.canhoto ? 'canhoto' : ''}">${h}</div>`;
}
function mov(a, b) {
  return [1, 2, 3, 4].map((n) => {
    const p = ondeEsta(a, n), q = ondeEsta(b, n);
    if (!p.length && !q.length) return null;
    const cs = q.map((x) => x.corda).join(' e '), igual = p.length === q.length && p.every((x, k) => x.casa === q[k].casa && x.corda === q[k].corda), pl = q.length > 1;
    if (!q.length) return { n, curto: 'tira', longo: `Tire o dedo ${n}.` };
    if (igual) return { n, curto: 'fica', longo: `O dedo ${n} fica parado. Ele guia a mão.` };
    const onde = pl ? `deitado na casa ${q[0].casa}, cordas ${cs}` : `na casa ${q[0].casa}, corda ${cs}`;
    if (!p.length) return { n, curto: `casa ${q[0].casa}<br>corda ${cs}`, longo: `Ponha o dedo ${n} ${onde}.` };
    if (!pl && p.length === 1 && p[0].corda === q[0].corda) return { n, curto: `escorrega<br>casa ${q[0].casa}`, longo: `Escorregue o dedo ${n} para a casa ${q[0].casa}, na mesma corda.` };
    return { n, curto: `casa ${q[0].casa}<br>corda ${cs}`, longo: `Leve o dedo ${n} para a casa ${q[0].casa}, corda ${cs}.` };
  }).filter(Boolean);
}
const semDedo = (p) => dedos(p).length ? '' : '<span class="solto">cordas soltas</span>';
const bola = (n) => `<span class="bola d${n}">${n}</span>`;
const movs = (a, b) => mov(a, b).map((m) => `<div>${bola(m.n)}<span>${m.curto}</span></div>`).join('') || '<div>Nada muda</div>';
const mao = (w) => { // números nas pontas dos dedos; quem é canhoto usa a outra mão, espelhada
  const e = D.canhoto, d = Math.max(24, w * 0.17);
  return `<div class="mao" style="width:${w}px;height:${w * 1.286}px" role="img" aria-label="Mão ${e ? 'direita' : 'esquerda'}: 1 indicador, 2 médio, 3 anelar, 4 mindinho"><img src="mao.jpg" alt="" ${e ? 'style="transform:scaleX(-1)"' : ''}>${[[1, 38.3, 14.8], [2, 56.4, 8.6], [3, 73.3, 14], [4, 88, 27]].map(([n, x, y]) => `<span class="dedo d${n}" style="--d:${d}px;left:${e ? 100 - x : x}%;top:${y}%">${n}</span>`).join('')}</div>`; };
const topo = (volta, t) => `<div class="topo"><a href="#${volta}" aria-label="Voltar"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M15 5l-7 7 7 7"/></svg></a><span>${esc(t)}</span></div>`;
const chip = (t, on, a) => `<button data-a="${a}" aria-pressed="${on}">${esc(t)}</button>`;
const ouvido = (t) => `<div class="ouvido" id="ouvido"><span class="nivel"><i id="nivel"></i></span><span id="ouvi">${t}</span></div>`;
const mostraNivel = (n) => { const e = $('#nivel'); if (e) e.style.transform = `scaleY(${Math.min(1, Math.sqrt(n / limiar()) / 5)})`; };
const poe = (id, t) => { const e = $(id); if (e && e.textContent !== t) e.textContent = t; };

// ---------- telas ----------
let S = {}, rota = [], quadro = null;
const T = {}, Q = {};
const ICO = { hoje: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>', musicas: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', aulas: '<path d="M4 5h7a2 2 0 012 2v13a2 2 0 00-2-2H4zM20 5h-5a2 2 0 00-2 2"/><path d="M20 5v13h-5a2 2 0 00-2 2"/>', afinador: '<path d="M12 21v-7M6 3v6a6 6 0 0012 0V3"/>' };
const abas = (qual) => `<nav class="abas" aria-label="Principal">${[['hoje', '', 'Hoje'], ['musicas', 'musicas', 'Músicas'], ['aulas', 'aulas', 'Aulas'], ['afinador', 'afinador', 'Afinador']].map(([k, h, t]) => `<a href="#${h}" ${k === qual ? 'aria-current="page"' : ''}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICO[k]}</svg>${t}</a>`).join('')}</nav>`;
const arte = () => '<img class="arte" src="banjo.jpg" alt="" width="1037" height="1300">';
const NIVEL = ['', 'Fácil', 'Média', 'Difícil'];
const disco = (n, v) => `<span class="disco v${v}">${n}</span>`;
const nivelDe = (id) => { const a = Acervo.pega(id); if (a) return a.n; const m = musica(id); return m.pos.length <= 6 ? 1 : m.pos.length <= 9 ? 2 : 3; };
const linhaMusica = (id, t, a, n, v, extra) => `<a href="#musica-${esc(id)}">${n ? disco(n, v) : '<span class="disco v2">+</span>'}<span class="cresce"><b>${esc(t || 'Sem nome')}</b><small>${esc([a, extra || (n ? NIVEL[v].toLowerCase() + ', ' + n + ' posições' : 'colar a cifra')].filter(Boolean).join(' · '))}</small></span></a>`;
const minhaLinha = (m) => { const x = musica(m.id); return linhaMusica(m.id, m.titulo, m.artista, x.pos.length, x.pos.length ? nivelDe(m.id) : 0, recorde(m.id) != null && 'melhor nota ' + virg(recorde(m.id))); };
const virg = (n) => String(n).replace('.', ',');
const sei = (id) => (D.sabe[id] || 0) >= 4;
const seqIds = (x) => x.ids ??= (() => { const v = new Map(); for (const c of new Set(x.c.split(/[ |]/))) { const p = M.posicao(M.transpoe(M.simplifica(M.lerAcorde(c)), x.tom)); if (p) v.set(p.id, p); } return v; })();
function proximaPosicao() { // qual posição nova abre mais músicas
  const c = new Map(); let abertas = 0;
  for (const x of Acervo.lista) { const f = [...seqIds(x).values()].filter((p) => !sei(p.id)); if (!f.length) abertas++; f.forEach((p) => { const o = c.get(p.id) || { p, ja: 0, em: 0 }; o.em++; if (f.length === 1) o.ja++; c.set(p.id, o); }); }
  const l = [...c.values()].sort((a, b) => b.ja - a.ja || b.em - a.em); return { abertas, m: l[0] };
}
T.inicio = () => {
  if (!D.visto) return T.bemvindo();
  const comecou = D.feito.trocar || D.feito['tocar-samba2'], h = comecou ? planoHoje() : null, n = h ? h.l.length : AULAS.length, passos = AULAS, feitas = h ? h.l.filter((x) => h.h.ok[x[0]]).length : passos.filter(([k]) => D.feito[k]).length;
  const prox = passos.find(([k]) => !D.feito[k]) || passos[0], u = D.ultima && achada(D.ultima), dias = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; }), pp = comecou && Acervo.lista.length ? proximaPosicao() : null;
  return `<div class="capa">${arte()}<a class="eng" href="#ajustes" aria-label="Ajustes"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg></a><h1 style="max-width:330px">${h ? (feitas === n ? 'Hoje você mandou bem' : 'Hoje tem samba') : esc(prox[1])}</h1><div class="etapas" role="img" aria-label="${feitas} de ${n} etapas feitas">${Array.from({ length: n }, (_, i) => `<i class="${i < feitas ? 'ok' : ''}"></i>`).join('')}</div><a class="b pri" href="#${h ? 'hoje' : prox[0]}">${feitas ? feitas === n ? 'Ver o treino' : 'Continuar' : 'Bora tocar'}</a></div>
  <div class="corpo" style="padding-top:20px"><div class="semana" role="img" aria-label="Treinos nos últimos sete dias: ${dias.filter((d) => D.dias[d.toLocaleDateString('sv')]).length}">${dias.map((d) => { const ok = D.dias[d.toLocaleDateString('sv')]; return `<span><i class="${ok ? 'ok' : ''}">${ok ? '✓' : d.getDate()}</i>${['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d.getDay()]}</span>`; }).join('')}</div>
  ${pp?.m ? `<div class="dica"><h2>${pp.m.ja ? 'Só falta ' + pp.m.p.nome + ' para você tocar mais ' + pp.m.ja + (pp.m.ja > 1 ? ' músicas' : ' música') : pp.m.p.nome + ' está em ' + pp.m.em + ' músicas. Vamos?'}</h2><p>${pp.abertas ? 'Você já tem ' + pp.abertas + (pp.abertas > 1 ? ' músicas' : ' música') + ' na mão. Vem mais por aí.' : 'Uma posição nova, muito samba pela frente.'}</p><button class="b" data-a="aprende:${pp.m.p.id}">Aprender ${pp.m.p.nome}</button></div>` : ''}
  <h2>${u ? 'De onde você parou' : 'Escolha seu samba'}</h2><nav class="trilha">${(u ? [u, ...D.musicas.filter((m) => m.id !== u.id)] : D.musicas).slice(0, 3).map(minhaLinha).join('')}</nav><a class="b sec" href="#musicas">${Acervo.lista.length ? 'Abrir as ' + totalMusicas() + ' músicas' : 'Ver todas as músicas'}</a></div>${abas('hoje')}`;
};
const AULAS = [['mao', 'Conheça seu novo parceiro', 'Dedos, casas e cordas'], ['afinador', 'Deixe o banjo no ponto', 'Afinado, tudo soa melhor'], ['montar', 'Seu primeiro acorde', 'Um dedo de cada vez'], ['trocar', 'Troque sem travar', 'O segredo de quem toca solto'], ['tocar-samba2', 'Seu primeiro samba', 'Duas posições e ele sai'], ['tocar-samba3', 'Três acordes, muito samba', 'Sol, Dó e Ré 7']];
T.aulas = () => `<div class="corpo" style="padding-top:calc(24px + env(safe-area-inset-top))"><h1>Do zero à roda</h1><nav class="trilha">${AULAS.map(([k, t, x], i) => `<a href="#${k}"><span class="n ${D.feito[k] ? 'feito' : ''}">${D.feito[k] ? '✓' : i + 1}</span><span><b>${t}</b><small>${x}</small></span></a>`).join('')}</nav><h2>Preparar</h2><nav class="trilha"><a href="#escuta"><span class="n ${D.feito.escuta ? 'feito' : ''}">${D.feito.escuta ? '✓' : '?'}</span><span><b>Testar a escuta</b><small>Dez segundos e eu acompanho você</small></span></a><a href="#ajustes"><span class="n"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg></span><span><b>Ajustes</b><small>Canhoto, letra maior, ordem das cordas</small></span></a></nav></div>${abas('aulas')}`;
const comGrav = (x) => !!(x.y?.length || (x.minha && (temSinc(x.minha.grav) || temSinc(x.minha.yt) || Prontas[x.minha.id] || Acervo.pega(x.minha.id)?.y?.length)));
const FILTRO = { q: '', f: 'todas', n: 40 };
function achaMusicas() {
  const q = FILTRO.q.split(/\s+/).map(Acervo.chave).filter(Boolean), f = FILTRO.f, minhas = new Set(D.musicas.map((m) => m.id));
  const l = [...D.musicas.map((m) => ({ minha: m, ok: Prontas[m.id] || Acervo.pega(m.id)?.ok, b: Acervo.chave(m.titulo) + ' ' + Acervo.chave(m.artista || '') })), ...Acervo.lista.filter((x) => !minhas.has(x.id) && !(Acervo.chave(x.t) === 'conselho' || Acervo.chave(x.t) === 'coracaoradiante'))];
  return l.filter((x) => q.every((w) => x.b.includes(w)) && (f === 'todas' || (f === 'grav' ? comGrav(x) : f === 'ok' ? x.ok : x.minha ? f === 'sei' ? musica(x.minha.id).pos.length && musica(x.minha.id).pos.every((p) => sei(p.id)) : musica(x.minha.id).pos.length && nivelDe(x.minha.id) === +f : f === 'sei' ? [...seqIds(x).keys()].every(sei) : x.n === +f))).sort((a, b) => !!b.minha - !!a.minha || ((f === 'todas' || f === 'ok' || f === 'grav') && !q.length ? comGrav(b) - comGrav(a) || !!b.ok - !!a.ok || a.n - b.n || a.p - b.p : 0));
}
const totalMusicas = () => { const { q, f } = FILTRO; FILTRO.q = ''; FILTRO.f = 'todas'; const n = achaMusicas().length; FILTRO.q = q; FILTRO.f = f; return n; };
const listaH = () => { const l = achaMusicas(); return (l.length ? `<p class="sub" aria-live="polite">${l.length} ${l.length > 1 ? 'músicas' : 'música'}</p><nav class="trilha">${l.slice(0, FILTRO.n).map((x) => x.minha ? minhaLinha(x.minha) : linhaMusica(x.id, x.t, x.a, x.p, x.n)).join('')}</nav>` : `<p>${FILTRO.f === 'sei' ? 'As suas primeiras estão chegando. Cada aula abre músicas aqui.' : 'Essa ainda não está aqui. Traga a cifra e toque hoje mesmo.'}</p>`) + (l.length > FILTRO.n ? '<button class="b sec" data-a="mais">Mostrar mais</button>' : ''); };
T.musicas = () => `<div class="corpo" style="padding-top:calc(24px + env(safe-area-inset-top))"><h1>Qual vai ser hoje?</h1><input id="busca" type="search" aria-label="Buscar por música ou artista" placeholder="Música ou artista" value="${esc(FILTRO.q)}" autocapitalize="off" autocorrect="off"><div class="chips">${[['todas', 'Todas'], ['grav', 'Com gravação'], ['sei', 'Já sei tocar'], ['ok', 'Conferidas'], ['1', 'Fáceis'], ['2', 'Médias'], ['3', 'Difíceis']].map(([k, t]) => chip(t, FILTRO.f === k, 'filtro:' + k)).join('')}</div>
  ${Acervo.lista.length ? '' : `<div class="dica"><h2>Mais de 400 sambas e pagodes esperando você</h2><label for="cod">Código do acervo<input id="cod" style="background:#fff;color:#16181A;border-color:#16181A" autocapitalize="off" autocorrect="off" autocomplete="off"></label><button class="b" data-a="acervo">Abrir</button></div>`}<div id="lista" style="display:grid;gap:12px">${listaH()}</div><button class="b sec" data-a="nova">Trazer outra cifra</button></div>${abas('musicas')}`;
const OPC = (k, l) => `<div class="escolha">${l.map(([v, t, x]) => `<button data-a="opcao:${k}:${v}" aria-pressed="${String(D[k]) === String(v)}">${t}${x ? `<small>${x}</small>` : ''}</button>`).join('')}</div>`;
T.bemvindo = () => {
  const p = S.bv || 0, pt = `<div class="etapas" role="img" aria-label="Tela ${p + 1} de 4">${[0, 1, 2, 3].map((i) => `<i class="${i <= p ? 'ok' : ''}" style="${i > p ? 'background:var(--sup2)' : ''}"></i>`).join('')}</div>`;
  if (!p) return `<div class="capa">${arte()}<h1>Do primeiro acorde à roda de samba</h1><p>Banjo ou cavaquinho, dedo por dedo, com as músicas que você ama.</p></div><div class="corpo" style="padding-top:20px"><div class="tres"><div>${bola(1)}<span><b>Os dedos têm cor.</b> Siga a cor e o número. Só isso.</span></div><div>${bola(2)}<span><b>As notas descem.</b> No tempo da música, até o seu braço.</span></div><div>${bola(3)}<span><b>Você se ouve crescer.</b> Uma nota de 0 a 10 e a dica certa para subir.</span></div></div><div class="cresce"></div><div class="fila"><button class="b sec" data-a="bvfim">Pular</button><button class="b pri" data-a="bv:1">Quero tocar</button></div></div>`;
  const tela = [, ['Quem vai para a roda com você?', 'Quatro cordas, em ré, sol, si, ré.', OPC('instr', [['banjo', 'Banjo de quatro cordas'], ['cavaco', 'Cavaquinho', 'Mesma afinação, mesmas posições']])],
    ['Do seu jeito', 'O app se ajeita a você. Mude quando quiser.', '<h2>Mão que faz a batida</h2>' + OPC('canhoto', [[false, 'Direita'], [true, 'Esquerda', 'O braço aparece espelhado']]) + '<h2>Tamanho da letra</h2>' + OPC('grande', [[false, 'Normal'], [true, 'Maior']]) + '<h2>Quer nota no fim?</h2>' + OPC('semMic', [[false, 'Sim, me escute tocar', 'Pelo microfone. Nada é gravado'], [true, 'Não, só quero tocar', 'Sem microfone']])],
    ['De onde a gente começa?', '', OPC('nivel', [[0, 'Nunca toquei', 'Seu primeiro samba sai com duas posições'], [1, 'Já faço algumas posições', 'Hora de trocar sem travar'], [2, 'Já toco músicas', 'Então escolha a primeira']])]][p];
  return `<div class="corpo" style="padding-top:calc(24px + env(safe-area-inset-top))">${pt}<h1>${tela[0]}</h1>${tela[1] ? `<p>${tela[1]}</p>` : ''}${tela[2]}<div class="cresce"></div><div class="fila"><button class="b sec" data-a="bv:${p - 1}">Voltar</button><button class="b pri" data-a="${p === 3 ? 'bvfim' : 'bv:' + (p + 1)}">${p === 3 ? 'Bora tocar' : 'Continuar'}</button></div></div>`;
};
T.ajustes = () => topo('', 'Ajustes') + `<div class="corpo"><h2>Mão que faz a batida</h2>${OPC('canhoto', [[false, 'Direita'], [true, 'Esquerda', 'O braço aparece espelhado']])}<h2>Tamanho da letra</h2>${OPC('grande', [[false, 'Normal'], [true, 'Maior']])}<h2>Corda 1 no desenho</h2>${OPC('flip', [[false, 'Em cima'], [true, 'Embaixo', 'Como você vê olhando de frente para o banjo']])}<h2>Nota no fim da música</h2>${OPC('semMic', [[false, 'O app escuta e dá nota'], [true, 'Só tocar', 'Sem microfone']])}<h2>Posições</h2>${OPC('facil', [[true, 'Simplificadas', 'Menos dedos, para começar'], [false, 'Como na cifra']])}<a class="b sec" href="#escuta">Testar a escuta</a><button class="b sec" data-a="rever">Ver a apresentação de novo</button></div>`;

// treino do dia: quatro etapas curtas, escolhidas pelo que você toca mais devagar
const daId = (k) => { const [r, q] = k.split(':'); return M.Q[q] ? M.posicao({ raiz: +r, q }) : null; };
const dia = () => new Date().toLocaleDateString('sv');
const noTreino = () => D.hoje?.dia === dia() && D.hoje.on;
function marcaHoje(k) { if (noTreino()) { D.hoje.ok[k] = 1; salva(); } }
function planoHoje() {
  if (D.hoje?.dia !== dia()) {
    const id = musica(D.ultima)?.ev.length ? D.ultima : D.musicas.find((m) => musica(m.id).ev.length)?.id || 'samba2', m = musica(id);
    const lento = m.pares.map(([a, b]) => a.id + '>' + b.id).sort((a, b) => (D.hist[b] ?? 99) - (D.hist[a] ?? 99))[0];
    const p = m.partes.findIndex((x, i) => x.ev.length > 1 && !D.partes[id + 'p' + i]);
    D.hoje = { dia: dia(), id, par: lento, p: Math.max(0, p), ok: {}, on: false }; salva();
  }
  const h = D.hoje, m = musica(h.id); if (!m) { D.hoje = null; return planoHoje(); }
  const [a, b] = (h.par || '').split('>').map((x) => x && daId(x));
  return { h, m, l: [['afina', 'Afinar', 'Quatro cordas no ponto', 'afinador'], a && b && ['troca', a.nome + ' → ' + b.nome, 'Um minuto para a troca ficar macia', 'trocar-' + h.id + '-' + h.par.replace('>', '~')], ['parte', m.partes[h.p]?.nome || 'Uma parte', 'Duas voltas sem parar', 'tocar-' + h.id + '-p' + h.p], ['musica', m.titulo + ' inteira', 'Do começo ao fim, para valer', 'tocar-' + h.id]].filter(Boolean) };
}
T.hoje = () => {
  const { h, m, l } = planoHoje(), prox = l.find((x) => !h.ok[x[0]]); h.on = true; salva();
  return topo('', 'Treino de hoje') + `<div class="corpo"><h1>${prox ? (Object.keys(h.ok).length ? 'Agora: ' + esc(prox[1]) : 'Quatro passos e o samba sai') : 'Missão cumprida'}</h1><p>${prox ? 'No seu tempo. O que você fez fica marcado.' : 'Dedo ardendo no começo é normal: tem músico nascendo. Descanse e volte amanhã.'}</p>
  <nav class="trilha">${l.map(([k, t, s, r], i) => `<a href="#${esc(r)}"><span class="n ${h.ok[k] ? 'feito' : ''}">${h.ok[k] ? '✓' : i + 1}</span><span><b>${esc(t)}</b><small>${s}</small></span></a>`).join('')}</nav>
  <h2>Música do treino</h2><div class="chips">${D.musicas.slice(0, 12).filter((x) => musica(x.id).ev.length).map((x) => chip(x.titulo, x.id === h.id, 'trocahoje:' + x.id)).join('')}</div><div class="cresce"></div>${prox ? `<a class="b pri" href="#${esc(prox[3])}">${Object.keys(h.ok).length ? 'Continuar' : 'Bora tocar'}</a>` : '<a class="b pri" href="#">Voltar ao início</a>'}</div>`;
};
T.escuta = () => {
  const d = S.des?.length ? S.des.reduce((a, b) => a + b, 0) / S.des.length : 0, on = Som.ligado();
  const t = !on ? ['Deixa eu ouvir esse banjo', 'Dez segundos, no lugar onde você treina. Depois é só tocar que eu acompanho.']
    : S.pronto ? (S.vezes >= 3 ? ['Ouvi tudo', Math.abs(d) > 20 ? 'Mas o banjo está um pouco ' + (d < 0 ? 'grave' : 'agudo') + '. Vale afinar antes de treinar.' : 'Agora é tocar valendo nota.'] : ['Ouvi ' + S.vezes + ' de ' + S.tent, Math.abs(d) > 20 ? 'O banjo parece desafinado. Afine e teste de novo.' : 'Chegue o celular mais perto, a uns dois palmos do banjo, e afaste ventilador ou TV. Se não melhorar, toque sem valer nota.'])
    : !S.medido ? ['Fique em silêncio', 'Estou medindo o barulho do lugar.'] : ['Toque as cordas soltas, três vezes', 'As quatro cordas para baixo, sem nenhum dedo no braço. Espere um pouco entre uma e outra.'];
  return topo('', 'Teste da escuta') + `<div class="corpo"><h1>${t[0]}</h1><p>${t[1]}</p>${on && !S.pronto ? ouvido(S.medido ? '<span id="cont">0 de 3</span>' : 'Silêncio…') : ''}<div class="cresce"></div>${!on ? '<button class="b pri" data-a="mic">Começar o teste</button>' : S.pronto ? `<button class="b sec" data-a="reteste">Testar de novo</button>${Math.abs(d) > 20 ? '<a class="b pri" href="#afinador">Afinar</a>' : '<a class="b pri" href="#">Pronto</a>'}` : ''}</div>`;
};
T.mao = () => topo('aulas', 'Aula 1') + `<div class="corpo"><h1>Quatro dedos, quatro cores</h1><div class="fila" style="gap:16px">${mao(170)}<div><p><b>1</b> indicador</p><p><b>2</b> médio</p><p><b>3</b> anelar</p><p><b>4</b> mindinho</p></div></div>
  <p>Mão ${D.canhoto ? 'direita' : 'esquerda'}, palma para você. A cor diz <b>qual dedo</b>, o braço mostra <b>onde</b>.</p>${braco(P('D7'), { ate: 1 })}
  <p><b>Experimente:</b> dedo 1 na casa 1, corda 2. Aperte com a ponta, perto do ferrinho da ${D.canhoto ? 'esquerda' : 'direita'}, o traste.</p><p class="sub">A corda 1 é a mais fina, a que fica perto do chão.</p>
  <button class="b sec" data-a="flip">${D.flip ? 'Pôr a corda 1 em cima' : 'Está ao contrário para mim? Virar as cordas'}</button><div class="cresce"></div><button class="b pri" data-a="feito:mao:afinador">Peguei</button></div>`;

T.montar = (id, par) => {
  const uma = id === 'so' && daId(par), m = id && !uma && musica(id), lista = uma ? [uma] : m ? m.pos : BASICAS; if (!lista.length) return T.musica(id);
  S.i ??= 0; S.k ??= 0; S.lista = lista; S.volta = id;
  const p = S.p = lista[Math.min(S.k, lista.length - 1)], ns = dedos(p), fim = S.i >= ns.length, n = ns[S.i], o = !fim && ondeEsta(p, n);
  S.ok ??= [false, false, false, false]; S.fim = fim;
  return topo(m && !m.curso ? 'musica-' + id : 'aulas', m ? m.titulo : uma ? 'Posição nova' : 'Aula 3') + `<div class="corpo"><div class="chips">${lista.map((x, i) => chip(x.nome, i === S.k, 'pos:' + i)).join('')}</div>
  <div class="fila" style="align-items:baseline"><span class="nome">${p.nome}</span><span class="sub">nas cifras: ${esc(p.cifra)}</span></div>${braco(p, { ate: fim ? 4 : n, j: janela(p) })}
  ${fim ? `<h2>${ns.length ? 'Toque uma corda de cada vez' : 'Nenhum dedo. Toque uma corda de cada vez'}</h2><div class="ticks">${[0, 1, 2, 3].map((i) => `<button data-a="corda:${i}" id="tk${i}" class="${S.ok[i] ? 'ok' : ''}">Corda ${4 - i}<small>${M.NOTAS[p.midi[i] % 12]}</small></button>`).join('')}</div>
   ${Som.ligado() ? ouvido('Estou ouvindo. Comece pela corda 4.') : '<button class="b pre" data-a="mic">Conferir com o microfone</button>'}<p class="sub">Abafou? Chegue mais perto do ferrinho e levante a curva do dedo. Toque num quadro para ouvir a nota.</p>`
   : `<div class="fila" style="gap:16px">${mao(116)}<div>${bola(n)}<p style="font-size:23px;line-height:1.15;font-weight:800;padding:10px 0 6px">Dedo ${n} ${o.length > 1 ? 'deitado ' : ''}na casa ${o[0].casa}, corda${o.length > 1 ? 's' : ''} ${o.map((x) => x.corda).join(' e ')}</p><p class="sub">${S.i ? 'Não tire os dedos que já estão lá.' : o.length > 1 ? 'Um dedo só aperta todas essas cordas.' : 'Use a ponta do dedo, em pé.'}</p></div></div>`}
  <div class="cresce"></div><button class="b sec" data-a="ouvir">Ouvir a posição</button><div class="fila">${S.i ? fim ? '<button class="b sec" data-a="passo:-9">Ainda não</button>' : '<button class="b sec" data-a="passo:-1">Voltar</button>' : ''}${fim ? `<button class="b pri" data-a="proxpos">Consegui</button>` : '<button class="b pri" data-a="passo:1">Pronto, próximo</button>'}</div></div>`;
};
T.trocar = (id, par) => {
  const m = id && musica(id); let pares = m ? m.pares : PARES; if (par && !pares.some(([a, b]) => a.id + '>' + b.id === par)) { const [x, y] = par.split('>').map(daId); if (x && y) pares = [[x, y], ...pares]; }
  if (!pares.length) return m ? T.montar(id) : '';
  S.pares = pares; if (S.k == null) S.k = Math.max(0, pares.findIndex(([a, b]) => a.id + '>' + b.id === par));
  const [a, b] = S.par = pares[S.k], at = S.b ? b : a, j = janela(a, b), tr = S.treino;
  return topo(m && !m.curso ? 'musica-' + id : 'aulas', m ? m.titulo : 'Aula 4') + `<div class="corpo"><div class="chips">${pares.map(([x, y], i) => chip(x.nome + ' → ' + y.nome, i === S.k, 'par:' + i)).join('')}</div>` + (tr
    ? `<div class="fila"><span class="nome">${at.nome}</span>${semDedo(at)}<h2 id="resta" style="margin-left:auto">60 s</h2></div>${braco(at, { j, prox: S.b ? a : b })}<div class="depois"><b>Trocas: <span id="n">${tr.n}</span></b><div class="movs">${movs(at, S.b ? a : b)}</div></div>${Som.ligado() ? ouvido('Toque ' + at.nome) : ''}<div class="cresce"></div><button class="b pri" data-a="troquei">Toquei ${at.nome}</button><button class="b sec" data-a="paratreino">Parar</button>`
    : `<h1>${S.b ? 'Agora é ' + b.nome : 'De ' + a.nome + ' para ' + b.nome}</h1>${braco(at, { j, prox: S.b ? null : b })}<p class="sub">${S.b ? (dedos(b).length ? 'Os dedos chegaram.' : b.nome + ' é com as cordas soltas: não aperte nada.') : dedos(a).length ? 'Cheio: onde está. Tracejado: para onde vai.' : a.nome + ' é com as cordas soltas: não aperte nada. Tracejado: para onde os dedos vão.'}</p><div style="display:grid;gap:12px">${mov(a, b).map((x) => `<div class="fila" style="gap:14px;font-weight:600">${bola(x.n)}<span>${x.longo}</span></div>`).join('')}</div>${S.nota ? `<p><b>${S.nota}</b></p>${noTreino() ? '<a class="b pre" href="#hoje">Continuar o treino de hoje</a>' : ''}` : ''}<div class="cresce"></div><button class="b sec" data-a="anda">${S.b ? 'Voltar para ' + a.nome : 'Ver os dedos andando'}</button><button class="b pri" data-a="treino">Treinar por 1 minuto</button>`) + '</div>';
};
T.afinador = () => `<div class="corpo" style="padding-top:calc(24px + env(safe-area-inset-top))"><h1 id="afn">${Som.ligado() ? 'Toque uma corda' : 'Banjo afinado, samba bonito'}</h1><div class="agulha"><div class="meio"></div><div class="pino" id="pino" style="visibility:hidden"></div></div><p id="afd" style="min-height:48px;font-weight:700;font-size:19px">${Som.ligado() ? 'Deixe o celular perto do banjo.' : D.semMic ? 'Toque num quadro para ouvir a nota. Gire a tarraxa até a sua corda soar igual.' : 'Ligue o microfone e toque. Eu digo para que lado girar. Nada é gravado.'}</p>
  <div class="ticks">${[0, 1, 2, 3].map((i) => `<button data-a="alvo:${i}" id="tk${i}" class="${S.alvo === i ? 'sel' : ''} ${S.ok?.[i] ? 'ok' : ''}">Corda ${4 - i}<small>${['Ré grave', 'Sol', 'Si', 'Ré agudo'][i]}</small></button>`).join('')}</div><p class="sub">${S.alvo == null ? 'Toque num quadro para ouvir a nota e afinar só aquela corda.' : 'Afinando só a corda ' + (4 - S.alvo) + '. Toque nela de novo para voltar ao automático.'}</p><div class="cresce"></div>${Som.ligado() ? '<button class="b pri" data-a="afinou">Pronto</button>' : (D.semMic ? '' : '<button class="b pri" data-a="mic">Ligar o microfone</button>') + `<button class="b ${D.semMic ? 'pri' : 'sec'}" data-a="afinou">Meu banjo já está afinado</button>`}</div>${abas('afinador')}`;
T.musica = (id) => {
  const m = musica(id); if (!m) return T.inicio();
  const busca = 'https://www.cifraclub.com.br/?q=' + encodeURIComponent(m.titulo + ' ' + (m.artista || ''));
  if (S.edita || (!m.texto && !m.pronta)) return topo(m.texto || m.pronta ? 'musica-' + id : 'musicas', m.texto || m.pronta ? 'Editar' : 'Trazer a cifra') + `<div class="corpo"><h1>Traga a cifra. Saia tocando.</h1><p>Abra a música no <a href="${busca}" target="_blank" rel="noopener">Cifra Club</a>, copie a cifra inteira e cole aqui. Serve a de cavaquinho ou a de violão.</p>
   <label for="ft">Música<input id="ft" value="${esc(m.titulo)}"></label><label for="fa">Quem toca<input id="fa" value="${esc(m.artista)}"></label><label for="fx">Cifra<textarea id="fx" spellcheck="false" autocapitalize="off" autocorrect="off" placeholder="G            D7&#10;Letra da música…">${esc(m.texto)}</textarea></label><p id="achou" class="sub" aria-live="polite">A cifra fica só neste aparelho.</p><div class="cresce"></div><button class="b pri" data-a="guarda">Guardar</button><button class="b sec" data-a="apaga">${S.apaga ? 'Toque de novo para confirmar' : 'Tirar das minhas músicas'}</button></div>`;
  return topo('musicas', m.artista || 'Músicas') + `<div class="corpo"><h1>${esc(m.titulo)}</h1>${D.afinado === dia() ? '' : '<div class="depois fila"><span class="cresce"><b>Já afinou hoje?</b> É rápido e tudo soa melhor.</span><button class="op" data-a="afinaja">Afinar</button></div>'}<a class="b pri" href="#${temSinc(m.m.grav) ? 'grav' : 'video'}-${id}">Tocar com a gravação</a><a class="b pre" href="#tocar-${id}">Tocar com a base de samba</a><div class="fila"><a class="b sec" href="#montar-${id}">Aprender posições</a><a class="b sec" href="#trocar-${id}">Treinar trocas</a></div>
  ${recorde(id) != null ? `<div class="nota"><b>${virg(recorde(id))}</b><div><h2>Seu recorde</h2><p>Música inteira. Dá para bater?</p></div></div>` : (D.notas[id] || []).length ? '<p class="sub">Você já tocou pedaços desta. Vá até o fim e ganhe sua primeira nota.</p>' : ''}<h2>Vá por partes</h2><nav class="trilha" >${m.partes.map((p, i) => p.ev.length < 2 ? '' : `<a href="#tocar-${id}-p${i}"><span class="n ${D.partes[id + 'p' + i] ? 'feito' : ''}">${D.partes[id + 'p' + i] ? '✓' : i + 1}</span><span><b>${esc(p.nome)}</b><small>${new Set(p.ev.map((e) => e.pos.id)).size} posições, em repetição</small></span></a>`).join('')}</nav>
  <h2>${m.pos.length} posições</h2><div class="minis">${m.pos.map((p, i) => `<button class="mini" data-a="vermini:${i}"><b>${p.nome}</b>${braco(p, { mini: 1 })}<span class="sub">${janela(p).base ? 'a partir da casa ' + (janela(p).base + 1) : dedos(p).length ? dedos(p).length + (dedos(p).length > 1 ? ' dedos' : ' dedo') : 'Cordas soltas'}</span></button>`).join('')}</div>
  <h2>Tom</h2><div class="toms"><button class="op" style="font-size:24px" data-a="tom:-1" aria-label="Descer o tom">−</button><span><b>${m.original ? 'Igual ao da cifra' : Math.abs(m.tom) + (Math.abs(m.tom) > 1 ? ' semitons ' : ' semitom ') + (m.tom > 0 ? 'acima' : 'abaixo') + ' da cifra'}</b><br><small class="sub">${m.m.tom == null ? 'Escolhi o mais fácil para os dedos' : 'Escolhido por você'}</small></span><button class="op" style="font-size:24px" data-a="tom:1" aria-label="Subir o tom">+</button></div>
  <div class="fila"><button class="b sec" data-a="tomauto">Mais fácil</button><button class="b sec" data-a="tomzero">Tom da cifra</button></div>
  <button class="b sec" data-a="facil">${D.facil ? 'Posições simplificadas: ligado' : 'Posições simplificadas: desligado'}</button><button class="b sec" data-a="edita">${m.pronta ? 'Usar outra cifra, com letra' : 'Editar a cifra'}</button>${m.pronta ? `<p class="sub fontes">${Prontas[id] || m.pronta.ok ? 'Acordes conferidos em' : 'Acordes de'} ${m.pronta.fontes.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(' e ')}. ${m.pronta.ritmo ? 'A duração de cada acorde vem de uma aula de cavaquinho.' : 'Na base de samba, a duração de cada acorde é estimada. Com a gravação, o tempo é o da música.'}</p>` : ''}</div>`;
};
const FITA = { certo: ['✓', 'certo'], atraso: ['›', 'chegou tarde'], falta: ['–', 'corda abafada'], errado: ['×', 'outra nota'], mudo: ['·', 'não ouvi'], pulou: ['»', 'passou pelo botão'] };
function boletim(x, comVideo) {
  const n = x.nota, pedaco = x.total && !inteira(x), frase = pedaco ? 'Nota deste pedaço' : n >= 9 ? 'Pode ir para a roda' : n >= 7 ? 'Já soa samba' : n >= 5 ? 'Está ganhando corpo' : 'Todo samba começa assim';
  return `<div class="nota"><b aria-label="Nota ${virg(n)} de 10">${virg(n)}</b><div><h2>${frase}</h2><p>${x.certos} de ${x.n} ${x.n > 1 ? 'trocas certas' : 'troca certa'}${x.tipos.atraso ? ', ' + x.tipos.atraso + ' com atraso' : ''}.${pedaco ? ` Você tocou ${x.n} das ${x.total} trocas. Vá até o fim e leve a nota da música.` : ''}</p></div></div>
  <div class="fita">${x.l.map((e) => `<button class="f-${e.tipo}" ${comVideo ? `data-a="ytir:${Math.max(0, e.ini - 3)}"` : 'disabled'} aria-label="${esc(e.pos.nome + ': ' + FITA[e.tipo][1])}">${FITA[e.tipo][0]}</button>`).join('')}</div><div class="legenda">${Object.keys(FITA).filter((k) => x.tipos[k]).map((k) => `<span><i class="f-${k}">${FITA[k][0]}</i>${FITA[k][1]}</span>`).join('')}</div>${comVideo ? '<p class="sub">Toque num quadradinho para ouvir aquele ponto na música.</p>' : ''}
  ${x.erros.length ? '<h2>Onde ganhar pontos</h2>' + x.erros.slice(0, 4).map((e) => `<div class="erro"><h2>${esc(e.titulo)}</h2><p>${esc(e.texto)}</p><button class="b sec" data-a="${e.tipo === 'atraso' && e.par ? 'treinapior:' + e.par : 'aprende:' + e.pos.id}">${e.tipo === 'atraso' && e.par ? 'Treinar a troca' : 'Rever a posição'}</button></div>`).join('') : ''}`;
}
// ---------- motores (rodam a cada quadro) ----------
Q.afinador = () => {
  if (!Som.ligado()) return;
  const cal = Som.calado(), f = cal ? null : Som.altura(), h = S.h ??= [];
  if (f) { h.push(f); if (h.length > 7) h.shift(); S.visto = performance.now(); } else if (performance.now() - (S.visto || 0) > 900) h.length = 0;
  const pino = $('#pino'); if (!pino) return;
  if (h.length < 4) { if (!h.length) { pino.style.visibility = 'hidden'; S.firme = 0; } return; }
  const med = [...h].sort((a, b) => a - b)[h.length >> 1], i = S.alvo ?? M.cordaPerto(med), c = M.cents(med, M.CORDAS[i]);
  pino.style.visibility = ''; pino.style.transform = `translateX(${Math.max(-50, Math.min(50, c)) * Math.min(3.2, innerWidth / 130)}px)`;
  const bom = Math.abs(c) < 6;
  poe('#afn', 'Corda ' + (4 - i) + ': ' + ['Ré grave', 'Sol', 'Si', 'Ré agudo'][i]);
  poe('#afd', bom ? 'Afinada!' : (Math.abs(c) > 60 ? 'Está longe. ' : 'Quase. ') + (c < 0 ? 'Está grave: aperte a tarraxa devagar.' : 'Está aguda: afrouxe a tarraxa devagar.'));
  if (bom) { S.firme = S.firme || performance.now(); if (performance.now() - S.firme > 500) { (S.ok ??= [])[i] = true; $('#tk' + i)?.classList.add('ok'); } } else S.firme = 0;
};
Q.montar = () => {
  if (!S.fim || !Som.ligado()) return;
  mostraNivel(Som.nivel()); if (Som.calado()) return;
  const f = Som.altura(); if (!f) { S.c = 0; return; }
  const i = S.p.midi.findIndex((m, k) => !S.ok[k] && Math.abs(M.cents(f, m)) < 45);
  if (i < 0) { S.c = 0; return; }
  S.c = S.ci === i ? S.c + 1 : 1; S.ci = i;
  if (S.c > 4) { S.ok[i] = true; S.c = 0; const t = $('#tk' + i); t.classList.add('ok'); const falta = [0, 1, 2, 3].filter((k) => !S.ok[k]); poe('#ouvi', falta.length ? 'Boa! Agora a corda ' + (4 - falta[0]) + '.' : 'As quatro soaram limpas.'); if (!falta.length) { $('#ouvido').classList.add('ok'); D.sabe[S.p.id] = 9; treinou(); feito('montar'); } }
};
function escutou(pos) { // verdadeiro quando a posição soou depois de uma palhetada nova
  const { n, novo } = ataque(); mostraNivel(n);
  if (Som.calado()) return false;
  const agora = performance.now();
  if (novo) { S.atq = agora; S.bons = S.limpos = S.quadros = 0; S.viu = new Set(); }
  if (!S.atq || agora - S.atq < 160) return false;
  if (n > limiar() * 0.5) {
    const c = Som.notas(), r = M.confere(c, pos), alvo = [...new Set(pos.midi.map((m) => m % 12))], max = Math.max(...c);
    S.quadros++; S.desvio = c.desvio; S.bons = r.ok ? S.bons + 1 : 0; if (r.limpo) S.limpos++;
    alvo.forEach((p) => { if (c[p] >= max * 0.1) S.viu.add(p); });
    S.falta = alvo.filter((p) => !S.viu.has(p));
    // nem toda corda dura igual: vale se todas apareceram e quase nada de fora soou
    if (S.bons >= 3 || (!S.falta.length && S.limpos >= 6 && S.limpos > S.quadros * 0.6)) { S.atq = 0; S.passou = { f: S.falhas || 0, l: S.erroUlt }; S.falhas = 0; S.erroUlt = null; return true; }
  }
  if (agora - S.atq > 1000) {
    S.atq = 0; if (S.quadros < 4) return false; // toque curto demais: não acusa erro
    S.falhas = (S.falhas || 0) + 1; S.erroUlt = S.falta;
    poe('#ouvi', S.falhas > 2 ? 'Se para você soou certo, siga pelo botão. A escuta também erra, mas esta troca fica sem ponto.'
      : Math.abs(S.desvio) > 30 ? 'O banjo parece desafinado. Vale passar no afinador.'
      : S.falta.length ? 'Quase. Não ouvi ' + S.falta.map((x) => { const i = pos.midi.findIndex((m) => m % 12 === x); return 'a corda ' + (4 - i); }).join(' nem ') + '.'
      : 'Ouvi uma nota a mais. Confira os dedos.');
  }
  return false;
}
const pisca = () => { const b = $('.braco'); if (b) { b.classList.add('bateu'); setTimeout(() => b.classList.remove('bateu'), 350); } };
Q.escuta = () => {
  if (!Som.ligado() || S.pronto) return;
  const t = performance.now(); S.t0 ??= t;
  if (t - S.t0 < 2500) { const { n } = ataque(); mostraNivel(n); S.som = [...(S.som || []), n]; return; }
  if (!S.medido) { const o = S.som.sort((a, b) => a - b); ruido = Math.max(0.0003, o[o.length >> 1] || 0); S.medido = true; S.vezes = 0; S.tent = 0; pinta(); return; }
  const antes = S.falhas || 0;
  if (escutou(P('G'))) { S.vezes++; S.tent++; S.falhas = 0; (S.des ??= []).push(S.desvio); }
  else if ((S.falhas || 0) > antes) { S.tent++; if (Math.abs(S.desvio) > 30) (S.des ??= []).push(S.desvio); }
  poe('#cont', S.vezes + ' de 3');
  if (S.vezes >= 3 || S.tent >= 5) { S.pronto = true; if (S.vezes >= 3) feito('escuta'); pinta(); }
};
Q.trocar = () => {
  if (!S.treino) return;
  const r = 60 - (performance.now() - S.treino.t0) / 1000;
  if (r <= 0) { S.nota = `Você fez ${S.treino.n} trocas em 1 minuto.`; guardaTroca(S.par, 60 / Math.max(1, S.treino.n)); S.treino = null; S.b = false; feito('trocar'); marcaHoje('troca'); return pinta(); }
  poe('#resta', Math.ceil(r) + ' s');
  if (Som.ligado() && escutou(S.par[S.b ? 1 : 0])) { A.troquei(); pisca(); }
};
function guardaTroca([a, b], s) { const k = a.id + '>' + b.id, v = D.hist[k]; D.hist[k] = v ? v * 0.7 + s * 0.3 : s; treinou(); }
function treinou() { D.dias[dia()] = 1; salva(); }
// só a música inteira vale como nota da música; pedaço e parte ficam marcados como treino
const inteira = (x) => !!x?.total && x.n >= x.total * 0.95;
const recorde = (id) => { const l = (D.notas[id] || []).filter((x) => x.t); return l.length ? Math.max(...l.map((x) => x.n)) : null; };
function guardaNota(x) { if (x?.nota != null && x.n > 3 && !CURSO[rota[1]]) { (D.notas[rota[1]] ??= []).push({ d: dia(), n: x.nota, t: inteira(x) ? 1 : 0 }); D.notas[rota[1]] = D.notas[rota[1]].slice(-30); treinou(); } }

// ---------- ações ----------
const feito = (k) => { D.feito[k] = 1; salva(); };
const vai = (h) => { location.hash = h; };
const mexe = (f) => { const m = dona(rota[1]); f(m); salva(); pinta(); };
const A = {
  flip() { D.flip = !D.flip; salva(); pinta(); },
  feito(k, h) { feito(k); vai(h); },
  async mic() { if (await ligaMic()) pinta(); },
  pos(i) { S.k = +i; S.i = 0; S.ok = null; pinta(); },
  passo(n) { S.i = Math.max(0, S.i + +n); S.ok = null; pinta(); },
  corda(i) { Som.nota(S.p.midi[i]); },
  ouvir() { Som.acorde(S.p, false, 0.25, 0.12); },
  proxpos() { D.sabe[S.p.id] = 9; treinou(); feito('montar'); if (S.volta === 'so') return vai(''); if (S.volta && S.k < S.lista.length - 1) A.pos(S.k + 1); else vai(S.volta ? 'trocar-' + S.volta : 'trocar'); },
  par(i) { S = { k: +i }; pinta(); },
  anda() { // move os dedos no desenho antes de repintar
    S.b = !S.b; const [a, b] = S.par, de = S.b ? a : b, para = S.b ? b : a, j = janela(a, b);
    Som.acorde(para); if (calmo()) return pinta();
    const c = $('.braco').parentElement; c.classList.add('anda'); c.querySelectorAll('.vai').forEach((e) => (e.style.opacity = 0));
    const els = [...c.querySelectorAll('.dedo:not(.vai)')], livre = [1, 2, 3, 4].flatMap((n) => ondeEsta(para, n).map((o) => ({ n, o })));
    els.forEach((e) => { const n = +e.textContent, k = livre.findIndex((x) => x.n === n); if (k < 0) { e.style.opacity = 0; return; } const p = ponto(para, livre[k].o.i, j); e.style.left = p.x + '%'; e.style.top = 184 * 0.13 + 6 + 46 * p.y + 'px'; livre.splice(k, 1); });
    const r = S; setTimeout(() => { if (S === r) pinta(); }, 650);
  },
  async treino() { Som.abre(); if (!Som.ligado()) await ligaMic(); S.treino = { t0: performance.now(), n: 0 }; S.b = false; S.nota = ''; pinta(); },
  troquei() { S.treino.n++; S.b = !S.b; pinta(); },
  paratreino() { S.nota = `Você fez ${S.treino.n} trocas.`; S.treino = null; S.b = false; pinta(); },
  alvo(i) { i = +i; if (S.alvo === i) S.alvo = null; else { S.alvo = i; Som.nota(M.CORDAS[i]); } S.h = []; pinta(); },
  nova() { const id = 'm' + Date.now().toString(36); D.musicas.push({ id, titulo: '', artista: '', texto: '' }); salva(); vai('musica-' + id); },
  guarda() { const x = $('#fx').value, t = $('#ft').value.trim(); if (!M.lerCifra(x).length) return avisa('Não achei acordes nesse texto. Cole a cifra com os acordes em cima da letra.'); S.edita = false; mexe((m) => { if (m.texto !== x) { delete m.dur; delete m.tom; if (m.yt) m.yt.t = []; delete m.grav; } m.texto = x; m.titulo = t || 'Sem nome'; m.artista = $('#fa').value.trim(); }); scrollTo(0, 0); },
  apaga() { if (!S.apaga) { S.apaga = true; $('[data-a=apaga]').textContent = 'Toque de novo para confirmar'; return; } D.musicas = D.musicas.filter((m) => m.id !== rota[1]); salva(); vai('musicas'); },
  edita() { S.edita = true; pinta(); scrollTo(0, 0); },
  vermini(i) { S = {}; proxS = { k: +i }; vai('montar-' + rota[1]); },
  tom(n) { const t = musica(rota[1]).tom + +n; mexe((m) => (m.tom = t > 6 ? t - 12 : t < -5 ? t + 12 : t)); },
  tomauto() { mexe((m) => delete m.tom); }, tomzero() { mexe((m) => (m.tom = 0)); },
  facil() { D.facil = !D.facil; salva(); pinta(); },
  aprende(...k) { vai('montar-so-' + k.join(':')); },
  opcao(k, v) { D[k] = v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; salva(); veste(); pinta(); },
  bv(p) { S.bv = +p; pinta(); scrollTo(0, 0); },
  bvfim() { D.visto = 1; salva(); if (S.bv === 3 && D.nivel === 1) ['7:M', '2:7', '0:M'].forEach((x) => (D.sabe[x] = 9)); S = {}; const h = S.bv, n = D.nivel; vai(n === 2 ? 'musicas' : n === 1 ? (voltaDe = 'trocar', 'afinador') : n === 0 ? 'mao' : ''); pinta(); scrollTo(0, 0); },
  rever() { D.visto = 0; salva(); vai(''); },
  filtro(f) { FILTRO.f = f; FILTRO.n = 40; pinta(); }, mais() { FILTRO.n += 60; $('#lista').innerHTML = listaH(); },
  async acervo() { const b = $('[data-a=acervo]'), c = $('#cod').value; if (!c.trim()) return; b.disabled = true; b.textContent = 'Abrindo…'; try { const n = await Acervo.abre(c); pinta(); avisa(n + ' músicas abertas neste aparelho.'); } catch (e) { b.disabled = false; b.textContent = 'Abrir'; avisa(e.message === 'rede' || e.name === 'TypeError' ? 'Sem conexão. Tente de novo com internet.' : 'Esse código não abre o acervo. Confira e tente de novo.'); } },
  afinou() { D.afinado = dia(); feito('afinador'); marcaHoje('afina'); const v = voltaDe; voltaDe = null; vai(v ?? (noTreino() ? 'hoje' : D.feito.montar ? '' : 'montar')); },
  afinaja() { voltaDe = location.hash.slice(1); vai('afinador'); },
  reteste() { S = {}; pinta(); },
  trocahoje(id) { D.ultima = id; D.hoje = null; planoHoje(); pinta(); },
  treinapior(...k) { vai('trocar-' + rota[1] + '-' + k.join(':').replace('>', '~')); }
};
// ---------- tocar: a música não para e as notas descem na pista ----------
// três fontes de som, a mesma tela: tocar = base de samba do app, grav = arquivo da pessoa, video = YouTube
const trechoDe = (e) => e.secao || 'p' + e.p;
const PALCO = { tocar: 1, grav: 1, video: 1 };
const sinc = () => rota[0] === 'grav' ? S.m.m.grav : rota[0] === 'video' ? S.m.m.yt : null; // { tom, t: [[segundo, troca]…], fim, T: compasso, aj }
const temSinc = (y) => (y?.t?.length > 1 || !!y?.sq) && y.fim > 0;
// pistas que já vêm prontas: [duração da gravação, compasso, 'segundo:acorde …', …]. A duração do vídeo diz qual serve
const lerSq = (s) => s.split(' ').map((x) => { const i = x.indexOf(':'); return [+x.slice(0, i), M.lerAcorde(x.slice(i + 1))]; });
const vids = (p) => [].concat(p?.vs || p?.video?.[0] || []);
const temPronta = (m) => !!(m.pronta?.s?.length && vids(m.pronta).length);
function usaPronta(y, d) {
  const l = S.m.pronta?.s; if (!l?.length) return false; const v = d ? [...l].sort((a, b) => Math.abs(a[0] - d) - Math.abs(b[0] - d))[0] : l[0]; if (d && Math.abs(v[0] - d) > 3.5) return false;
  if (y.sq !== v[2]) { const q = lerSq(v[2]); Object.assign(y, { sq: v[2], T: v[1], fim: q[q.length - 1][0] + v[1] * 2, t: [], tom: 0, aj: -0.6, auto: 1, w: [] }); } salva(); return true;
}
const ajuste = (t = S.F?.tempo() || 0) => { // ajuste da pessoa + o que o app aprendeu ouvindo cada trecho
  const y = sinc(), w = y?.w; if (!w?.length) return y?.aj || 0; let k = 0; while (k < w.length && w[k][0] <= t) k++;
  const a = w[k - 1], b = w[k]; return (y.aj || 0) + (!a ? b[1] : !b ? a[1] : a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]));
};
const PAD = [0, 4]; // batidas da pista: uma por tempo
T.tocar = T.grav = T.video = (id) => {
  if (!CURSO[id] && !dona(id)) return T.inicio();
  S.F ??= { tocar: Som.banda, grav: Gravacao, video: Video }[rota[0]]; const x = CURSO[id] ? null : D.musicas.find((y) => y.id === id);
  S.m = musica(id, rota[0] === 'grav' ? x.grav?.tom ?? 0 : rota[0] === 'video' ? x.yt?.tom ?? 0 : undefined); if (!S.m?.ev.length) return T.musica(id); if (x) { S.m.m = x; D.ultima = id; salva(); }
  const pt = rota[2] && S.m.partes[+rota[2].slice(1)];
  return `<div class="palco ${rota[0] === 'video' && x.yt?.v && !S.troca ? 'comvideo' : ''}">${topo(S.m.curso ? 'aulas' : 'musica-' + id, S.m.titulo + (pt ? ' · ' + pt.nome : '')).replace(/<\/div>$/, '<button class="op" id="pausar" data-a="pausa" hidden>Pausar</button></div>')}${rota[0] === 'video' && x.yt?.v && !S.troca ? '<div id="vaga"></div>' : ''}<div id="din"></div></div>`;
};
async function abrePalco() {
  if (!$('#din')) return; const este = S; let y = sinc();
  if (rota[0] === 'tocar') { montaLinha(); S.vel = D.vel; Som.banda.so = false; Som.banda.velocidade(S.vel); Som.banda.monta(PULSO, -PULSO * 16, (t) => S.linha?.[Pista.quando(S.linha, t)]?.pos); S.fase = 'toca'; return pintaPalco(); }
  S.vel = 1;
  if (rota[0] === 'grav') { if (!temSinc(y)) { S.fase = 'traz'; return pintaPalco(); } let ok = false; try { ok = await Gravacao.monta(rota[1]); } catch {} if (este !== S) return; if (!ok) { S.sumiu = true; S.fase = 'traz'; return pintaPalco(); } montaLinha(); S.fase = 'toca'; return pintaPalco(); }
  if (!y?.v && !S.troca && temPronta(S.m)) { S.m.m.yt = y = { v: vids(S.m.pronta)[0], tom: 0, t: [], aj: 0 }; usaPronta(y); app.innerHTML = ''; pinta(); }
  else if (y?.v && !temSinc(y) && !y.proprio) usaPronta(y);
  if (!y?.v || S.troca) { S.fase = 'escolhe'; return pintaPalco(); }
  if (temSinc(y)) { montaLinha(); S.fase = 'toca'; } else S.fase = 'ouve'; pintaPalco(); poeVideo(este, y);
}
function poeVideo(este, y) {
  Video.monta($('#vaga'), y.v, (q, d) => { if (este !== S) return; S.erro = q === 'erro' ? d : ''; if (q === 'taxa') S.vel = d; if (q === 'erro' && y.sq && outroVideo(y)) return; if (q === 'estado' && d === 1 && y.sq && !y.conf) confere(y); if (q === 'estado' && d === 0 && S.fase === 'ouve' && S.fr?.length > 200) return A.jachega(); pintaPalco(); });
}
function outroVideo(y) { // o vídeo não toca ou é outra gravação: tenta o próximo da lista
  if (y.meu) return false; S.fui = [...(S.fui || []), y.v]; const v = vids(S.m.pronta).find((x) => !S.fui.includes(x)); if (!v) return false;
  y.v = v; delete y.conf; salva(); S.erro = ''; S.comecou = false; const este = S; Video.fecha(); poeVideo(este, y); pintaPalco(); return true;
}
function confere(y) {
  const d = Video.dura(); if (!d) return; const antes = y.sq;
  if (usaPronta(y, d)) { y.conf = 1; salva(); if (y.sq !== antes) { S.m = Object.assign(musica(rota[1], y.tom), { m: S.m.m }); montaLinha(); } return; }
  Video.pausa(); if (outroVideo(y)) return avisa('Esse vídeo é de outra gravação. Troquei por outro, toque de novo.');
  Object.assign(y, { sq: '', fim: 0, t: [], proprio: 1 }); salva(); S.fase = 'ouve'; pintaPalco();
}
function acertaTempo(y, agora) { // nos primeiros segundos, o microfone confere o tom e o tempo exatos, com a música rolando
  if (agora - (S.uq || 0) < 85) return; S.uq = agora; const t = Video.tempo() - 0.09, [a, g] = Som.quadro(); if (t > 0) S.fa.push([t, a, g]); const n = S.fa.length; if (n < 150 || n % (S.achou ? 60 : 40)) return;
  const q = lerSq(y.sq), linhaSq = q.map(([ini, ac], i) => ({ ini, fim: q[i + 1]?.[0] ?? y.fim, ac })), r = S.achou ? null : Sinc.afina(S.fa, linhaSq);
  if (S.achou) { // já acertou: segue ouvindo e acompanha a música, trecho a trecho, até o fim
    const u = Sinc.afina(S.fa.filter((f) => f[0] > t - 26), linhaSq, { soTom: y.tom, centro: -(y.aj + (y.w.at(-1)?.[1] || 0)), raio: 0.6 });
    if (u.ok && t - 13 > (y.w.at(-1)?.[0] ?? 0)) { y.w.push([+(t - 13).toFixed(1), +(-u.of - y.aj).toFixed(2)]); salva(); } return;
  }
  if (r.ok) { const mudou = r.tom !== y.tom; y.tom = r.tom; y.aj = -r.of; y.w = []; y.auto = 0; S.achou = 1; salva(); S.m = Object.assign(musica(rota[1], y.tom), { m: S.m.m }); montaLinha(); avisa(mudou ? 'Acertei o tom e o tempo com a gravação.' : 'Acertei o tempo com a gravação.'); }
  else if (n > 560) { S.fa = null; y.auto = (y.auto || 1) + 1; if (y.auto > 3) y.auto = 0; salva(); Som.desliga(); avisa('Não ouvi a gravação direito. Se as notas caírem fora da hora, pause e abra Ajustes.'); }
}
function montaLinha() {
  const ev = S.m.ev, y = sinc(); S.marcas = []; S.ac = {}; S.kv = -2;
  if (y) {
    const d = (y.t || []).map(([a], k) => (y.t[k + 1]?.[0] ?? y.fim) - a).sort((a, b) => a - b), C = y.T || d[d.length >> 1];
    S.linha = y.sq ? lerSq(y.sq).map(([a, ac], k, l) => ({ ini: a, fim: l[k + 1]?.[0] ?? y.fim, pos: M.posicao(M.transpoe(D.facil ? M.simplifica(ac) : ac, y.tom)) })).filter((e) => e.pos && e.fim > e.ini) : y.t.map(([a, i], k) => ({ ini: a, fim: y.t[k + 1]?.[0] ?? y.fim, pos: ev[i]?.pos, i })).filter((e) => e.pos && e.fim > e.ini);
    for (const e of S.linha) { const n = Math.max(0.5, Math.round((e.fim - e.ini) / C * 2) / 2), q = (e.fim - e.ini) / (8 * n); for (let k = 1; k < 8 * n; k++) if (PAD.includes(k % 8)) S.marcas.push({ t: e.ini + k * q }); }
  } else {
    const pt = rota[2] && S.m.partes[+rota[2].slice(1)], g = pt ? pt.ev : ev, voltas = pt ? 40 : S.m.curso ? 3 : 1; let a = 0; S.linha = []; S.porVolta = g.length;
    for (let v = 0; v < voltas; v++) for (const e of g) { S.linha.push({ ini: a, fim: a + e.dur, pos: e.pos, i: ev.indexOf(e) }); for (let k = 4; k * PULSO < e.dur - 0.01; k += 4) S.marcas.push({ t: a + k * PULSO }); a += e.dur; }
  }
}
const relogio = () => { const t = S.F.tempo(); return t + ajuste(t); };
const fala = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function pintaPalco() {
  const el = $('#din'); if (!el) return; const id = rota[1], f = S.fase, on = S.F.rodando(); $('#pausar').hidden = !(f === 'toca' && on);
  if (S.erro) { el.innerHTML = `<div class="corpo"><h2>${esc(S.erro)}</h2>${/conexão/.test(S.erro) ? '<button class="b pri" data-a="denovo">Tentar de novo</button>' : ''}<button class="b sec" data-a="yttroca">Escolher outro vídeo</button></div>`; return; }
  if (f === 'toca') {
    if (!$('#pista')) { el.innerHTML = '<div class="hud"><span class="nome" id="ag"></span><span id="dp"></span><b id="placar"></b></div><div class="caixa"><canvas id="pista" data-a="pausa" role="img" aria-label="Pista de notas"></canvas><div id="tampa"></div></div>'; S.kv = -2; }
    const tp = $('#tampa'), y = sinc(), comecou = S.comecou; tp.hidden = on; if (on) return;
    tp.innerHTML = `<button class="b pri" data-a="toca">${comecou ? 'Continuar' : 'Tocar'}</button>${comecou && S.av ? '<button class="b pre" data-a="termina">Parar e ver a nota</button>' : ''}${!comecou && !D.semMic ? '<button class="b pre" data-a="valendo">Tocar valendo nota</button>' : ''}<div class="ops"><button class="op" data-a="vel">${S.vel * 100}% da velocidade</button>${comecou ? '<button class="op" data-a="denovo">Do começo</button>' : ''}${y ? `<button class="op" data-a="laco" aria-pressed="${!!S.laco}">${S.laco ? 'Repetindo' : 'Repetir trecho'}</button><button class="op" data-a="ajustes" aria-pressed="${!!S.ajuste}">Ajustes</button>` : ''}</div>${S.ajuste ? `<div class="toms"><button class="op" data-a="aj:-1">Mais tarde</button><b>${!y.aj ? 'No tempo' : Math.abs(y.aj).toFixed(1).replace('.', ',') + ' s ' + (y.aj > 0 ? 'mais cedo' : 'mais tarde')}</b><button class="op" data-a="aj:1">Mais cedo</button></div>${y.sq ? `<div class="toms"><button class="op" data-a="tomg:-1">Tom abaixo</button><b>${y.tom ? (y.tom > 0 ? '+' : '') + y.tom : 'Tom da cifra'}</b><button class="op" data-a="tomg:1">Tom acima</button></div>` : ''}<button class="b sec" data-a="${rota[0] === 'grav' ? 'trazoutra' : 'reouve'}">${rota[0] === 'grav' ? 'Trocar a gravação' : 'Escutar de novo'}</button>${rota[0] === 'video' ? '<button class="b sec" data-a="yttroca">Trocar de vídeo</button>' : ''}` : ''}`;
    return;
  }
  const sug = S.m.pronta?.video, h = {
    traz: () => S.lendo ? `<h1>Aprendendo a música</h1><p id="lendo">${S.lendo}</p><div class="tempo"><i id="falta" style="transform:scaleX(0)"></i></div>`
      : `<h1>Toque com a gravação original</h1><p>${S.sumiu ? 'O arquivo não está mais neste aparelho. Traga de novo.' : 'Escolha o arquivo da música. Em segundos eu acho cada acorde e as notas descem junto com ela.'}</p><label class="b pri arq">Escolher o arquivo<input type="file" id="arq" accept="audio/*,.mp3,.m4a,.aac,.wav,.flac"></label><p class="sub">MP3 ou M4A que você comprou ou tirou de CD. Fica só neste aparelho. Downloads do Spotify e do Apple Music são travados e não abrem.</p><h2>Não tem o arquivo?</h2><a class="b sec" href="#video-${esc(id)}">Usar um vídeo do YouTube</a><a class="b sec" href="#tocar-${esc(id)}">Tocar com a base de samba</a>`,
    escolhe: () => `<h1>Toque com seus ídolos</h1><p>${S.m.pronta?.s ? 'A pista desta música já está pronta. Só falta escolher o vídeo.' : 'O vídeo toca, eu escuto uma vez e monto a pista. Você não marca nada.'}</p>${sug ? `<button class="b pri" data-a="ytusa:${sug[0]}">Usar o vídeo sugerido</button><p class="sub">${esc(sug[1])}</p>` : ''}<label for="yl">${sug ? 'Ou cole outro link do YouTube' : 'Link do YouTube'}<input id="yl" inputmode="url" autocapitalize="off" autocorrect="off" placeholder="https://youtu.be/…"></label><button class="b ${sug ? 'sec' : 'pri'}" data-a="ytcola">Usar este link</button><a class="b sec" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(S.m.titulo + ' ' + (S.m.artista || ''))}">Procurar no YouTube</a><a class="b sec" href="#grav-${esc(rota[1])}">Tenho o arquivo da música</a>`,
    ouve: () => S.fr ? `<h2>Estou ouvindo a música</h2><p id="cont">${on ? 'Deixe tocar até o fim.' : 'Toque no vídeo para começar.'}</p>${ouvido('Ouvindo…')}<button class="b sec" data-a="jachega" id="chega" ${S.fr.length > 600 ? '' : 'hidden'}>Já chega, montar a pista</button>` : '<h2>Deixe tocar uma vez</h2><p>Esta gravação é nova para mim. Sem fone e com o volume alto. Eu escuto pelo microfone, acho cada acorde e monto a pista. Da próxima vez já está pronta.</p><button class="b pri" data-a="ouve">Ouvir e sincronizar</button><button class="b sec" data-a="yttroca">Escolher outro vídeo</button>',
    duvida: () => '<h1>Essa gravação não bate com a cifra</h1><p>Pode ser outra versão, ou a cifra ter erro. Dá para tentar, mas as notas podem cair fora da hora.</p><button class="b pri" data-a="outra">Escolher outra gravação</button><button class="b sec" data-a="mesmo">Tentar assim mesmo</button>',
    fone: () => S.fone === 'vaza' ? '<h2>Estou ouvindo a música pelo microfone</h2><p>A nota tem que ser só sua. Ponha o fone, confira se o som saiu nele e teste de novo.</p><button class="b pri" data-a="medefone">Testar de novo</button><button class="b sec" data-a="semnota">Tocar sem nota</button>'
      : S.fone ? `<h2>${S.fone === 'silencio' ? 'Fique em silêncio um instante' : 'Agora a música, ainda sem tocar'}</h2>${ouvido('Conferindo o fone…')}<button class="b sec" data-a="semnota">Cancelar</button>`
      : '<h2>Para valer nota, use fone</h2><p>A música fica no seu ouvido e eu escuto só o banjo. Com fio funciona melhor.</p><button class="b pri" data-a="medefone">Estou de fone</button><button class="b sec" data-a="semnota">Agora não</button>',
    nota: () => (S.res?.n ? boletim(S.res, !!sinc()) : `<h1>${S.cabou ? 'Da primeira à última troca' : 'Boa! Amanhã tem mais'}</h1>`) + `${S.pts ? `<p><b>${S.pts.p.toLocaleString('pt-BR')} pontos.</b> Maior sequência: ${S.pts.max}.</p>` : ''}${noTreino() ? '<a class="b pri" href="#hoje">Continuar o treino de hoje</a>' : ''}<button class="b ${noTreino() ? 'sec' : 'pri'}" data-a="denovo">Tocar de novo</button>${S.pior ? `<button class="b sec" data-a="treinapior:${S.pior}">Treinar a troca mais lenta</button>` : ''}`
  }[f];
  if (h) el.innerHTML = '<div class="corpo">' + h() + '</div>';
}
function tela() { // canvas no tamanho certo para a nitidez do aparelho
  const c = $('#pista'); if (!c) return null; const r = Math.min(3, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return null;
  if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); } const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); return { x, w, h };
}
Q.tocar = Q.grav = Q.video = () => {
  const F = S.F; if (!F) return; if (rota[0] === 'tocar') Som.banda.gira(); const y = sinc(), agora = performance.now();
  if (S.fase === 'ouve' && S.fr && Som.ligado()) {
    mostraNivel(Som.nivel()); if (!Video.tocando() || agora - (S.uq || 0) < 85) return; S.uq = agora; const t = Video.tempo() - 0.09, [a, g] = Som.quadro(); if (t > 0) S.fr.push([t, a, g]);
    poe('#cont', 'Deixe tocar até o fim. ' + fala(t) + (Video.dura() ? ' de ' + fala(Video.dura()) : '')); if (S.fr.length > 600 && $('#chega')) $('#chega').hidden = false; return;
  }
  if (S.fase === 'fone' && S.fone && S.fone !== 'vaza' && Som.ligado()) { // prova do fone: com a música tocando, o microfone tem que continuar no silêncio
    const n = Som.nivel(); mostraNivel(n);
    if (S.fone === 'silencio') { S.sil.push(n); if (agora - S.ft > 1800) { S.sil.sort((a, b) => a - b); ruido = Math.max(0.0003, S.sil[S.sil.length >> 1]); S.fone = 'som'; S.som = []; S.ft = 0; F.vai(y.t[y.t.length >> 1][0]); F.toca(); pintaPalco(); } return; }
    if (!F.tocando()) return; S.ft ||= agora; if (agora - S.ft > 700) S.som.push(n); if (agora - S.ft < 4200) return;
    S.som.sort((a, b) => a - b); if (S.som[Math.floor(S.som.length * 0.8)] > Math.max(0.0012, ruido * 2.2)) { S.fone = 'vaza'; F.pausa(); return pintaPalco(); }
    S.fone = null; S.fase = 'toca'; comecaNota(); F.vai(Math.max(0, S.linha[0].ini - 4 - ajuste())); pintaPalco(); return;
  }
  if (S.fase === 'toca' && S.fa && Som.ligado() && F.tocando()) acertaTempo(y, agora);
  if (S.fase !== 'toca' || !S.linha) return; const q = tela(); if (!q) return;
  const t = relogio(), on = F.tocando(), L = S.linha, k = Pista.desenha(q.x, { ...q, t, linha: L, marcas: S.marcas.filter((m) => m.t > t && m.t < t + 6), olha: 5.5 * Math.max(0.6, S.vel), canhoto: D.canhoto, acertos: S.ac, calmo: calmo() });
  if (S.laco && on && t >= S.laco[1]) { F.vai(S.laco[0] - 1.5 - ajuste()); if (S.av) comecaNota(); return; }
  if (on && S.av) {
    let c = null; const { n, novo } = ataque(); S.av.quadro(t, n, limiar(), () => (c = Som.notas())); const e = L[k];
    if (e && c && !S.ac[k]) { if (novo && t - e.ini > 0.03) S.bateu = k; const r = M.confere(c, e.pos); S.bons = S.kb === k && r.limpo ? S.bons + 1 : r.limpo ? 1 : 0; S.kb = k; if (S.bons >= 3 && (S.bateu === k || t - e.ini > 0.25)) { S.ac[k] = 1; const p = S.pts; p.seq++; p.max = Math.max(p.max, p.seq); p.p += 100 * Math.min(4, 1 + Math.floor(p.seq / 8)); D.sabe[e.pos.id] = (D.sabe[e.pos.id] || 0) + 1; } }
  }
  if (k !== S.kv) {
    if (S.av && k > 0 && S.kv === k - 1 && !S.ac[k - 1]) S.pts.seq = 0; S.kv = k; const e = L[k]; let j = Math.max(0, k + 1); while (e && L[j] && L[j].pos.id === e.pos.id) j++;
    poe('#ag', e ? e.pos.nome : L[0].pos.nome); poe('#dp', e ? L[j] ? 'depois ' + L[j].pos.nome : 'última' : 'primeiro acorde');
    if (rota[2] && k >= 2 * S.porVolta && !S.marcou) { S.marcou = true; D.partes[rota[1] + rota[2]] = 1; marcaHoje('parte'); treinou(); }
  }
  poe('#placar', k < 0 && on ? 'Entra em ' + Math.max(1, Math.ceil((L[0].ini - t) / S.vel)) : S.av ? S.pts.p.toLocaleString('pt-BR') + (S.pts.seq > 1 ? ' ×' + S.pts.seq : '') : rota[2] ? 'Volta ' + (Math.floor(Math.max(0, k) / S.porVolta) + 1) : Math.max(0, k) + 1 + ' de ' + L.length);
  if (on && t > L[L.length - 1].fim + 0.3) { S.cabou = true; termina(); }
};
function comecaNota() { S.av = Nota.novo(S.linha.map((e, i) => ({ ...e, i }))); S.pts = { p: 0, seq: 0, max: 0 }; S.ac = {}; S.kv = -2; }
function termina() {
  const ate = relogio(), id = rota[1]; S.F.pausa(); S.res = null; S.pior = '';
  if (S.av) {
    const r = S.av.fim(ate); S.av = null; Som.desliga(); Som.banda.so = false; r.total = rota[2] ? 0 : S.linha.length;
    if (r.n > 3) { S.res = r; guardaNota(r); const pior = {}; r.l.forEach((x, j) => { const a = r.l[j - 1]; if (!a || a.pos.id === x.pos.id || x.tipo === 'mudo') return; const s = x.tipo === 'atraso' ? x.atraso + 0.6 : x.tipo === 'certo' ? 0.6 : 1.5; guardaTroca([a.pos, x.pos], s); (pior[a.pos.id + '>' + x.pos.id] ??= []).push(s); }); const p = Object.entries(pior).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length]).sort((a, b) => b[1] - a[1])[0]; if (p?.[1] > 0.7 && !CURSO[id]) S.pior = p[0]; }
  }
  if (S.cabou) { marcaHoje('musica'); feito('tocar-' + id); treinou(); if (!S.res) S.m.pos.forEach((p) => (D.sabe[p.id] = (D.sabe[p.id] || 0) + 1)); salva(); }
  S.fase = 'nota'; pintaPalco(); scrollTo(0, 0);
}
function guardaSinc(r, extra) { // resultado do alinhador vira a pista desta gravação
  const m = D.musicas.find((x) => x.id === rota[1]); m[rota[0] === 'grav' ? 'grav' : 'yt'] = { ...(rota[0] === 'video' ? { v: m.yt.v } : {}), ...extra, tom: r.tom, t: r.t, fim: r.fim, T: r.T, aj: 0 }; salva();
  S.m = musica(rota[1], r.tom); S.m.m = m; montaLinha(); S.fr = null; S.lendo = ''; S.fase = r.folga > 0.055 && r.saltos < r.t.length * 0.12 && r.t.length > 5 ? 'toca' : 'duvida'; pintaPalco();
}
const paraSinc = () => S.m.ev.map((e) => ({ ac: e.ac, p: e.p, bar: e.bar || 1 }));
async function traz(arq) {
  const este = S, diz = (t, v) => { S.lendo = t; if (!$('#lendo')) pintaPalco(); poe('#lendo', t); if ($('#falta')) $('#falta').style.transform = `scaleX(${v})`; };
  diz('Abrindo o arquivo…', 0.03);
  try {
    const b = await arq.arrayBuffer(); let som; try { som = await new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100).decodeAudioData(b.slice(0)); } catch { throw Object.assign(Error(), { nome: 'abre' }); }
    diz('Ouvindo a música…', 0.1); const q = await Sinc.ouve(Array.from({ length: Math.min(2, som.numberOfChannels) }, (_, i) => som.getChannelData(i)), som.sampleRate, (v) => este === S && diz('Ouvindo a música…', 0.1 + v * 0.75)); som = null; if (este !== S) return;
    diz('Achando os acordes…', 0.9); await new Promise((r) => setTimeout(r, 50)); const r = Sinc.alinha(q, paraSinc());
    await Gravacao.guarda(rota[1], { b, t: arq.type, n: arq.name }); try { navigator.storage?.persist?.(); } catch {} await Gravacao.monta(rota[1]); if (este !== S) return; S.sumiu = false; guardaSinc(r, { nome: arq.name });
  } catch (e) { if (este !== S) return; S.lendo = ''; pintaPalco(); avisa(e.nome === 'abre' ? 'Não consegui abrir esse arquivo. Se veio do Spotify ou do Apple Music, ele é travado.' : 'Não consegui guardar a música. Veja se há espaço no aparelho.'); console.warn(e); }
}
Object.assign(A, {
  toca() { if (!S.F.pronto()) return avisa('Ainda está carregando.'); S.comecou = true; const yy = sinc(); if (yy?.sq && yy.auto && !D.semMic && !S.av && !Som.ligado()) { const s = S; ligaMic().then((ok) => { if (s === S && ok) s.fa = []; else if (ok && s !== S) Som.desliga(); }); }
    S.F.velocidade(S.vel); S.F.toca(); const s = S; setTimeout(() => { if (s === S) pintaPalco(); }, 60); if (rota[0] === 'video') setTimeout(() => { if (s === S && S.fase === 'toca' && !Video.rodando()) avisa('Se o vídeo não começar, toque direto nele.'); }, 2000); },
  pausa() { if (S.fase !== 'toca' || !S.F.rodando()) return; S.F.pausa(); const s = S; setTimeout(() => { if (s === S) pintaPalco(); }, 60); },
  async valendo() { if (rota[0] !== 'tocar') { S.fase = 'fone'; S.fone = null; return pintaPalco(); } const s = S; if (!await ligaMic() || s !== S) return; Som.banda.so = true; comecaNota(); A.toca(); },
  async medefone() { const s = S; S.F.pausa(); if (!await ligaMic() || s !== S) return; S.sil = []; S.fone = 'silencio'; S.ft = performance.now(); pintaPalco(); },
  semnota() { S.F.pausa(); S.F.vai(0); S.av = S.fone = null; S.fase = 'toca'; Som.desliga(); pintaPalco(); },
  termina() { termina(); },
  denovo() { S.F.pausa(); S = {}; app.innerHTML = ''; pinta(); abrePalco(); },
  vel() { S.vel = S.vel >= 1 ? 0.5 : S.vel + 0.25; if (rota[0] === 'tocar') { D.vel = S.vel; salva(); } S.F.velocidade(S.vel); pintaPalco(); },
  laco() { if (S.laco) S.laco = null; else if (sinc()?.sq) { const L = S.linha, a = Math.floor(Math.max(0, S.kv) / 8) * 8; S.laco = [L[a].ini, L[Math.min(L.length, a + 8) - 1].fim]; } else { const L = S.linha, c = Math.max(0, S.kv), ev = S.m.ev, g = trechoDe(ev[L[c].i]); let a = c, b = c + 1; while (a > 0 && L[a].i === L[a - 1].i + 1 && trechoDe(ev[L[a - 1].i]) === g) a--; while (b < L.length && L[b].i === L[b - 1].i + 1 && trechoDe(ev[L[b].i]) === g) b++; S.laco = [L[a].ini, L[b - 1].fim]; } pintaPalco(); },
  ajustes() { S.ajuste = !S.ajuste; pintaPalco(); }, aj(n) { const y = sinc(); y.aj = Math.round(((y.aj || 0) + n * 0.1) * 10) / 10; y.auto = 0; salva(); pintaPalco(); },
  tomg(n) { const y = sinc(); y.tom = ((y.tom || 0) + +n + 17) % 12 - 5; y.auto = 0; salva(); S.kv = -2; montaLinha(); pintaPalco(); },
  async ouve() { const s = S; Video.pausa(); if (!await ligaMic() || s !== S) return; S.fr = []; Video.vai(0); Video.velocidade(1); Video.toca(); pintaPalco(); },
  jachega() { const fr = S.fr; Video.pausa(); Som.desliga(); S.fr = null; const r = Sinc.alinha(fr, paraSinc()); Video.vai(0); if (!r.t.length) { avisa('Não ouvi a música. Aumente o volume e tire o fone.'); return pintaPalco(); } guardaSinc(r); },
  reouve() { const y = sinc(); y.t = []; y.sq = ''; y.fim = 0; y.proprio = 1; salva(); A.denovo(); }, mesmo() { S.fase = 'toca'; pintaPalco(); }, outra() { rota[0] === 'grav' ? A.trazoutra() : A.yttroca(); },
  trazoutra() { S.F.pausa(); S.fase = 'traz'; S.ajuste = false; pintaPalco(); },
  ytusa(v) { const m = D.musicas.find((x) => x.id === rota[1]); if (m.yt?.v !== v) m.yt = { v, tom: 0, t: [], aj: 0, meu: 1 }; salva(); A.denovo(); },
  ytcola() { const v = Video.lerLink($('#yl').value); if (!v) return avisa('Não reconheci esse link. Copie o endereço de um vídeo do YouTube.'); A.ytusa(v); },
  yttroca() { Video.fecha(); S = { troca: true }; app.innerHTML = ''; pinta(); abrePalco(); },
  ytir(t) { S.fase = 'toca'; S.comecou = true; S.av = null; pintaPalco(); S.F.vai(+t); A.toca(); }
});
let voltaDe = null, proxS = null, trava;
// botões principais presos embaixo: dá para pausar e avançar sem rolar
function prende() { if ($('.abas') || $('.nota')) return; const c = $('.corpo>.cresce:last-of-type') || [...app.querySelectorAll('.corpo>.cresce')].pop(); if (!c?.nextSibling) return; const d = document.createElement('div'); d.className = 'pe'; while (c.nextSibling) d.append(c.nextSibling); if (d.children.length) c.after(d); }
function pinta() { if (PALCO[rota[0]] && $('#din')) return pintaPalco(); const y = scrollY; app.innerHTML = (T[rota[0]] || T.inicio)(...rota.slice(1)); prende(); const c = $('.chips'), s = c && $('[aria-pressed=true]', c); if (s) c.scrollLeft = s.offsetLeft - 40; app.classList.toggle('comabas', !!$('.abas')); scrollTo(0, y); }
const veste = () => document.documentElement.classList.toggle('grande', !!D.grande);
async function abre() {
  const h = decodeURIComponent(location.hash.slice(1)), p = h.split('-'); rota = h ? [p[0], p[1], p.slice(2).join('-').replace('~', '>')].filter(Boolean) : ['inicio'];
  if (h === '') { if (D.hoje) D.hoje.on = false; }
  if (rota[0] === 'acervo' && rota[1]) { history.replaceState(null, '', '#musicas'); rota = ['musicas']; Acervo.abre(h.slice(7)).then((n) => { if (rota[0] === 'musicas') pinta(); avisa(n + ' músicas abertas neste aparelho.'); }, () => avisa('Não consegui abrir o acervo com esse link.')); }
  if (rota[0] !== 'afinador') voltaDe = null;
  Video.fecha(); Gravacao.fecha(); Som.banda.fecha(); S = proxS || {}; proxS = null; picoAntes = 0; quadro = Q[rota[0]] || null; Som.desliga();
  app.innerHTML = ''; pinta(); scrollTo(0, 0); if (PALCO[rota[0]]) abrePalco();
  try { if (quadro && navigator.wakeLock) trava ??= await navigator.wakeLock.request('screen'); else if (!quadro) { trava?.release(); trava = null; } } catch {}
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) { if (e.target.closest('a[href^="#"]')) Som.abre(); return; } Som.abre(); const [n, ...a] = b.dataset.a.split(':'); A[n](...a); });
document.addEventListener('input', (e) => { if (e.target.id === 'busca') { FILTRO.q = e.target.value; FILTRO.n = 40; $('#lista').innerHTML = listaH(); return; } if (e.target.id !== 'fx') return; const u = M.unicos(M.lerCifra(e.target.value)); poe('#achou', u.length ? 'Achei ' + u.length + ' acordes: ' + u.map(M.cifra).join(', ') : 'Ainda não achei acordes.'); });
addEventListener('hashchange', abre); document.addEventListener('change', (e) => { if (e.target.id === 'arq' && e.target.files[0]) traz(e.target.files[0]); });
document.addEventListener('visibilitychange', () => { if (document.hidden) S.F?.pausa(); }); document.addEventListener('visibilitychange', async () => { try { if (!document.hidden && quadro) trava = await navigator.wakeLock?.request('screen'); } catch {} });
addEventListener('som-parou', () => { trava = null; S.F?.pausa(); pinta(); });
let antes = performance.now();
(function gira(n) { const dt = Math.min(0.1, Math.max(0, (n - antes) / 1000)); antes = n; try { quadro?.(dt); } catch (e) { console.error(e); quadro = null; } requestAnimationFrame(gira); })(antes);
veste(); abre(); Acervo.renova();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
}
