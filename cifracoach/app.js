// Telas do Cifra Coach. Músicas e ajustes ficam só neste aparelho (localStorage).
{
const M = Musica, $ = (s, p = document) => p.querySelector(s), app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- dados ----------
const CHAVE = 'cifracoach';
const D = { flip: false, facil: true, modo: 'espera', vel: 0.75, cheia: false, feito: {}, hist: {}, partes: {}, meio: {}, duvida: {}, sabe: { '7:M': 9 }, dias: {}, notas: {}, darNota: true, canhoto: false, grande: false, semMic: false, instr: 'banjo', nivel: 0, musicas: [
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
    e.p = ps; conta++; e.dur = m.dur?.[i] || PULSO * 8 * (e.bar || 1);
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
    avisa(e.name === 'NotFoundError' ? 'Não achei microfone neste aparelho.' : 'O microfone está bloqueado. Libere nos ajustes do navegador para este site. Dá para seguir tocando nos botões.');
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
  return `<div class="capa">${arte()}<a class="eng" href="#ajustes" aria-label="Ajustes"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg></a><h1 style="max-width:330px">${h ? (feitas === n ? 'Treino de hoje feito' : 'Seu treino de hoje') : esc(prox[1])}</h1><div class="etapas" role="img" aria-label="${feitas} de ${n} etapas feitas">${Array.from({ length: n }, (_, i) => `<i class="${i < feitas ? 'ok' : ''}"></i>`).join('')}</div><a class="b pri" href="#${h ? 'hoje' : prox[0]}">${feitas ? feitas === n ? 'Ver o treino' : 'Continuar' : 'Começar'}</a></div>
  <div class="corpo" style="padding-top:20px"><div class="semana" role="img" aria-label="Treinos nos últimos sete dias: ${dias.filter((d) => D.dias[d.toLocaleDateString('sv')]).length}">${dias.map((d) => { const ok = D.dias[d.toLocaleDateString('sv')]; return `<span><i class="${ok ? 'ok' : ''}">${ok ? '✓' : d.getDate()}</i>${['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d.getDay()]}</span>`; }).join('')}</div>
  ${pp?.m ? `<div class="dica"><h2>Aprenda ${pp.m.p.nome} e ${pp.m.ja ? 'toque mais ' + pp.m.ja + (pp.m.ja > 1 ? ' músicas' : ' música') : 'chegue mais perto de ' + pp.m.em + ' músicas'}</h2><p>${pp.abertas ? 'Hoje suas posições já dão para ' + pp.abertas + (pp.abertas > 1 ? ' músicas' : ' música') + ' do acervo.' : 'É a posição que mais aparece entre as que faltam para você.'}</p><button class="b" data-a="aprende:${pp.m.p.id}">Aprender ${pp.m.p.nome}</button></div>` : ''}
  <h2>${u ? 'Continuar tocando' : 'Suas músicas'}</h2><nav class="trilha">${(u ? [u, ...D.musicas.filter((m) => m.id !== u.id)] : D.musicas).slice(0, 3).map(minhaLinha).join('')}</nav><a class="b sec" href="#musicas">${Acervo.lista.length ? 'Ver as ' + totalMusicas() + ' músicas' : 'Ver todas as músicas'}</a></div>${abas('hoje')}`;
};
const AULAS = [['mao', 'Conheça a mão e o braço', 'Números, casas e cordas'], ['afinador', 'Afine o banjo', 'Sem isso, até o acorde certo soa errado'], ['montar', 'Sua primeira posição', 'Um dedo de cada vez'], ['trocar', 'Troque sem parar', 'O que fica, o que sai, o que entra'], ['tocar-samba2', 'Toque um samba', 'Só com duas posições'], ['tocar-samba3', 'Agora com três', 'Sol, Dó e Ré 7']];
T.aulas = () => `<div class="corpo" style="padding-top:calc(24px + env(safe-area-inset-top))"><h1>Aulas</h1><nav class="trilha">${AULAS.map(([k, t, x], i) => `<a href="#${k}"><span class="n ${D.feito[k] ? 'feito' : ''}">${D.feito[k] ? '✓' : i + 1}</span><span><b>${t}</b><small>${x}</small></span></a>`).join('')}</nav><h2>Preparar</h2><nav class="trilha"><a href="#escuta"><span class="n ${D.feito.escuta ? 'feito' : ''}">${D.feito.escuta ? '✓' : '?'}</span><span><b>Testar a escuta</b><small>Dez segundos, no lugar onde você treina</small></span></a><a href="#ajustes"><span class="n"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg></span><span><b>Ajustes</b><small>Canhoto, letra maior, ordem das cordas</small></span></a></nav></div>${abas('aulas')}`;
const FILTRO = { q: '', f: 'todas', n: 40 };
function achaMusicas() {
  const q = FILTRO.q.split(/\s+/).map(Acervo.chave).filter(Boolean), f = FILTRO.f, minhas = new Set(D.musicas.map((m) => m.id));
  const l = [...D.musicas.map((m) => ({ minha: m, ok: Prontas[m.id] || Acervo.pega(m.id)?.ok, b: Acervo.chave(m.titulo) + ' ' + Acervo.chave(m.artista || '') })), ...Acervo.lista.filter((x) => !minhas.has(x.id) && !(Acervo.chave(x.t) === 'conselho' || Acervo.chave(x.t) === 'coracaoradiante'))];
  return l.filter((x) => q.every((w) => x.b.includes(w)) && (f === 'todas' || (f === 'ok' ? x.ok : x.minha ? f === 'sei' ? musica(x.minha.id).pos.length && musica(x.minha.id).pos.every((p) => sei(p.id)) : musica(x.minha.id).pos.length && nivelDe(x.minha.id) === +f : f === 'sei' ? [...seqIds(x).keys()].every(sei) : x.n === +f))).sort((a, b) => !!b.minha - !!a.minha || ((f === 'todas' || f === 'ok') && !q.length ? !!b.ok - !!a.ok || a.n - b.n || a.p - b.p : 0));
}
const totalMusicas = () => { const { q, f } = FILTRO; FILTRO.q = ''; FILTRO.f = 'todas'; const n = achaMusicas().length; FILTRO.q = q; FILTRO.f = f; return n; };
const listaH = () => { const l = achaMusicas(); return (l.length ? `<p class="sub" aria-live="polite">${l.length} ${l.length > 1 ? 'músicas' : 'música'}</p><nav class="trilha">${l.slice(0, FILTRO.n).map((x) => x.minha ? minhaLinha(x.minha) : linhaMusica(x.id, x.t, x.a, x.p, x.n)).join('')}</nav>` : `<p>${FILTRO.f === 'sei' ? 'Ainda nenhuma. Faça as aulas e cada posição nova vai abrir músicas aqui.' : 'Não achei essa. Você pode trazer a cifra dela.'}</p>`) + (l.length > FILTRO.n ? '<button class="b sec" data-a="mais">Mostrar mais</button>' : ''); };
T.musicas = () => `<div class="corpo" style="padding-top:calc(24px + env(safe-area-inset-top))"><h1>Músicas</h1><input id="busca" type="search" aria-label="Buscar por música ou artista" placeholder="Música ou artista" value="${esc(FILTRO.q)}" autocapitalize="off" autocorrect="off"><div class="chips">${[['todas', 'Todas'], ['sei', 'Já sei tocar'], ['ok', 'Conferidas'], ['1', 'Fáceis'], ['2', 'Médias'], ['3', 'Difíceis']].map(([k, t]) => chip(t, FILTRO.f === k, 'filtro:' + k)).join('')}</div>
  ${Acervo.lista.length ? '' : `<div class="dica"><h2>Abra o acervo de samba e pagode</h2><label for="cod">Código do acervo<input id="cod" style="background:#fff;color:#16181A;border-color:#16181A" autocapitalize="off" autocorrect="off" autocomplete="off"></label><button class="b" data-a="acervo">Abrir</button></div>`}<div id="lista" style="display:grid;gap:12px">${listaH()}</div><button class="b sec" data-a="nova">Trazer outra cifra</button></div>${abas('musicas')}`;
const OPC = (k, l) => `<div class="escolha">${l.map(([v, t, x]) => `<button data-a="opcao:${k}:${v}" aria-pressed="${String(D[k]) === String(v)}">${t}${x ? `<small>${x}</small>` : ''}</button>`).join('')}</div>`;
T.bemvindo = () => {
  const p = S.bv || 0, pt = `<div class="etapas" role="img" aria-label="Tela ${p + 1} de 4">${[0, 1, 2, 3].map((i) => `<i class="${i <= p ? 'ok' : ''}" style="${i > p ? 'background:var(--sup2)' : ''}"></i>`).join('')}</div>`;
  if (!p) return `<div class="capa">${arte()}<h1>Toque samba no banjo vendo onde vai cada dedo</h1></div><div class="corpo" style="padding-top:20px"><div class="tres"><div>${bola(1)}<span><b>Você vê.</b> O braço mostra a casa, a corda e o dedo. Não precisa saber ler cifra.</span></div><div>${bola(2)}<span><b>Você toca.</b> A música espera você acertar antes de seguir.</span></div><div>${bola(3)}<span><b>Você melhora.</b> No fim, uma nota de 0 a 10 mostra onde errou e o que treinar.</span></div></div><div class="cresce"></div><div class="fila"><button class="b sec" data-a="bvfim">Pular</button><button class="b pri" data-a="bv:1">Vamos lá</button></div></div>`;
  const tela = [, ['Qual é o seu instrumento?', 'O app usa quatro cordas afinadas em ré, sol, si, ré.', OPC('instr', [['banjo', 'Banjo de quatro cordas'], ['cavaco', 'Cavaquinho', 'Tem a mesma afinação e as mesmas posições']])],
    ['Como é mais confortável para você?', 'Dá para mudar depois, em Ajustes.', '<h2>Mão que faz a batida</h2>' + OPC('canhoto', [[false, 'Direita'], [true, 'Esquerda', 'O braço aparece espelhado']]) + '<h2>Tamanho da letra</h2>' + OPC('grande', [[false, 'Normal'], [true, 'Maior']]) + '<h2>Quem passa para a próxima posição</h2>' + OPC('semMic', [[false, 'O app escuta e passa sozinho', 'O som não é gravado nem sai do aparelho'], [true, 'Eu toco num botão', 'Sem microfone. Neste modo não há nota']])],
    ['Por onde você quer começar?', '', OPC('nivel', [[0, 'Nunca toquei', 'Começamos pela mão e pelos números dos dedos'], [1, 'Já faço algumas posições', 'Afinamos e vamos direto treinar as trocas'], [2, 'Já toco músicas', 'Escolha uma música e toque']])]][p];
  return `<div class="corpo" style="padding-top:calc(24px + env(safe-area-inset-top))">${pt}<h1>${tela[0]}</h1>${tela[1] ? `<p>${tela[1]}</p>` : ''}${tela[2]}<div class="cresce"></div><div class="fila"><button class="b sec" data-a="bv:${p - 1}">Voltar</button><button class="b pri" data-a="${p === 3 ? 'bvfim' : 'bv:' + (p + 1)}">${p === 3 ? 'Começar' : 'Continuar'}</button></div></div>`;
};
T.ajustes = () => topo('', 'Ajustes') + `<div class="corpo"><h2>Mão que faz a batida</h2>${OPC('canhoto', [[false, 'Direita'], [true, 'Esquerda', 'O braço aparece espelhado']])}<h2>Tamanho da letra</h2>${OPC('grande', [[false, 'Normal'], [true, 'Maior']])}<h2>Corda 1 no desenho</h2>${OPC('flip', [[false, 'Em cima'], [true, 'Embaixo', 'Como você vê olhando de frente para o banjo']])}<h2>Quem passa para a próxima posição</h2>${OPC('semMic', [[false, 'O app escuta'], [true, 'Eu toco num botão', 'Sem microfone e sem nota']])}<h2>Posições</h2>${OPC('facil', [[true, 'Simplificadas', 'Menos dedos, para começar'], [false, 'Como na cifra']])}<a class="b sec" href="#escuta">Testar a escuta</a><button class="b sec" data-a="rever">Ver a apresentação de novo</button></div>`;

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
  return { h, m, l: [['afina', 'Afinar', 'As quatro cordas', 'afinador'], a && b && ['troca', a.nome + ' → ' + b.nome, 'Um minuto de troca, sem pressa', 'trocar-' + h.id + '-' + h.par.replace('>', '~')], ['parte', m.partes[h.p]?.nome || 'Uma parte', 'Duas voltas, a música espera você', 'tocar-' + h.id + '-p' + h.p], ['musica', m.titulo + ' inteira', 'Do começo ao fim', 'tocar-' + h.id]].filter(Boolean) };
}
T.hoje = () => {
  const { h, m, l } = planoHoje(), prox = l.find((x) => !h.ok[x[0]]); h.on = true; salva();
  return topo('', 'Treino de hoje') + `<div class="corpo"><h1>${prox ? (Object.keys(h.ok).length ? 'Agora: ' + esc(prox[1]) : 'Quatro etapas curtas') : 'Treino feito'}</h1><p>${prox ? 'Pare quando quiser. O que já fez fica marcado.' : 'As pontas dos dedos ardem no começo, é normal. Descanse e volte amanhã.'}</p>
  <nav class="trilha">${l.map(([k, t, s, r], i) => `<a href="#${esc(r)}"><span class="n ${h.ok[k] ? 'feito' : ''}">${h.ok[k] ? '✓' : i + 1}</span><span><b>${esc(t)}</b><small>${s}</small></span></a>`).join('')}</nav>
  <h2>Música do treino</h2><div class="chips">${D.musicas.slice(0, 12).filter((x) => musica(x.id).ev.length).map((x) => chip(x.titulo, x.id === h.id, 'trocahoje:' + x.id)).join('')}</div><div class="cresce"></div>${prox ? `<a class="b pri" href="#${esc(prox[3])}">${Object.keys(h.ok).length ? 'Continuar' : 'Começar'}</a>` : '<a class="b pri" href="#">Voltar ao início</a>'}</div>`;
};
T.escuta = () => {
  const d = S.des?.length ? S.des.reduce((a, b) => a + b, 0) / S.des.length : 0, on = Som.ligado();
  const t = !on ? ['Será que eu ouço bem o seu banjo?', 'Faça este teste no lugar onde você treina. Leva dez segundos e evita que eu diga que errou quando você acertou.']
    : S.pronto ? (S.vezes >= 3 ? ['Estou ouvindo bem', Math.abs(d) > 20 ? 'Mas o banjo está um pouco ' + (d < 0 ? 'grave' : 'agudo') + '. Vale afinar antes de treinar.' : 'Pode treinar sem tocar no celular: a música anda quando você acerta.'] : ['Ouvi ' + S.vezes + ' de ' + S.tent, Math.abs(d) > 20 ? 'O banjo parece desafinado. Afine e teste de novo.' : 'Chegue o celular mais perto, a uns dois palmos do banjo, e afaste ventilador ou TV. Se não melhorar, treine pelo botão "Toquei".'])
    : !S.medido ? ['Fique em silêncio', 'Estou medindo o barulho do lugar.'] : ['Toque as cordas soltas, três vezes', 'As quatro cordas para baixo, sem nenhum dedo no braço. Espere um pouco entre uma e outra.'];
  return topo('', 'Teste da escuta') + `<div class="corpo"><h1>${t[0]}</h1><p>${t[1]}</p>${on && !S.pronto ? ouvido(S.medido ? '<span id="cont">0 de 3</span>' : 'Silêncio…') : ''}<div class="cresce"></div>${!on ? '<button class="b pri" data-a="mic">Começar o teste</button>' : S.pronto ? `<button class="b sec" data-a="reteste">Testar de novo</button>${Math.abs(d) > 20 ? '<a class="b pri" href="#afinador">Afinar</a>' : '<a class="b pri" href="#">Pronto</a>'}` : ''}</div>`;
};
T.mao = () => topo('aulas', 'Aula 1') + `<div class="corpo"><h1>Cada dedo tem um número e uma cor</h1><div class="fila" style="gap:16px">${mao(170)}<div><p><b>1</b> indicador</p><p><b>2</b> médio</p><p><b>3</b> anelar</p><p><b>4</b> mindinho</p></div></div>
  <p>Mão ${D.canhoto ? 'direita' : 'esquerda'}, palma virada para você. O número no braço diz <b>qual dedo</b> e <b>onde</b>.</p>${braco(P('D7'), { ate: 1 })}
  <p><b>Aqui:</b> dedo 1 na casa 1, corda 2. Aperte perto do ferrinho da ${D.canhoto ? 'esquerda' : 'direita'}, com a ponta do dedo. Os ferrinhos se chamam trastes. A corda 1 é a mais fina, perto do chão.</p>
  <button class="b sec" data-a="flip">${D.flip ? 'Pôr a corda 1 em cima' : 'Está ao contrário para mim? Virar as cordas'}</button><div class="cresce"></div><button class="b pri" data-a="feito:mao:afinador">Entendi</button></div>`;

T.montar = (id, par) => {
  const uma = id === 'so' && daId(par), m = id && !uma && musica(id), lista = uma ? [uma] : m ? m.pos : BASICAS; if (!lista.length) return T.musica(id);
  S.i ??= 0; S.k ??= 0; S.lista = lista; S.volta = id;
  const p = S.p = lista[Math.min(S.k, lista.length - 1)], ns = dedos(p), fim = S.i >= ns.length, n = ns[S.i], o = !fim && ondeEsta(p, n);
  S.ok ??= [false, false, false, false]; S.fim = fim;
  return topo(m && !m.curso ? 'musica-' + id : 'aulas', m ? m.titulo : uma ? 'Posição nova' : 'Aula 3') + `<div class="corpo"><div class="chips">${lista.map((x, i) => chip(x.nome, i === S.k, 'pos:' + i)).join('')}</div>
  <div class="fila" style="align-items:baseline"><span class="nome">${p.nome}</span><span class="sub">nas cifras: ${esc(p.cifra)}</span></div>${braco(p, { ate: fim ? 4 : n, j: janela(p) })}
  ${fim ? `<h2>${ns.length ? 'Toque uma corda de cada vez' : 'Nenhum dedo. Toque uma corda de cada vez'}</h2><div class="ticks">${[0, 1, 2, 3].map((i) => `<button data-a="corda:${i}" id="tk${i}" class="${S.ok[i] ? 'ok' : ''}">Corda ${4 - i}<small>${M.NOTAS[p.midi[i] % 12]}</small></button>`).join('')}</div>
   ${Som.ligado() ? ouvido('Estou ouvindo. Comece pela corda 4.') : '<button class="b pre" data-a="mic">Conferir com o microfone</button>'}<p class="sub">Alguma abafou? Aperte mais perto do ferrinho e levante a curva do dedo. Toque num quadro para ouvir a nota certa.</p>`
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
T.afinador = () => `<div class="corpo" style="padding-top:calc(24px + env(safe-area-inset-top))"><h1 id="afn">${Som.ligado() ? 'Toque uma corda' : 'Vamos afinar corda por corda'}</h1><div class="agulha"><div class="meio"></div><div class="pino" id="pino" style="visibility:hidden"></div></div><p id="afd" style="min-height:48px;font-weight:700;font-size:19px">${Som.ligado() ? 'Deixe o celular perto do banjo.' : D.semMic ? 'Toque num quadro para ouvir a nota. Gire a tarraxa até a sua corda soar igual.' : 'Preciso do microfone para ouvir o banjo. O som não sai do aparelho.'}</p>
  <div class="ticks">${[0, 1, 2, 3].map((i) => `<button data-a="alvo:${i}" id="tk${i}" class="${S.alvo === i ? 'sel' : ''} ${S.ok?.[i] ? 'ok' : ''}">Corda ${4 - i}<small>${['Ré grave', 'Sol', 'Si', 'Ré agudo'][i]}</small></button>`).join('')}</div><p class="sub">${S.alvo == null ? 'Reconheço a corda sozinho. Toque num quadro para ouvir a nota e afinar só aquela corda.' : 'Afinando só a corda ' + (4 - S.alvo) + '. Toque nela de novo para voltar ao automático.'}</p><div class="cresce"></div>${Som.ligado() ? '<button class="b pri" data-a="afinou">Pronto</button>' : (D.semMic ? '' : '<button class="b pri" data-a="mic">Ligar o microfone</button>') + `<button class="b ${D.semMic ? 'pri' : 'sec'}" data-a="afinou">Meu banjo já está afinado</button>`}</div>${abas('afinador')}`;
T.musica = (id) => {
  const m = musica(id); if (!m) return T.inicio();
  const busca = 'https://www.cifraclub.com.br/?q=' + encodeURIComponent(m.titulo + ' ' + (m.artista || ''));
  if (S.edita || (!m.texto && !m.pronta)) return topo(m.texto || m.pronta ? 'musica-' + id : 'musicas', m.texto || m.pronta ? 'Editar' : 'Trazer a cifra') + `<div class="corpo"><h1>Cole a cifra. Você recebe dedos.</h1><p>Abra a música no <a href="${busca}" target="_blank" rel="noopener">Cifra Club</a>, copie a cifra inteira e cole aqui. Serve a de cavaquinho ou a de violão.</p>
   <label for="ft">Música<input id="ft" value="${esc(m.titulo)}"></label><label for="fa">Quem toca<input id="fa" value="${esc(m.artista)}"></label><label for="fx">Cifra<textarea id="fx" spellcheck="false" autocapitalize="off" autocorrect="off" placeholder="G            D7&#10;Letra da música…">${esc(m.texto)}</textarea></label><p id="achou" class="sub" aria-live="polite">A cifra fica só neste aparelho.</p><div class="cresce"></div><button class="b pri" data-a="guarda">Guardar</button><button class="b sec" data-a="apaga">${S.apaga ? 'Toque de novo para confirmar' : 'Tirar das minhas músicas'}</button></div>`;
  return topo('musicas', m.artista || 'Músicas') + `<div class="corpo"><h1>${esc(m.titulo)}</h1>${D.afinado === dia() ? '' : '<div class="depois fila"><span class="cresce"><b>Ainda não afinou hoje.</b> Banjo desafinado derruba a nota.</span><button class="op" data-a="afinaja">Afinar</button></div>'}${D.meio[id] ? `<a class="b pri" href="#tocar-${id}">Continuar da troca ${D.meio[id].i + 1}</a><button class="b sec" data-a="docomeco">Tocar do começo</button>` : `<a class="b pri" href="#tocar-${id}">Tocar inteira</a>`}<a class="b pre" href="#video-${id}">Tocar com o vídeo</a><div class="fila"><a class="b sec" href="#montar-${id}">Aprender posições</a><a class="b sec" href="#trocar-${id}">Treinar trocas</a></div>
  ${recorde(id) != null ? `<div class="nota"><b>${virg(recorde(id))}</b><div><h2>Sua melhor nota</h2><p>Com a música inteira.</p></div></div>` : (D.notas[id] || []).length ? '<p class="sub">Você já treinou pedaços desta música. A nota dela aparece quando tocar até o fim.</p>' : ''}<h2>Treinar por partes</h2><nav class="trilha" >${m.partes.map((p, i) => p.ev.length < 2 ? '' : `<a href="#tocar-${id}-p${i}"><span class="n ${D.partes[id + 'p' + i] ? 'feito' : ''}">${D.partes[id + 'p' + i] ? '✓' : i + 1}</span><span><b>${esc(p.nome)}</b><small>${new Set(p.ev.map((e) => e.pos.id)).size} posições, repete até você parar</small></span></a>`).join('')}</nav>
  <h2>${m.pos.length} posições</h2><div class="minis">${m.pos.map((p, i) => `<button class="mini" data-a="vermini:${i}"><b>${p.nome}</b>${braco(p, { mini: 1 })}<span class="sub">${janela(p).base ? 'a partir da casa ' + (janela(p).base + 1) : dedos(p).length ? dedos(p).length + (dedos(p).length > 1 ? ' dedos' : ' dedo') : 'Cordas soltas'}</span></button>`).join('')}</div>
  <h2>Tom</h2><div class="toms"><button class="op" style="font-size:24px" data-a="tom:-1" aria-label="Descer o tom">−</button><span><b>${m.original ? 'Igual ao da cifra' : Math.abs(m.tom) + (Math.abs(m.tom) > 1 ? ' semitons ' : ' semitom ') + (m.tom > 0 ? 'acima' : 'abaixo') + ' da cifra'}</b><br><small class="sub">${m.m.tom == null ? 'Escolhi o mais fácil para os dedos' : 'Escolhido por você'}</small></span><button class="op" style="font-size:24px" data-a="tom:1" aria-label="Subir o tom">+</button></div>
  <div class="fila"><button class="b sec" data-a="tomauto">Mais fácil</button><button class="b sec" data-a="tomzero">Tom da cifra</button></div>
  <button class="b sec" data-a="facil">${D.facil ? 'Posições simplificadas: ligado' : 'Posições simplificadas: desligado'}</button><a class="b sec" href="#tempo-${id}">${m.m.dur ? 'Marcar o ritmo de novo' : 'Marcar o ritmo das trocas'}</a><button class="b sec" data-a="edita">${m.pronta ? 'Usar outra cifra, com letra' : 'Editar a cifra'}</button>${m.pronta ? `<p class="sub fontes">${Prontas[id] || m.pronta.ok ? 'Acordes conferidos em' : 'Acordes de'} ${m.pronta.fontes.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(' e ')}. ${m.pronta.ritmo ? 'A duração de cada acorde vem de uma aula de cavaquinho.' : 'A duração de cada acorde é estimada. Para tocar com a gravação, marque o ritmo.'}</p>` : ''}</div>`;
};
const trecho = (e) => !e.linha ? (e.secao ? esc(e.secao) : '') : esc(e.linha.slice(0, e.de)) + '<b>' + (esc(e.linha.slice(e.de, e.ate)) || '&nbsp;') + '</b>' + esc(e.linha.slice(e.ate));
T.tempo = (id) => {
  const m = S.m ??= musica(id); if (!m?.ev.length) return T.musica(id);
  const e = m.ev[S.i ?? 0], n = m.ev[(S.i ?? 0) + 1];
  return topo('musica-' + id, 'Marcar o ritmo') + `<div class="corpo">${S.t0 ? `<div class="letra">${trecho(e)}</div><div class="nome">${e.pos.nome}</div>${n ? `<div class="depois"><b>Depois vem ${n.pos.nome}</b><div class="letra" style="min-height:0">${trecho(n)}</div></div>` : '<p><b>Última posição.</b></p>'}<div class="cresce"></div><button class="b pri" style="min-height:200px;font-size:28px" data-a="marca">${n ? 'Trocou!' : 'Acabou'}</button>`
    : `<h1>Ponha a gravação para tocar em outro aparelho</h1><p>Você só escuta e toca no botão a cada troca de acorde. Assim o app aprende o tempo da música.</p><p>São ${m.ev.length} trocas. Comece quando soar o primeiro acorde, <b>${e.pos.nome}</b>.</p><div class="cresce"></div><button class="b pri" style="min-height:120px" data-a="marca">Começou</button>`}</div>`;
};
T.tocar = (id, p) => {
  if (!S.m) { S.m = musica(id); const pt = S.m && p && S.m.partes[+p.slice(1)]; if (pt) { S.m = { ...S.m, ev: pt.ev, parte: pt.nome }; } if (!CURSO[id] && S.m) { dona(id); S.m = { ...S.m, m: D.musicas.find((x) => x.id === id) }; D.ultima = id; salva(); } }
  const m = S.m; if (!m?.ev.length) return T.musica(id);
  if (S.i == null && !p && D.meio[id]) { const g = D.meio[id]; if (g.i < m.ev.length) { S.i = S.retomou = g.i; if (g.c === jeito(m)) S.ant = g.l.filter((x) => x.i < g.i); } }
  if (S.fim) return resultado(id, m);
  S.i ??= 0; const e = m.ev[S.i], n = m.ev[S.i + 1], espera = D.modo === 'espera';
  let k = S.i + 1; while (m.ev[k] && m.ev[k].pos.id === e.pos.id) k++; const px = m.ev[k] || (m.parte && m.ev[0].pos.id !== e.pos.id ? m.ev[0] : null);
  if (D.foco) { // deitado, só o braço: tocar nele vale como o botão
    const H = Math.min(innerWidth, innerHeight) - 134;
    return `<div class="foco"><div class="fila"><span class="nome">${e.pos.nome}</span>${semDedo(e.pos)}<b id="conta" class="cresce">${S.i + 1} de ${m.ev.length}</b>${px ? `<span class="seguinte">Depois <b>${px.pos.nome}</b></span>` : '<span class="seguinte">Última</span>'}<button class="op" data-a="foco">Sair</button></div>
    <button class="toca" data-a="${espera ? 'toquei' : 'pausa'}" aria-label="${espera ? 'Toquei ' + e.pos.nome : S.on ? 'Pausar' : 'Começar'}">${braco(e.pos, { H, prox: espera && n ? (n.pos.id !== e.pos.id ? n.pos : null) : S.fantasma && n ? n.pos : null, j: janela(e.pos, px?.pos) })}</button>
    ${espera ? (Som.ligado() ? ouvido(S.falhas ? 'Tente de novo, sem pressa' : 'Toque. Eu passo quando soar certo.') : '<div class="fila"><button class="b pre" data-a="mic">Me ouvir pelo microfone</button><span class="sub cresce">ou toque no braço da tela para passar</span></div>') : S.on ? '<div class="pista"><div class="alvo"></div><div id="setas"></div></div>' : '<button class="b pri" data-a="pausa">Começar</button>'}</div>`;
  }
  const Hb = Math.max(140, Math.min(198, innerHeight / (D.grande ? 1.16 : 1) - (espera ? 484 : 478)));
  return topo(m.curso ? 'aulas' : 'musica-' + id, m.titulo + (m.parte ? ' · ' + m.parte : '')).replace('</div>', '<button class="op cheia" data-a="foco">Tela cheia</button></div>') + `<div class="corpo justo">${e.secao && e.linha ? `<div class="fila sub" style="font-weight:700"><span class="cresce">${esc(e.secao)}</span>${S.retomou === S.i ? '<button class="inline" data-a="docomeco">Do começo</button>' : ''}${m.parte ? `<span>Voltas: ${S.voltas || 0}</span>` : ''}</div>` : ''}<div class="letra" id="letra">${trecho(e)}</div><div class="fila"><span class="nome">${e.pos.nome}</span>${semDedo(e.pos)}<b id="conta" style="margin-left:auto">${S.i + 1} de ${m.ev.length}</b></div>
  ${braco(e.pos, { H: Hb, prox: espera && n ? (n.pos.id !== e.pos.id ? n.pos : null) : S.fantasma && n ? n.pos : null, j: janela(e.pos, px?.pos) })}
  <div class="depois"><b>${px ? 'Depois vem ' + px.pos.nome : 'Última posição'}</b><div class="movs">${px ? movs(e.pos, px.pos) : ''}</div></div>
  ${espera ? (Som.ligado() ? ouvido(S.falhas ? 'Tente de novo, sem pressa' : 'Toque as quatro cordas para baixo') : D.semMic ? '' : '<button class="b pre" data-a="mic">Me ouvir pelo microfone</button>') : `<div class="pista"><div class="alvo"></div><div id="setas"></div></div>`}
  <div class="cresce"></div>${espera ? `<button class="b pri" data-a="toquei">Toquei ${e.pos.nome}</button>` : `<button class="b pre" data-a="pausa">${S.on ? 'Pausar' : 'Começar'}</button>`}
  <div class="ops ${espera || D.semMic ? '' : 'cinco'}"><button class="op" data-a="modo">${espera ? 'Me espera' : 'Com ritmo'}</button>${espera ? '<button class="op" data-a="ouviracorde">Ouvir</button><button class="op" data-a="volta1">Voltar um</button>' : `<button class="op" data-a="vel">${D.vel * 100}% vel.</button><button class="op" data-a="cheia">${D.cheia ? 'Batida cheia' : 'Batida fácil'}</button>${D.semMic ? '' : `<button class="op" data-a="darnota" aria-pressed="${D.darNota && !micNegado}">${micNegado ? 'Sem mic.' : 'Dar nota'}</button>`}`}<button class="op" data-a="encerra">${espera || D.semMic ? 'Encerrar' : 'Fim'}</button></div></div>`;
};
// ---------- tocar com o vídeo ----------
// yt: { v: vídeo, tom: semitons em relação à cifra, t: [[segundo, troca]…], fim, aj: ajuste em segundos }
const trechoDe = (e) => e.secao || 'p' + e.p;
const yt = () => S.m.m.yt;
T.video = (id) => {
  const x = dona(id); if (!x) return T.inicio();
  S.m = musica(id, x.yt?.tom ?? 0); if (!S.m.ev.length) return T.musica(id);
  const sug = S.m.pronta?.video;
  if (!x.yt?.v || S.troca) return topo('musica-' + id, x.titulo) + `<div class="corpo"><h1>Toque junto com o vídeo</h1><p>O vídeo do YouTube toca aqui e o braço acompanha. Na primeira vez, você marca as trocas ouvindo.</p>${sug ? `<button class="b pri" data-a="ytusa:${sug[0]}">Usar o vídeo sugerido</button><p class="sub">${esc(sug[1])}</p>` : ''}<label for="yl">${sug ? 'Ou cole outro link do YouTube' : 'Link do YouTube'}<input id="yl" inputmode="url" autocapitalize="off" autocorrect="off" placeholder="https://youtu.be/…"></label><button class="b ${sug ? 'sec' : 'pri'}" data-a="ytcola">Usar este link</button><a class="b sec" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(x.titulo + ' ' + (x.artista || ''))}">Procurar no YouTube</a></div>`;
  return `<div class="palco" id="palco">${topo('musica-' + id, x.titulo)}<div id="vaga"></div><div id="din"></div></div>`;
};
function abreVideo() {
  const v = $('#vaga'); if (!v) return;
  S.fase ??= yt().t?.length > 1 && yt().fim ? 'toca' : yt().t?.length ? 'marca' : 'tom'; S.vel ??= 1; S.ve = -1; pintaVideo();
  Video.monta(v, yt().v, (q, d) => {
    if (q === 'erro') { S.erro = d; pintaVideo(); }
    if (q === 'estado' || q === 'pronto') { S.t0 = 0; S.erro = ''; pintaVideo(); }
    if (q === 'taxa') S.vel = d;
  });
}
function posVideo() { // última marca que já passou
  const t = yt().t, ag = Video.tempo() + (yt().aj || 0); let k = -1; while (k + 1 < t.length && t[k + 1][0] <= ag) k++;
  return { k, ag, prox: t[k + 1] };
}
function pintaVideo() {
  const ev = S.m.ev, y = yt(), t = y.t ??= [], el = $('#din'), palco = $('#palco'); if (!el) return;
  const foco = S.fase === 'toca' && D.foco; palco.className = 'palco' + (foco ? ' foco' : '');
  if (S.fase === 'nota') { el.innerHTML = S.res?.n ? boletim(S.res, true) + `<button class="b pri" data-a="ytnota">Tentar de novo</button><button class="b sec" data-a="ytfase:toca">Voltar a tocar</button>` : '<h2>Ainda não ouvi o bastante</h2><p>Toque pelo menos quatro trocas para ganhar uma nota.</p><button class="b pri" data-a="ytnota">Tentar de novo</button><button class="b sec" data-a="ytfase:toca">Voltar a tocar</button>'; return; }
  if (S.fase === 'fone') {
    const f = S.fone;
    el.innerHTML = f === 'vaza' ? '<h2>Estou ouvindo o vídeo pelo microfone</h2><p>Assim a nota sairia errada: eu confundiria a gravação com você. Ponha o fone de ouvido, confira se o som saiu nele e teste de novo.</p><button class="b pri" data-a="ytmede">Testar de novo</button><button class="b sec" data-a="ytfase:toca">Tocar sem nota</button>'
      : f ? `<h2>${f === 'silencio' ? 'Fique em silêncio um instante' : 'Agora o vídeo, ainda sem tocar'}</h2><p>${f === 'silencio' ? 'Medindo o barulho do lugar.' : 'Conferindo se o som dele não chega ao microfone.'}</p>${f === 'video' ? '<p id="empaca" hidden><b>O vídeo não começou sozinho.</b> Toque nele para começar.</p>' : ''}${ouvido('Ouvindo…')}<button class="b sec" data-a="ytfase:toca">Cancelar</button>`
      : '<h2>Para valer nota, use fone</h2><p>O vídeo toca no seu ouvido e o microfone do celular escuta só o banjo. Um fone com fio é o mais seguro. Antes de começar eu confiro, em poucos segundos.</p><button class="b pri" data-a="ytmede">Estou de fone, conferir</button><button class="b sec" data-a="ytfase:toca">Agora não</button>';
    return;
  }
  const play = `<button class="b ${S.fase === 'toca' ? 'pre' : 'sec'}" data-a="ytplay">${Video.rodando() ? 'Pausar' : 'Tocar o vídeo'}</button>`;
  if (S.erro) { palco.className = 'palco'; el.innerHTML = `<h2>${esc(S.erro)}</h2>${/conexão/.test(S.erro) ? '<button class="b pri" data-a="ytdenovo">Tentar de novo</button>' : ''}<button class="b ${/conexão/.test(S.erro) ? 'sec' : 'pri'}" data-a="yttroca">Escolher outro vídeo</button>`; return; }
  if (S.fase === 'tom') {
    const p = ev[0].pos;
    el.innerHTML = `<h2>O vídeo está no mesmo tom?</h2><p>Toque o vídeo, pause no primeiro acorde e compare com o do app. Se não combinar, mude até combinar.</p><div class="toms"><button class="op" style="font-size:24px" data-a="yttom:-1" aria-label="Descer o tom">−</button><span><span class="nome">${p.nome}</span><br><small class="sub">${y.tom ? Math.abs(y.tom) + ' semitom' + (Math.abs(y.tom) > 1 ? 's' : '') + (y.tom > 0 ? ' acima' : ' abaixo') + ' da cifra' : 'Tom da cifra'}</small></span><button class="op" style="font-size:24px" data-a="yttom:1" aria-label="Subir o tom">+</button></div><div class="fila">${play}<button class="b sec" data-a="ytouve">Ouvir ${p.nome}</button></div>${braco(p)}<button class="b pri" data-a="ytfase:${y.fim ? 'toca' : 'marca'}">Combina, continuar</button>`;
  } else if (S.fase === 'marca') {
    const c = t.length ? t[t.length - 1][1] : -1, a = ev[c], n = ev[c + 1], ini = a ? ev.findIndex((e, i) => trechoDe(e) === trechoDe(a) && i <= c && ev.slice(i, c).every((x) => trechoDe(x) === trechoDe(a))) : -1, pula = a ? ev.findIndex((e, i) => i > c && trechoDe(e) !== trechoDe(a)) : -1;
    S.ini = ini; S.pula = pula;
    el.innerHTML = `${a ? `<div class="fila"><span class="nome cresce">${a.pos.nome}</span><span class="sub">${esc(a.secao || 'Troca ' + (c + 1))}</span></div>` : `<h2>Marque as trocas ouvindo</h2><p>Toque o vídeo. Quando soar o primeiro acorde, <b>${ev[0].pos.nome}</b>, aperte o botão vermelho. Depois, um toque a cada troca.</p>`}
     ${Video.rodando() ? `<button class="b pri marcar" data-a="ytmarca:${n ? c + 1 : ini}">${a ? n ? 'Trocou para ' + n.pos.nome : 'Voltou para ' + ev[ini].pos.nome : 'Entrou ' + ev[0].pos.nome}${n?.secao && a && trechoDe(n) !== trechoDe(a) ? `<small>${esc(n.secao)}</small>` : ''}</button>` : `<button class="b pri marcar" data-a="ytplay">${a ? 'Continuar o vídeo' : 'Tocar o vídeo'}</button>`}
     ${a ? `<div class="fila"><button class="b sec" data-a="ytmarca:${ini}">Repetiu o trecho</button>${pula > 0 ? `<button class="b sec" data-a="ytmarca:${pula}">Pulou para ${esc(ev[pula].secao || 'o próximo trecho')}</button>` : ''}</div><div class="fila"><button class="b sec" data-a="yterrei">Errei, voltar</button><button class="b pre" data-a="ytfim">A música acabou</button></div><p class="sub">${t.length} ${t.length > 1 ? 'trocas marcadas' : 'troca marcada'}. Já está guardado: dá para parar e continuar outro dia.</p>` : ''}`;
  } else {
    const { k, prox } = posVideo(), e = ev[t[Math.max(0, k)][1]], n = prox && k >= 0 ? ev[prox[1]] : null, H = foco ? Math.min(innerWidth, innerHeight) - 74 : 0;
    S.kv = k; let q = k + 1; while (t[q] && ev[t[q][1]].pos.id === e.pos.id) q++; const dep = k < 0 ? null : t[q] && ev[t[q][1]];
    el.innerHTML = `<div class="v-nome fila"><span class="nome">${e.pos.nome}</span>${semDedo(e.pos)}<b id="conta" class="cresce"></b><span class="seguinte">${dep ? 'Depois <b>' + dep.pos.nome + '</b>' : ''}</span></div>
     <div class="v-braco">${braco(e.pos, { H: H || undefined, prox: S.fantasma && n && n.pos.id !== e.pos.id ? n.pos : null, j: janela(e.pos, dep?.pos) })}</div>
     <div class="v-ctl"><div class="tempo"><i id="falta"></i></div>${S.av ? `<div class="fila"><button class="b pri" data-a="ytfimnota">Parar e ver a nota</button></div>` : play}${!S.av && !foco && !D.semMic ? '<button class="b sec" data-a="ytnota">Tocar valendo nota</button>' : ''}<div class="ops"><button class="op" data-a="ytvel">${S.vel * 100}% vel.</button><button class="op" data-a="ytlaco" aria-pressed="${!!S.laco}">${S.laco ? 'Repetindo' : 'Repetir trecho'}</button><button class="op" data-a="ytfoco">${foco ? 'Sair' : 'Tela cheia'}</button><button class="op" data-a="ytajuste" aria-pressed="${!!S.ajuste}">Ajustes</button></div>
     ${S.ajuste && !foco ? `<p class="sub">Se o braço troca antes ou depois da música, corrija aqui.</p><div class="toms"><button class="op" data-a="ytaj:-1">Mais tarde</button><b>${(y.aj || 0) === 0 ? 'Sem ajuste' : Math.abs(y.aj).toFixed(1).replace('.', ',') + ' s ' + (y.aj > 0 ? 'mais cedo' : 'mais tarde')}</b><button class="op" data-a="ytaj:1">Mais cedo</button></div><div class="fila"><button class="b sec" data-a="ytfase:tom">Mudar o tom</button><button class="b sec" data-a="ytrefaz">${S.refaz ? 'Apagar e refazer?' : 'Marcar de novo'}</button></div><button class="b sec" data-a="yttroca">Trocar de vídeo</button>` : ''}</div>`;
  }
}
Q.video = () => {
  if (S.fase === 'fone' && S.fone && S.fone !== 'vaza' && Som.ligado()) { // prova do fone: com o vídeo tocando, o microfone tem que continuar no silêncio
    const n = Som.nivel(), t = performance.now(); mostraNivel(n);
    if (S.fone === 'silencio') { (S.sil ??= []).push(n); if (t - S.ft > 1800) { S.sil.sort((a, b) => a - b); ruido = Math.max(0.0003, S.sil[S.sil.length >> 1]); S.fone = 'video'; S.som = []; S.ft = 0; S.fv = t; const y = yt().t; Video.vai(y[y.length >> 1][0]); Video.toca(); pintaVideo(); } return; }
    if (!Video.tocando()) { if (t - S.fv > 3500 && $('#empaca')) $('#empaca').hidden = false; return; } S.ft ||= t; if (t - S.ft > 700) S.som.push(n); if (t - S.ft < 4200) return;
    S.som.sort((a, b) => a - b); const alto = S.som[Math.floor(S.som.length * 0.8)];
    if (alto > Math.max(0.0012, ruido * 2.2)) { S.fone = 'vaza'; Video.pausa(); pintaVideo(); return; }
    S.fone = null; S.fase = 'toca'; S.laco = null; S.acabou = false; const y = yt(); S.av = Nota.novo(y.t.map(([a, i], k) => ({ ini: a, fim: y.t[k + 1]?.[0] ?? y.fim, pos: S.m.ev[i].pos, i }))); Video.vai(y.t[0][0] - 4 - (y.aj || 0)); avisa('Tudo certo com o fone. Toque junto!'); pintaVideo(); return;
  }
  if (S.fase !== 'toca' || !$('#falta')) return;
  const { k, ag, prox } = posVideo(); if (S.av && Video.tocando()) { S.av.quadro(ag, ataque().n, limiar(), Som.notas); if (ag > yt().fim) return A.ytfimnota(); }
  const t = yt().t, fim = prox ? prox[0] : yt().fim, ini = k >= 0 ? t[k][0] : 0, falta = (fim - ag) / S.vel;
  if (S.laco && Video.tocando() && ag >= S.laco[1]) { Video.vai(S.laco[0] - 1 - (yt().aj || 0)); return; }
  const f = !!prox && falta < 2.5; if (k !== S.kv || f !== S.fantasma) { S.fantasma = f; pintaVideo(); }
  poe('#conta', k < 0 ? 'Entra em ' + Math.max(0, Math.ceil(falta)) : f ? 'Troca em ' + Math.max(1, Math.ceil(falta)) : prox ? 'Segure' : 'Fim');
  $('#falta').style.transform = `scaleX(${Math.max(0, Math.min(1, (ag - ini) / Math.max(0.1, fim - ini)))})`;
  if (!prox && ag > yt().fim && !S.acabou) { S.acabou = true; marcaHoje('musica'); }
};
const FITA = { certo: ['✓', 'certo'], atraso: ['›', 'chegou tarde'], falta: ['–', 'corda abafada'], errado: ['×', 'outra nota'], mudo: ['·', 'não ouvi'], pulou: ['»', 'passou pelo botão'] };
function boletim(x, comVideo) {
  const n = x.nota, pedaco = x.total && !inteira(x), frase = pedaco ? 'Nota só deste pedaço' : n >= 9 ? 'Muito bem tocado' : n >= 7 ? 'Está soando samba' : n >= 5 ? 'No caminho' : 'Vamos por partes';
  return `<div class="nota"><b aria-label="Nota ${virg(n)} de 10">${virg(n)}</b><div><h2>${frase}</h2><p>${x.certos} de ${x.n} ${x.n > 1 ? 'trocas certas' : 'troca certa'}${x.tipos.atraso ? ', ' + x.tipos.atraso + ' com atraso' : ''}.${pedaco ? ` Você tocou ${x.n} das ${x.total} trocas. Para valer como nota da música, toque até o fim.` : ''}</p></div></div>
  <div class="fita">${x.l.map((e) => `<button class="f-${e.tipo}" ${comVideo ? `data-a="ytir:${Math.max(0, e.ini - 3)}"` : 'disabled'} aria-label="${esc(e.pos.nome + ': ' + FITA[e.tipo][1])}">${FITA[e.tipo][0]}</button>`).join('')}</div><div class="legenda">${Object.keys(FITA).filter((k) => x.tipos[k]).map((k) => `<span><i class="f-${k}">${FITA[k][0]}</i>${FITA[k][1]}</span>`).join('')}</div>${comVideo ? '<p class="sub">Toque num quadradinho para ouvir aquele ponto no vídeo.</p>' : ''}
  ${x.erros.length ? '<h2>Onde melhorar</h2>' + x.erros.slice(0, 4).map((e) => `<div class="erro"><h2>${esc(e.titulo)}</h2><p>${esc(e.texto)}</p><button class="b sec" data-a="${e.tipo === 'atraso' && e.par ? 'treinapior:' + e.par : 'aprende:' + e.pos.id}">${e.tipo === 'atraso' && e.par ? 'Treinar a troca' : 'Rever a posição'}</button></div>`).join('') : ''}`;
}
function resultado(id, m) {
  const l = Object.entries(S.rec || {}).map(([k, v]) => ({ k, s: v.reduce((a, b) => a + b, 0) / v.length })).sort((a, b) => b.s - a.s).slice(0, 5), pior = l[0], max = pior?.s || 1;
  const nm = (k) => k.split('>').map((x) => m.pos.find((p) => p.id === x)?.nome).join(' → ');
  return topo(m.curso ? 'aulas' : 'musica-' + id, m.titulo) + `<div class="corpo">${S.res?.n ? boletim(S.res) : ''}<h1 ${S.res?.n ? 'style="font-size:22px"' : ''}>${pior ? 'A troca mais lenta foi ' + nm(pior.k) : S.i >= m.ev.length - 1 ? 'Você chegou ao fim' : 'Por hoje está bom'}</h1>${l.length ? `<h2>Tempo médio para trocar</h2><div style="display:grid;gap:14px">${l.map((x, i) => `<div class="linha"><span>${nm(x.k)}</span><span>${x.s.toFixed(1).replace('.', ',')} s</span><div><i style="width:${x.s / max * 100}%;${i ? '' : 'background:var(--verm)'}"></i></div></div>`).join('')}</div>` : ''}${m.parte ? `<p>Você deu <b>${S.voltas || 0}</b> ${S.voltas === 1 ? 'volta' : 'voltas'} em ${esc(m.parte.toLowerCase())}.</p>` : ''}<div class="cresce"></div>${noTreino() ? '<a class="b pri" href="#hoje">Continuar o treino de hoje</a>' : ''}${pior ? `<button class="b ${noTreino() ? 'sec' : 'pri'}" data-a="treinapior:${pior.k}">Treinar esta troca</button>` : ''}<button class="b sec" data-a="denovo">Tocar de novo</button></div>`;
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
function avanca() {
  const m = S.m, a = m.ev[S.i], b = m.ev[S.i + 1], agora = performance.now();
  if (S.i && m.ev[S.i - 1].pos.id !== a.pos.id && S.desde) { const s = (agora - S.desde) / 1000; if (s > 0.25 && s < 20) { guardaTroca([m.ev[S.i - 1].pos, a.pos], s); ((S.rec ??= {})[m.ev[S.i - 1].pos.id + '>' + a.pos.id] ??= []).push(s); } }
  S.desde = agora; S.falhas = 0; if (!b) return acaba(); S.i++; pinta(); pisca();
}
function guardaTroca([a, b], s) { const k = a.id + '>' + b.id, v = D.hist[k]; D.hist[k] = v ? v * 0.7 + s * 0.3 : s; treinou(); }
function treinou() { D.dias[dia()] = 1; salva(); }
function acaba() {
  const [, id, p] = rota; if (p && S.av) { S.res = S.av.fim(); S.av = null; if (S.res.nota !== null) avisa('Nota desta volta: ' + virg(S.res.nota)); }
  if (p) { S.voltas = (S.voltas || 0) + 1; if (S.voltas >= 2) { D.partes[id + p] = 1; marcaHoje('parte'); salva(); } S.i = 0; S.t = 0; S.desde = 0; pinta(); pisca(); return; }
  marcaHoje('musica'); S.fim = true; S.on = false; fechaNota(Infinity); esqueceMeio(); feito('tocar-' + rota[1]); pinta(); }
function fechaNota(ate) { // guarda a nota da vez
  const l = parcial(ate); if (l.length > (S.av ? 0 : 3)) S.res = Nota.resumo(l); S.av = null;
  if (S.res) S.res.total = rota[2] ? 0 : S.m.ev.length;
  guardaNota(S.res);
}
// só a música inteira vale como nota da música; pedaço e parte ficam marcados como treino
const inteira = (x) => !!x?.total && x.n >= x.total * 0.95;
const recorde = (id) => { const l = (D.notas[id] || []).filter((x) => x.t); return l.length ? Math.max(...l.map((x) => x.n)) : null; };
function guardaNota(x) { if (x?.nota != null && x.n > 3 && !CURSO[rota[1]]) { (D.notas[rota[1]] ??= []).push({ d: dia(), n: x.nota, t: inteira(x) ? 1 : 0 }); D.notas[rota[1]] = D.notas[rota[1]].slice(-30); treinou(); } }
// o que já foi avaliado até aqui, somando o que veio de antes de sair da música
function parcial(ate = tempoRitmo()) { const l = [...(S.av ? S.av.fim(ate).l : []), ...(S.reg || [])], tem = new Set(l.map((x) => x.i)); return [...(S.ant || []).filter((x) => !tem.has(x.i)), ...l].sort((a, b) => (a.v0 || 0) - (b.v0 || 0) || a.i - b.i); }
const jeito = (m) => m.tom + '|' + D.facil + '|' + m.ev.length;
function guardaMeio() { // saiu no meio: guarda o ponto e a nota até ali
  if (rota[0] !== 'tocar' || rota[2] || !S.m || S.fim || CURSO[rota[1]]) return;
  if (S.i > 0) { D.meio[rota[1]] = { i: S.i, c: jeito(S.m), l: parcial() }; salva(); } else if (D.meio[rota[1]]) { delete D.meio[rota[1]]; salva(); }
}
const esqueceMeio = () => { if (!rota[2] && D.meio[rota[1]]) { delete D.meio[rota[1]]; salva(); } };
function anota(x) { // vale a primeira tentativa de cada troca, por volta
  const v0 = S.voltas || 0; S.reg ??= []; if (S.reg.some((y) => y.i === S.i && y.v0 === v0)) return;
  S.reg.push({ i: S.i, v0, pos: S.m.ev[S.i].pos, ini: 0, atraso: 0, falta: [], ...x });
}
const tempoRitmo = () => S.m.ev.slice(0, S.i).reduce((a, e) => a + e.dur, 0) + (S.t || 0);
function avaliaRitmo() { let a = 0; return Nota.novo(S.m.ev.map((e, i) => ({ ini: a, fim: (a += e.dur), pos: e.pos, i }))); }
const PAD = { f: [0, 4], c: [0, 3, 4, 6, 7] };
Q.tocar = (dt) => {
  const m = S.m; if (!m || S.fim) return;
  if (D.modo === 'espera') { if (Som.ligado() && escutou(m.ev[S.i].pos)) { const { f, l } = S.passou; anota({ tipo: !f ? 'certo' : l?.length ? 'falta' : 'errado', v: !f ? 1 : f < 2 ? 0.7 : 0.4, falta: f ? l || [] : [] }); D.sabe[m.ev[S.i].pos.id] = (D.sabe[m.ev[S.i].pos.id] || 0) + 1; avanca(); }  return; }
  const pulso = PULSO, dur = (i) => m.ev[i].dur;
  if (S.on && S.conta > 0) { // contagem antes de começar
    const antes = Math.ceil(S.conta); S.conta -= dt * D.vel / (pulso * 4); if (antes !== Math.ceil(S.conta) || !S.contou) { S.contou = true; if (S.conta > 0) Som.surdo(Math.ceil(S.conta) % 2 === 1); }
    poe('#conta', S.conta > 0 ? 'Começa em ' + Math.ceil(S.conta) : 'Vai');
  } else if (S.on) {
    if (Som.ligado() && D.darNota) { S.av ??= avaliaRitmo(); S.av.quadro(tempoRitmo(), ataque().n, limiar(), Som.notas); }
    S.t = (S.t || 0) + dt * D.vel; S.p = (S.p || 0) + dt * D.vel / pulso;
    if (S.t >= dur(S.i)) { S.t -= dur(S.i); S.fantasma = false; if (S.i + 1 >= m.ev.length) { acaba(); if (S.fim) return; } else { S.i++; pinta(); } }
    const n = m.ev[S.i + 1], falta = (dur(S.i) - S.t) / D.vel;
    if (n && n.pos.id !== m.ev[S.i].pos.id) { if (falta < 2.5 && !S.fantasma) { S.fantasma = true; pinta(); } poe('#conta', falta < 3 ? 'Troca em ' + Math.ceil(falta) : 'Segure'); }
    const k = Math.floor(S.p); if (k !== S.k) { S.k = k; const b = k % 8; if (b === 0) Som.surdo(false); if (b === 4) Som.surdo(true); if (PAD[D.cheia ? 'c' : 'f'].includes(b) && !Som.ligado()) Som.acorde(m.ev[S.i].pos, b % 2, 0.1, 0.01); }
  }
  const g = $('#setas'), p = S.p || 0; if (!g) return;
  const vis = []; for (let k = Math.max(0, Math.floor(p) - 1); k < p + 9; k++) if (PAD[D.cheia ? 'c' : 'f'].includes(k % 8)) vis.push(k);
  while (g.children.length < vis.length) g.insertAdjacentHTML('beforeend', '<div class="seta"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#15120F" stroke-width="4"><path d="M12 3v17M5 13l7 7 7-7"/></svg></div>');
  const pv = calmo() ? Math.floor(p) : p;
  [...g.children].forEach((e, i) => { const k = vis[i]; e.style.display = k == null ? 'none' : ''; if (k == null) return; const up = k % 2 === 1; e.className = up ? 'seta sobe' : 'seta'; e.firstChild.style.transform = up ? 'rotate(180deg)' : ''; e.style.opacity = k < p - 0.4 ? 0.3 : 1; e.style.transform = `translateX(${60 + (k - pv) * 46}px)`; });
};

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
  guarda() { const x = $('#fx').value, t = $('#ft').value.trim(); if (!M.lerCifra(x).length) return avisa('Não achei acordes nesse texto. Cole a cifra com os acordes em cima da letra.'); S.edita = false; mexe((m) => { if (m.texto !== x) { delete m.dur; delete m.tom; if (m.yt) m.yt.t = []; } m.texto = x; m.titulo = t || 'Sem nome'; m.artista = $('#fa').value.trim(); }); scrollTo(0, 0); },
  apaga() { if (!S.apaga) { S.apaga = true; $('[data-a=apaga]').textContent = 'Toque de novo para confirmar'; return; } D.musicas = D.musicas.filter((m) => m.id !== rota[1]); salva(); vai('musicas'); },
  edita() { S.edita = true; pinta(); scrollTo(0, 0); },
  vermini(i) { S = {}; proxS = { k: +i }; vai('montar-' + rota[1]); },
  tom(n) { const t = musica(rota[1]).tom + +n; mexe((m) => (m.tom = t > 6 ? t - 12 : t < -5 ? t + 12 : t)); },
  tomauto() { mexe((m) => delete m.tom); }, tomzero() { mexe((m) => (m.tom = 0)); },
  facil() { D.facil = !D.facil; salva(); pinta(); },
  foco() { D.foco = !D.foco; salva(); try { const p = D.foco ? document.documentElement.requestFullscreen?.() : document.fullscreenElement && document.exitFullscreen(); p?.catch?.(() => {}); } catch {} pinta(); },
  ytusa(v) { const m = dona(rota[1]); if (m.yt?.v !== v) m.yt = { v, tom: 0, t: [], aj: 0 }; salva(); S = {}; app.innerHTML = ''; pinta(); abreVideo(); },
  async ytnota() { S.laco = null; S.res = null; S.fase = 'fone'; S.fone = null; Video.pausa(); pintaVideo(); },
  async ytmede() { const x = S; Video.pausa(); if (!await ligaMic() || x !== S) return; S.sil = null; S.fone = 'silencio'; S.ft = performance.now(); pintaVideo(); },
  ytfimnota() { const { ag } = posVideo(); Video.pausa(); S.res = S.av.fim(ag); S.res.total = yt().t.length; S.av = null; Som.desliga(); if (S.res.n < 4) S.res = null; guardaNota(S.res); if (D.foco) { D.foco = false; salva(); } S.fase = 'nota'; pintaVideo(); scrollTo(0, 0); },
  ytir(t) { Video.vai(+t); Video.toca(); },
  aprende(...k) { vai('montar-so-' + k.join(':')); },
  opcao(k, v) { D[k] = v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; salva(); veste(); pinta(); },
  bv(p) { S.bv = +p; pinta(); scrollTo(0, 0); },
  bvfim() { D.visto = 1; salva(); if (S.bv === 3 && D.nivel === 1) ['7:M', '2:7', '0:M'].forEach((x) => (D.sabe[x] = 9)); S = {}; const h = S.bv, n = D.nivel; vai(n === 2 ? 'musicas' : n === 1 ? (voltaDe = 'trocar', 'afinador') : n === 0 ? 'mao' : ''); pinta(); scrollTo(0, 0); },
  rever() { D.visto = 0; salva(); vai(''); },
  async darnota() { if (micNegado) { if (await ligaMic()) { D.darNota = true; salva(); } return pinta(); } D.darNota = !D.darNota; if (!D.darNota) { S.av = null; Som.desliga(); } salva(); pinta(); },
  filtro(f) { FILTRO.f = f; FILTRO.n = 40; pinta(); }, mais() { FILTRO.n += 60; $('#lista').innerHTML = listaH(); },
  async acervo() { const b = $('[data-a=acervo]'), c = $('#cod').value; if (!c.trim()) return; b.disabled = true; b.textContent = 'Abrindo…'; try { const n = await Acervo.abre(c); pinta(); avisa(n + ' músicas abertas neste aparelho.'); } catch (e) { b.disabled = false; b.textContent = 'Abrir'; avisa(e.message === 'rede' || e.name === 'TypeError' ? 'Sem conexão. Tente de novo com internet.' : 'Esse código não abre o acervo. Confira e tente de novo.'); } },
  ytcola() { const v = Video.lerLink($('#yl').value); if (!v) return avisa('Não reconheci esse link. Copie o endereço de um vídeo do YouTube.'); A.ytusa(v); },
  ytdenovo() { Video.fecha(); S = {}; app.innerHTML = ''; pinta(); abreVideo(); },
  yttroca() { Video.fecha(); S = { troca: true }; pinta(); },
  ytplay() { if (!Video.pronto()) return avisa('O vídeo ainda está carregando.'); if (Video.rodando()) return Video.pausa(); Video.toca(); const s = S; setTimeout(() => { if (s === S && !Video.rodando()) avisa('Se o vídeo não começar, toque direto nele.'); }, 2000); },
  yttom(n) { let t = (yt().tom || 0) + +n; t = t > 6 ? t - 12 : t < -5 ? t + 12 : t; yt().tom = t; salva(); S.m = musica(rota[1], t); Som.acorde(S.m.ev[0].pos); pintaVideo(); },
  ytouve() { Som.acorde(S.m.ev[0].pos); },
  ytfase(f) { if (S.fone) Video.pausa(); S.fase = f; S.fone = null; if (f === 'toca') Som.desliga(); S.ajuste = false; pintaVideo(); },
  ytmarca(i) { const t = yt().t, ag = +Video.tempo().toFixed(2); if (!Video.tocando()) return; if (t.length && ag - t[t.length - 1][0] < 0.2) { if (ag < t[t.length - 1][0]) avisa('Este ponto já foi marcado. Espere passar da última marca.'); return; } t.push([ag, +i]); delete yt().fim; salva(); pintaVideo(); },
  yterrei() { const t = yt().t; t.pop(); salva(); Video.vai(t.length ? t[t.length - 1][0] - 3 : 0); pintaVideo(); },
  ytfim() { const t = yt().t; if (t.length < 2) return avisa('Marque pelo menos duas trocas.'); yt().fim = Math.max(+Video.tempo().toFixed(2), t[t.length - 1][0] + 1); salva(); S.fase = 'toca'; Video.pausa(); Video.vai(t[0][0] - 4); pintaVideo(); avisa('Pronto. Agora o braço acompanha este vídeo.'); },
  ytvel() { S.vel = S.vel >= 1 ? 0.5 : S.vel + 0.25; Video.velocidade(S.vel); pintaVideo(); },
  ytlaco() { if (S.laco) S.laco = null; else { const t = yt().t, { k } = posVideo(), ev = S.m.ev, c = Math.max(0, k), g = trechoDe(ev[t[c][1]]); let a = c, b = c + 1; while (a > 0 && t[a][1] === t[a - 1][1] + 1 && trechoDe(ev[t[a - 1][1]]) === g) a--; while (b < t.length && t[b][1] === t[b - 1][1] + 1 && trechoDe(ev[t[b][1]]) === g) b++; S.laco = [t[a][0], t[b]?.[0] ?? yt().fim]; } pintaVideo(); },
  ytfoco() { A.foco(); },
  ytajuste() { if (D.foco) { D.foco = false; salva(); } S.ajuste = !S.ajuste; pintaVideo(); },
  ytaj(n) { yt().aj = Math.round(((yt().aj || 0) + n * 0.1) * 10) / 10; salva(); pintaVideo(); },
  ytrefaz() { if (!S.refaz) { S.refaz = true; return pintaVideo(); } yt().t = []; delete yt().fim; salva(); S.refaz = S.ajuste = false; S.laco = null; S.fase = 'marca'; Video.pausa(); Video.vai(0); pintaVideo(); },
  afinou() { D.afinado = dia(); feito('afinador'); marcaHoje('afina'); const v = voltaDe; voltaDe = null; vai(v ?? (noTreino() ? 'hoje' : D.feito.montar ? '' : 'montar')); },
  afinaja() { voltaDe = location.hash.slice(1); vai('afinador'); },
  reteste() { S = {}; pinta(); },
  trocahoje(id) { D.ultima = id; D.hoje = null; planoHoje(); pinta(); },
  marca() { const t = performance.now(); if (!S.t0) { S.t0 = S.ult = t; S.i = 0; S.dur = []; return pinta(); } S.dur.push((t - S.ult) / 1000); S.ult = t; if (S.i + 1 < S.m.ev.length) { S.i++; return pinta(); } const d = S.dur; const m = dona(rota[1]); m.dur = d; D.modo = 'ritmo'; salva(); vai('tocar-' + rota[1]); },
  toquei() { if (S.falhas > 1) { const k = S.m.ev[S.i].pos.id; D.duvida[k] = (D.duvida[k] || 0) + 1; salva(); } if (Som.ligado()) anota({ tipo: 'pulou', v: 0 }); else if (D.semMic) { const k = S.m.ev[S.i].pos.id; D.sabe[k] = (D.sabe[k] || 0) + 1; } avanca(); },
  async pausa() { Som.abre(); if (!S.on && D.darNota && !D.semMic && !micNegado && !Som.ligado()) { const x = S; await ligaMic(); if (x !== S) return; } S.on = !S.on; if (S.on) { S.conta = 4; S.contou = false; S.p = 0; S.t = 0; S.k = -1; } pinta(); },
  modo() { D.modo = D.modo === 'espera' ? 'ritmo' : 'espera'; S.on = false; S.t = S.p = 0; S.desde = 0; S.reg = null; salva(); pinta(); },
  vel() { D.vel = D.vel >= 1 ? 0.5 : D.vel + 0.25; salva(); pinta(); }, cheia() { D.cheia = !D.cheia; salva(); pinta(); },
  ouviracorde() { Som.acorde(S.m.ev[S.i].pos); }, volta1() { S.i = Math.max(0, S.i - 1); S.desde = 0; pinta(); },
  encerra() { if (S.i || S.voltas) S.i ||= 1; const v = S.res; fechaNota(); if (!S.res?.n) S.res = v; esqueceMeio(); S.fim = true; S.on = false; pinta(); }, denovo() { S = {}; pinta(); }, docomeco() { delete D.meio[rota[1]]; S = {}; salva(); if (rota[0] === 'tocar') pinta(); else vai('tocar-' + rota[1]); },
  treinapior(...k) { vai('trocar-' + rota[1] + '-' + k.join(':').replace('>', '~')); }
};
let voltaDe = null, proxS = null, trava, clicou = false;
// botões principais presos embaixo: dá para pausar e avançar sem rolar
function prende() { if ($('.abas') || $('.nota')) return; const c = $('.corpo>.cresce:last-of-type') || [...app.querySelectorAll('.corpo>.cresce')].pop(); if (!c?.nextSibling) return; const d = document.createElement('div'); d.className = 'pe'; while (c.nextSibling) d.append(c.nextSibling); if (d.children.length) c.after(d); }
function pinta() { if (rota[0] === 'video' && $('#vaga') && !S.troca) return pintaVideo(); const y = scrollY; app.innerHTML = (T[rota[0]] || T.inicio)(...rota.slice(1)); prende(); const c = $('.chips'), s = c && $('[aria-pressed=true]', c); if (s) c.scrollLeft = s.offsetLeft - 40; app.classList.toggle('comabas', !!$('.abas')); scrollTo(0, y); }
const veste = () => document.documentElement.classList.toggle('grande', !!D.grande);
async function abre() {
  guardaMeio(); const h = decodeURIComponent(location.hash.slice(1)), p = h.split('-'); rota = h ? [p[0], p[1], p.slice(2).join('-').replace('~', '>')].filter(Boolean) : ['inicio'];
  if (h === '') { if (D.hoje) D.hoje.on = false; }
  if (rota[0] === 'acervo' && rota[1]) { history.replaceState(null, '', '#musicas'); rota = ['musicas']; Acervo.abre(h.slice(7)).then((n) => { if (rota[0] === 'musicas') pinta(); avisa(n + ' músicas abertas neste aparelho.'); }, () => avisa('Não consegui abrir o acervo com esse link.')); }
  if (rota[0] !== 'afinador') voltaDe = null;
  Video.fecha(); S = proxS || {}; proxS = null; picoAntes = 0; quadro = Q[rota[0]] || null; if (!quadro || rota[0] === 'video') Som.desliga();
  pinta(); scrollTo(0, 0); if (rota[0] === 'video') abreVideo();
  if (D.mic && !D.semMic && clicou && !Som.ligado() && rota[0] === 'tocar' && D.modo === 'espera') { const r = S; if (await ligaMic() && r === S) pinta(); }
  try { if (quadro && navigator.wakeLock) trava ??= await navigator.wakeLock.request('screen'); else if (!quadro) { trava?.release(); trava = null; } } catch {}
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) { if (e.target.closest('a[href^="#"]')) { clicou = true; Som.abre(); } return; } Som.abre(); const [n, ...a] = b.dataset.a.split(':'); A[n](...a); });
document.addEventListener('input', (e) => { if (e.target.id === 'busca') { FILTRO.q = e.target.value; FILTRO.n = 40; $('#lista').innerHTML = listaH(); return; } if (e.target.id !== 'fx') return; const u = M.unicos(M.lerCifra(e.target.value)); poe('#achou', u.length ? 'Achei ' + u.length + ' acordes: ' + u.map(M.cifra).join(', ') : 'Ainda não achei acordes.'); });
addEventListener('hashchange', abre); addEventListener('resize', () => { if ($('.foco')) pinta(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { Video.pausa(); guardaMeio(); } }); addEventListener('pagehide', guardaMeio); document.addEventListener('visibilitychange', async () => { try { if (!document.hidden && quadro) trava = await navigator.wakeLock?.request('screen'); } catch {} });
addEventListener('som-parou', () => { trava = null; S.on = false; pinta(); });
let antes = performance.now();
(function gira(n) { const dt = Math.min(0.1, Math.max(0, (n - antes) / 1000)); antes = n; try { quadro?.(dt); } catch (e) { console.error(e); quadro = null; } requestAnimationFrame(gira); })(antes);
veste(); abre(); Acervo.renova();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
}
