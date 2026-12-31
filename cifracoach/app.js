// Telas do Cifra Coach. Músicas e ajustes ficam só neste aparelho (localStorage).
{
const M = Musica, $ = (s, p = document) => p.querySelector(s), app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- dados ----------
const CHAVE = 'cifracoach';
const NOVO = () => ({ flip: false, facil: true, vel: 0.75, feito: {}, hist: {}, partes: {}, duvida: {}, sabe: { '7:M': 9 }, trilha: {}, dom: {}, domT: {}, dias: {}, notas: {}, canhoto: false, grande: false, semMic: false, instr: 'banjo', nivel: 0, musicas: [
  { id: 'jogo', titulo: 'Jogo de sedução', artista: 'Grupo Revelação', texto: '' },
  { id: 'conselho', titulo: 'Conselho', artista: 'Almir Guineto', texto: '' }] }), D = NOVO();
try { Object.assign(D, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch {}
D.metro ??= { bpm: 72, t: 2, samba: false }; Object.assign(Som.metro, { bpm: D.metro.bpm, tempos: D.metro.t, samba: D.metro.samba }); D.formas ??= {}; M.prefere(D.formas); // posição escolhida para cada acorde: { '2:7': '4-2-1-0' }
D.musicas = D.musicas.filter((m) => m.id !== 'coracao' || m.texto); // só existe gravação ao vivo
const salva = () => { try { localStorage.setItem(CHAVE, JSON.stringify(D)); } catch { avisa('Não consegui guardar neste aparelho.'); } };
const CURSO = { samba2: ['Samba de duas posições', 'G G D7 D7 G G D7 D7 G'], samba3: ['Samba de três posições', 'G C D7 G G C D7 G'] };
const achada = (id) => { const d = D.musicas.find((x) => x.id === id), a = !d && Acervo.pega(id); return d || (a ? { id, titulo: a.t, artista: a.a, texto: '', solta: true } : null); };
const dona = (id) => { let m = D.musicas.find((x) => x.id === id); if (!m) { const a = achada(id); if (!a) return null; delete a.solta; D.musicas.unshift(m = a); salva(); } return m; };
function musica(id, tomFixo) {
  const c = CURSO[id], m = c ? { id, titulo: c[0], texto: c[1], curso: true } : achada(id);
  if (!m) return null;
  const pronta = !m.texto && !c && (Prontas[id] || Acervo.pronta(id)) || null;
  const bruto = pronta ? pronta.partes.flatMap(([n, seq, vezes]) => Array.from({ length: vezes }, (_, v) => seq.split(' ').map((x) => { const [a, b] = x.split(':'); return { ac: M.lerAcorde(a), secao: n + (vezes > 1 ? ' · ' + (v + 1) + 'ª vez' : ''), parte: n, linha: '', bar: +(b || 1) }; })).flat()) : M.lerCifra(m.texto || ''), facil = !c && D.facil;
  const naPista = pronta?.s?.length && new Set(pronta.s.flatMap((x) => lerSq(x[2]).map(([, a]) => a && M.id(a)))); // a aula ensina só o que aparece na hora de tocar
  const tom = c ? 0 : pronta ? pronta.c?.[vids(pronta)[0]]?.[0] || 0 : tomFixo ?? m.tom ?? M.tomFacil(bruto, facil);
  const ev = (naPista ? bruto.filter((e) => e.ac && naPista.has(M.id(e.ac))) : bruto).map((e) => ({ ...e, pos: M.posicao(M.transpoe(facil ? M.simplifica(e.ac) : e.ac, tom)) })).filter((e) => e.pos);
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
const topo = (volta, t) => `<div class="topo"><a href="#${volta}" aria-label="Voltar">${Icones.icone('volta')}</a>${Icones.area(rota[0]) ? Icones.selo(Icones.area(rota[0]), Icones.area(rota[0]), 'peq') : ''}<span>${esc(t)}</span></div>`;
const chip = (t, on, a) => `<button data-a="${a}" aria-pressed="${on}">${esc(t)}</button>`;
const ouvido = (t) => `<div class="ouvido" id="ouvido"><span class="nivel"><i id="nivel"></i></span><span id="ouvi">${t}</span></div>`;
const mostraNivel = (n) => { const e = $('#nivel'); if (e) e.style.transform = `scaleY(${Math.min(1, Math.sqrt(n / limiar()) / 5)})`; };
const poe = (id, t) => { const e = $(id); if (e && e.textContent !== t) e.textContent = t; };

// ---------- telas ----------
let S = {}, rota = [], quadro = null;
const T = {}, Q = {};
const abas = (qual) => `<nav class="abas" aria-label="Principal">${[['hoje', '', 'Hoje'], ['musicas', 'musicas', 'Músicas'], ['aulas', 'aulas', 'Aulas'], ['afinador', 'afinador', 'Afinador']].map(([k, h, t]) => `<a href="#${h}" ${k === qual ? 'aria-current="page"' : ''}>${Icones.icone(k)}${t}</a>`).join('')}</nav>`;
const arte = () => '<img class="arte" src="banjo.jpg" alt="" width="1037" height="1300">';
const NIVEL = ['', 'Fácil', 'Média', 'Difícil'];
const nivelDe = (id) => { const a = Acervo.pega(id); if (a) return a.n; const m = musica(id); return m.pos.length <= 6 ? 1 : m.pos.length <= 9 ? 2 : 3; };
const anel = (p, t = p + '%', c = '') => `<span class="anel ${c}" style="--p:${p}"><b>${t}</b></span>`;
const linhaMusica = (id, t, a, n, v, extra) => (pronta(id) ? (h) => `<div class="linha">${h}<a class="aprende" href="#aprender-${esc(id)}" aria-label="Aprender ${esc(t)}: ${D.trilha[id]?.$ || 0}% pronto">${anel(D.trilha[id]?.$ || 0)}<small>Aprender</small></a></div>` : String)(`<a href="#${pronta(id) ? 'video' : !Acervo.lista.length && id.startsWith('ac') ? 'libera' : 'musica'}-${esc(id)}">${Capas.img(t || 'nova')}<span class="cresce"><b>${esc(t || 'Sem nome')}</b><small>${esc(a || '')}</small><small class="nv n${n ? v : 0}">${esc(extra || (n ? NIVEL[v] + ' · ' + n + ' acordes' : 'Colar a cifra'))}</small></span></a>`);
const minhaLinha = (m) => { const x = musica(m.id); return linhaMusica(m.id, m.titulo, m.artista, x.pos.length, x.pos.length ? nivelDe(m.id) : 0, recorde(m.id) != null && 'melhor nota ' + virg(recorde(m.id))); };
const virg = (n) => String(n).replace('.', ',');
const sei = (id) => (D.sabe[id] || 0) >= 4;
const seqIds = (x) => x.ids ??= x.s?.length ? new Map((musica(x.id)?.pos || []).map((p) => [p.id, p])) : (() => { const v = new Map(); for (const c of new Set(x.c.split(/[ |]/))) { const p = M.posicao(M.transpoe(D.facil ? M.simplifica(M.lerAcorde(c)) : M.lerAcorde(c), 0)); if (p) v.set(p.id, p); } return v; })();
function proximaPosicao() { // qual posição nova abre mais músicas
  const c = new Map(); let abertas = 0;
  for (const x of Acervo.prontas) { const f = [...seqIds(x).values()].filter((p) => !sei(p.id)); if (!f.length) abertas++; f.forEach((p) => { const o = c.get(p.id) || { p, ja: 0, em: 0 }; o.em++; if (f.length === 1) o.ja++; c.set(p.id, o); }); }
  const l = [...c.values()].sort((a, b) => b.ja - a.ja || b.em - a.em); return { abertas, m: l[0] };
}
T.inicio = () => {
  if (!D.visto) return T.bemvindo();
  const comecou = D.feito.trocar || D.feito['tocar-samba2'] || D.ultima && pronta(D.ultima), h = comecou ? planoHoje() : null, n = h ? h.l.length : AULAS.length, passos = AULAS, feitas = h ? h.l.filter((x) => h.h.ok[x[0]]).length : passos.filter(([k]) => D.feito[k]).length;
  const prox = passos.find(([k]) => !D.feito[k]) || passos[0], u = D.ultima && achada(D.ultima), dias = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; }), pp = comecou && Acervo.lista.length ? proximaPosicao() : null;
  return `<div class="capa">${arte()}<a class="eng" href="#ajustes" aria-label="Ajustes">${Icones.icone('ajustes')}</a><a class="perfil" href="#conta" aria-label="${dentro() ? 'Sua conta' : 'Entrar na conta'}">${avatar(44)}</a><h1 style="max-width:330px">${h ? (feitas === n ? 'Hoje você mandou bem' : 'Hoje tem samba') : esc(prox[1])}</h1><div class="etapas" role="img" aria-label="${feitas} de ${n} etapas feitas">${Array.from({ length: n }, (_, i) => `<i class="${i < feitas ? 'ok' : ''}"></i>`).join('')}</div><a class="b pri" href="#${h ? 'hoje' : ONDE[prox[0]] || prox[0]}">${feitas ? feitas === n ? 'Ver o treino' : 'Continuar' : 'Bora tocar'}</a></div>
  <div class="corpo" style="padding-top:20px">${placar()}${Mur.tarefas()}${chamaAvisos()}<div class="semana" role="img" aria-label="Treinos nos últimos sete dias: ${dias.filter((d) => D.dias[d.toLocaleDateString('sv')]).length}">${dias.map((d) => { const ok = D.dias[d.toLocaleDateString('sv')]; const fo = !ok && jogo().folgas[d.toLocaleDateString('sv')]; return `<span><i class="${ok ? 'ok' : fo ? 'fo' : ''}"${fo ? ' title="Folga"' : ''}>${ok ? Icones.icone('certo', 18) : fo ? Icones.icone('folga', 18) : d.getDate()}</i>${['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d.getDay()]}</span>`; }).join('')}</div>${Icones.areas()}
  ${pp?.m ? `<div class="dica"><h2>${pp.m.ja ? 'Só falta ' + pp.m.p.nome + ' para você tocar mais ' + pp.m.ja + (pp.m.ja > 1 ? ' músicas' : ' música') : pp.m.p.nome + ' está em ' + pp.m.em + ' músicas. Vamos?'}</h2><p>${pp.abertas ? 'Você já tem ' + pp.abertas + (pp.abertas > 1 ? ' músicas' : ' música') + ' na mão. Vem mais por aí.' : 'Uma posição nova, muito samba pela frente.'}</p><button class="b" data-a="aprende:${pp.m.p.id}">Aprender ${pp.m.p.nome}</button></div>` : ''}
  <h2>${u ? 'De onde você parou' : 'Escolha seu samba'}</h2><nav class="trilha">${(u && (u.texto || pronta(u.id)) ? [u, ...visiveis().filter((m) => m.id !== u.id)] : visiveis()).slice(0, 3).map(minhaLinha).join('')}</nav><a class="b sec" href="#musicas">${Acervo.lista.length ? 'Abrir as ' + totalMusicas() + ' músicas' : 'Ver todas as músicas'}</a></div>${abas('hoje')}`;
};
const AULAS = [['mao', 'Conheça seu novo parceiro', 'Dedos, casas e cordas'], ['afinador', 'Deixe o banjo no ponto', 'Afinado, tudo soa melhor'], ['montar', 'Seu primeiro acorde', 'Um dedo de cada vez'], ['trocar', 'Troque sem travar', 'O segredo de quem toca solto'], ['tocar-samba2', 'Seu primeiro samba', 'Duas posições e ele sai'], ['tocar-samba3', 'Três acordes, muito samba', 'Sol, Dó e Ré 7']];
T.aulas = () => `<div class="corpo" style="padding-top:calc(24px + env(safe-area-inset-top))"><h1>Do zero à roda</h1><nav class="trilha">${AULAS.map(([k, t, x], i) => `<a href="#${ONDE[k] || k}"><span class="n ${D.feito[k] ? 'feito' : ''}">${D.feito[k] ? Icones.icone('certo') : i + 1}</span><span><b>${t}</b><small>${x}</small></span></a>`).join('')}</nav><h2>Preparar</h2><nav class="trilha"><a href="#acordes" data-a="posicoes"><span class="n">${Icones.icone('acordes')}</span><span><b>Biblioteca de acordes</b><small>Vários jeitos para cada um. Escolha o seu</small></span></a><a href="#metronomo"><span class="n">${Icones.icone('metronomo')}</span><span><b>Metrônomo</b><small>Treino livre, no clique ou no samba</small></span></a><a href="#escuta"><span class="n ${D.feito.escuta ? 'feito' : ''}">${Icones.icone(D.feito.escuta ? 'certo' : 'escuta')}</span><span><b>Testar a escuta</b><small>Dez segundos e eu acompanho você</small></span></a><a href="#ajustes"><span class="n">${Icones.icone('ajustes')}</span><span><b>Ajustes</b><small>Canhoto, letra maior, ordem das cordas</small></span></a></nav></div>${abas('aulas')}`;
// abrem no karaokê: gravação de estúdio, letra cronometrada e acordes do começo ao fim (tempos/karaoke.json). Com a original, só as medidas
const ONDE = { montar: 'montar-samba2', trocar: 'trocar-samba2' }; // as aulas de acorde e de troca já usam a primeira música
const LETRAS_DE = { jogo: 24863037 }, letraDe = (id) => LETRAS_DE[id] || Acervo.pega(id)?.l; // número da letra na LRCLIB; a letra em si só passa pelo aparelho
const pronta = (id) => !!letraDe(id) && !!(Prontas[id] || Acervo.pronta(id))?.s?.length;
const comOriginal = (id) => { const p = Prontas[id] || Acervo.pronta(id); return vids(p).some((v) => p.c?.[v]); };
const visiveis = () => D.musicas.filter((m) => m.texto || pronta(m.id));
const FILTRO = { q: '', f: 'todas', e: '', n: 40 }, ESTILOS = [['', 'Todos os estilos'], ['s', 'Samba'], ['p', 'Pagode'], ['m', 'MPB']], ESTILO_DE = { jogo: 'p' };
function achaMusicas() {
  const q = FILTRO.q.split(/\s+/).map(Acervo.chave).filter(Boolean), f = FILTRO.f, minhas = new Set(D.musicas.map((m) => m.id));
  const l = [...visiveis().map((m) => ({ minha: m, ok: Prontas[m.id] || Acervo.pega(m.id)?.ok, b: Acervo.chave(m.titulo) + ' ' + Acervo.chave(m.artista || '') })), ...(Acervo.lista.length ? Acervo.prontas : Acervo.nomes).filter((x) => !minhas.has(x.id) && !(Acervo.chave(x.t) === 'conselho' || Acervo.chave(x.t) === 'coracaoradiante'))];
  return l.filter((x) => q.every((w) => x.b.includes(w)) && (!FILTRO.e || (x.minha ? ESTILO_DE[x.minha.id] || Acervo.pega(x.minha.id)?.e : x.e) === FILTRO.e) && (f === 'todas' || ( x.minha ? f === 'sei' ? musica(x.minha.id).pos.length && musica(x.minha.id).pos.every((p) => sei(p.id)) : musica(x.minha.id).pos.length && nivelDe(x.minha.id) === +f : f === 'sei' ? !x.preso && [...seqIds(x).keys()].every(sei) : x.n === +f))).sort((a, b) => !!b.minha - !!a.minha || (f === 'todas' && !q.length ? !!b.ok - !!a.ok || a.n - b.n || a.p - b.p : 0));
}
const totalMusicas = () => { const { q, f, e } = FILTRO; Object.assign(FILTRO, { q: '', f: 'todas', e: '' }); const n = achaMusicas().length; Object.assign(FILTRO, { q, f, e }); return n; };
const listaH = () => { const l = achaMusicas(); return (l.length ? `<p class="sub" aria-live="polite">${l.length} ${l.length > 1 ? 'músicas' : 'música'}</p><nav class="trilha">${l.slice(0, FILTRO.n).map((x) => x.minha ? minhaLinha(x.minha) : linhaMusica(x.id, x.t, x.a, x.preso ? x.p : seqIds(x).size || x.p, x.n)).join('')}</nav>` : `<p>${FILTRO.f === 'sei' ? 'As suas primeiras estão chegando. Cada aula abre músicas aqui.' : 'Essa ainda não está na roda. Que tal outra?'}</p>`) + (l.length > FILTRO.n ? '<button class="b sec" data-a="mais">Mostrar mais</button>' : ''); };
T.musicas = () => (Video.prepara(), 0) || `<div class="corpo" style="padding-top:calc(24px + env(safe-area-inset-top))"><h1>Qual vai ser hoje?</h1><input id="busca" type="search" aria-label="Buscar por música ou artista" placeholder="Nome da música ou artista" value="${esc(FILTRO.q)}" autocapitalize="off" autocorrect="off" autocomplete="off"><div class="chips" role="group" aria-label="Estilo">${ESTILOS.filter(([k]) => !k || k === FILTRO.e || (Acervo.lista.length ? Acervo.prontas : Acervo.nomes).some((x) => x.e === k)).map(([k, t]) => chip(t, FILTRO.e === k, 'estilo:' + k)).join('')}</div><div class="chips" role="group" aria-label="Nível">${[['todas', 'Todas'], ['sei', 'Já sei tocar'], ['1', 'Fáceis'], ['2', 'Médias'], ['3', 'Difíceis']].map(([k, t]) => chip(t, FILTRO.f === k, 'filtro:' + k)).join('')}</div>
  <div id="lista" style="display:grid;gap:12px">${listaH()}</div></div>${abas('musicas')}`;
// tocou antes de o acervo terminar de abrir (só na primeira vez no aparelho): espera um instante e segue sozinho
T.libera = (id) => { const x = Acervo.nomes.find((y) => y.id === id); return topo('musicas', x?.t || 'Sua música') + `<div class="corpo"><h1>${S.semRede ? 'Sem conexão' : esc(x?.t || 'Sua música') + ' já vai tocar'}</h1><p>${S.semRede ? 'Na primeira vez, o app precisa de internet para buscar as músicas.' : 'Preparando as músicas neste aparelho.'}</p>${S.semRede ? `<div class="cresce"></div><button class="b pri" data-a="acervo:${esc(id || '')}">Tentar de novo</button>` : ''}</div>`; };
const OPC = (k, l) => `<div class="escolha">${l.map(([v, t, x]) => `<button data-a="opcao:${k}:${v}" aria-pressed="${String(D[k]) === String(v)}">${t}${x ? `<small>${x}</small>` : ''}</button>`).join('')}</div>`;
T.bemvindo = () => {
  const p = S.bv || 0, pt = `<div class="etapas" role="img" aria-label="Tela ${p + 1} de 4">${[0, 1, 2, 3].map((i) => `<i class="${i <= p ? 'ok' : ''}" style="${i > p ? 'background:var(--sup2)' : ''}"></i>`).join('')}</div>`;
  if (!p) return `<div class="capa">${arte()}<p class="nomeapp">Cifra Coach</p><h1>Do primeiro acorde à roda de samba</h1><p>Samba, pagode e MPB no banjo ou no cavaquinho, dedo por dedo, com as músicas que você ama.</p></div><div class="corpo" style="padding-top:20px"><div class="tres"><div>${bola(1)}<span><b>Os dedos têm cor.</b> Siga a cor e o número. Só isso.</span></div><div>${bola(2)}<span><b>As notas descem.</b> No tempo da música, até o seu braço.</span></div><div>${bola(3)}<span><b>Você se ouve crescer.</b> Uma nota de 0 a 10 e a dica certa para subir.</span></div></div><div class="cresce"></div><div class="fila"><button class="b sec" data-a="bvfim">Pular</button><button class="b pri" data-a="bv:1">Quero tocar</button></div><p class="sub" style="text-align:center"><a href="privacidade.html">Política de Privacidade</a></p></div>`;
  const tela = [, ['Quem vai para a roda com você?', 'Quatro cordas, em ré, sol, si, ré.', OPC('instr', [['banjo', 'Banjo de quatro cordas'], ['cavaco', 'Cavaquinho', 'Mesma afinação, mesmas posições']])],
    ['Do seu jeito', 'O app se ajeita a você. Mude quando quiser.', '<h2>Mão que faz a batida</h2>' + OPC('canhoto', [[false, 'Direita'], [true, 'Esquerda', 'O braço aparece espelhado']]) + '<h2>Tamanho da letra</h2>' + OPC('grande', [[false, 'Normal'], [true, 'Maior']]) + '<h2>Quer nota no fim?</h2>' + OPC('semMic', [[false, 'Sim, me escute tocar', 'Pelo microfone. Nada é gravado'], [true, 'Não, só quero tocar', 'Sem microfone']])],
    ['De onde a gente começa?', '', OPC('nivel', [[0, 'Nunca toquei', 'Seu primeiro samba sai com duas posições'], [1, 'Já faço algumas posições', 'Hora de trocar sem travar'], [2, 'Já toco músicas', 'Então escolha a primeira']])]][p];
  return `<div class="corpo" style="padding-top:calc(24px + env(safe-area-inset-top))">${pt}<h1>${tela[0]}</h1>${tela[1] ? `<p>${tela[1]}</p>` : ''}${tela[2]}<div class="cresce"></div><div class="fila"><button class="b sec" data-a="bv:${p - 1}">Voltar</button><button class="b pri" data-a="${p === 3 ? 'bvfim' : 'bv:' + (p + 1)}">${p === 3 ? 'Bora tocar' : 'Continuar'}</button></div></div>`;
};
const SEG = (k, l) => { const q = l.find(([v]) => String(D[k]) === String(v)) || l[0]; return `<div class="seg" role="group">${l.map(([v, t]) => `<button data-a="opcao:${k}:${v}" aria-pressed="${q[0] === v}">${t}</button>`).join('')}</div><p class="sub">${q[2]}</p>`; }; // duas opções curtas, com a explicação da escolhida
T.ajustes = () => topo('', 'Ajustes').replace('<span>', '<span role="heading" aria-level="1">') + `<div class="corpo">${Icones.menu([['conta', 'Sua conta', 'Guarde o progresso', 'conta'], ['aviso', 'Notificações', 'Lembrete de treino e respostas', 'avisos'], ['escuta', 'Testar a escuta', 'Dez segundos, no lugar do treino', 'escuta']])}${[['Mão que faz a batida', 'canhoto', [[false, 'Direita', 'O braço aparece no sentido normal.'], [true, 'Esquerda', 'O braço aparece espelhado.']]], ['Tamanho da letra', 'grande', [[false, 'Normal', 'Cabe mais na tela.'], [true, 'Maior', 'Mais fácil de ler de longe.']]], ['Corda 1 no desenho', 'flip', [[false, 'Em cima', 'A corda mais fina fica no alto do desenho.'], [true, 'Embaixo', 'Como você vê olhando de frente para o banjo.']]], ['Nota no fim da música', 'semMic', [[false, 'Com nota', 'O app escuta pelo microfone.'], [true, 'Só tocar', 'Sem microfone.']]], ['Posições', 'facil', [[true, 'Simplificadas', 'Menos dedos, para começar.'], [false, 'Como na cifra', 'Todas as notas de cada acorde.']]]].map(([t, k, l]) => `<section class="ajuste"><h2>${t}</h2>${SEG(k, l)}</section>`).join('')}${Icones.menu([['ver', 'Ver a apresentação de novo', '', '', 'rever'], ['atualizar', 'Procurar atualização', 'Versão ' + VERSAO, '', 'nova_versao']])}</div>`;

// treino do dia: quatro etapas curtas, escolhidas pelo que você toca mais devagar
const daId = (k) => { const [r, q] = k.split(':'); return M.Q[q] ? M.posicao({ raiz: +r, q }) : null; };
const dia = () => new Date().toLocaleDateString('sv');
const noTreino = () => D.hoje?.dia === dia() && D.hoje.on;
function marcaHoje(k) { if (noTreino()) { D.hoje.ok[k] = 1; salva(); } }
function planoHoje() {
  if (D.hoje?.dia !== dia()) {
    const id = musica(D.ultima)?.ev.length && (CURSO[D.ultima] || achada(D.ultima)?.texto || pronta(D.ultima)) ? D.ultima : visiveis().find((m) => musica(m.id).ev.length)?.id || 'samba2', m = musica(id);
    const lento = m.pares.map(([a, b]) => a.id + '>' + b.id).sort((a, b) => (D.hist[b] ?? 99) - (D.hist[a] ?? 99))[0];
    const p = m.partes.findIndex((x, i) => x.ev.length > 1 && !D.partes[id + 'p' + i]);
    D.hoje = { dia: dia(), id, par: lento, p: Math.max(0, p), ok: {}, on: false }; salva();
  }
  const h = D.hoje, m = musica(h.id); if (!m || !(CURSO[h.id] || achada(h.id)?.texto || pronta(h.id))) { D.hoje = null; return planoHoje(); }
  if (pronta(h.id)) { const x = andamento(h.id), i = Math.min(x.prox, x.fs.length - 1), f = x.fs[i]; return { h, m, l: [['afina', 'Afinar', 'Quatro cordas no ponto', 'afinador'], ['aula', nomeFase(f), 'A aula de hoje, dentro da música', 'fase-' + h.id + '-' + i], ['musica', m.titulo + ' inteira', 'Do começo ao fim, para valer', 'video-' + h.id]] }; }
  const [a, b] = (h.par || '').split('>').map((x) => x && daId(x));
  return { h, m, l: [['afina', 'Afinar', 'Quatro cordas no ponto', 'afinador'], a && b && ['troca', a.nome + ' → ' + b.nome, 'Um minuto para a troca ficar macia', 'trocar-' + h.id + '-' + h.par.replace('>', '~')], ['parte', m.partes[h.p]?.nome || 'Uma parte', 'Duas voltas sem parar', 'tocar-' + h.id + '-p' + h.p], ['musica', m.titulo + ' inteira', 'Do começo ao fim, para valer', (pronta(h.id) ? 'video-' : 'tocar-') + h.id]].filter(Boolean) };
}
T.hoje = () => {
  const { h, m, l } = planoHoje(), prox = l.find((x) => !h.ok[x[0]]); h.on = true; salva();
  return topo('', 'Treino de hoje') + `<div class="corpo"><h1>${prox ? (Object.keys(h.ok).length ? 'Agora: ' + esc(prox[1]) : (l.length > 3 ? 'Quatro' : 'Três') + ' passos e o samba sai') : 'Missão cumprida'}</h1><p>${prox ? 'No seu tempo. O que você fez fica marcado.' : 'Dedo ardendo no começo é normal: tem músico nascendo. Descanse e volte amanhã.'}</p>
  <nav class="trilha">${l.map(([k, t, s, r], i) => `<a href="#${esc(r)}"><span class="n ${h.ok[k] ? 'feito' : ''}">${h.ok[k] ? Icones.icone('certo') : i + 1}</span><span><b>${esc(t)}</b><small>${s}</small></span></a>`).join('')}</nav>
  <h2>Música do treino</h2><div class="chips">${visiveis().slice(0, 12).filter((x) => musica(x.id).ev.length).map((x) => chip(x.titulo, x.id === h.id, 'trocahoje:' + x.id)).join('')}</div><div class="cresce"></div>${prox ? `<a class="b pri" href="#${esc(prox[3])}">${Object.keys(h.ok).length ? 'Continuar' : 'Bora tocar'}</a>` : '<a class="b pri" href="#">Voltar ao início</a>'}</div>`;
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

// metrônomo do treino livre
const ANDA = (b) => b < 60 ? 'Bem devagar, para montar os acordes' : b < 76 ? 'Samba lento' : b < 92 ? 'Pagode de roda' : b < 112 ? 'Samba animado' : 'Ligeiro';
T.metronomo = () => { const m = Som.metro; return topo('aulas', 'Metrônomo') + `<div class="corpo"><h1>Treino livre</h1><div class="metro"><div class="bate" id="bate">${Array.from({ length: m.samba ? 2 : m.tempos }, () => '<i></i>').join('')}</div><div class="bpm"><button class="op" data-a="bpm:-2" aria-label="Mais devagar">−</button><b id="bpm">${m.bpm}</b><button class="op" data-a="bpm:2" aria-label="Mais rápido">+</button></div><p id="anda" class="sub">${ANDA(m.bpm)}</p><input type="range" id="regua" min="40" max="180" value="${m.bpm}" aria-label="Batidas por minuto"></div>
  <h2>Som</h2><div class="chips">${chip('Clique', !m.samba, 'metrosom:0')}${chip('Batida de samba', m.samba, 'metrosom:1')}</div>${m.samba ? '' : `<h2>Tempos</h2><div class="chips">${[[2, '2 · samba'], [3, '3 · valsa'], [4, '4']].map(([n, t]) => chip(t, m.tempos === n, 'metrot:' + n)).join('')}</div>`}<div class="cresce"></div><button class="b sec" data-a="batuca">Bater o tempo com o dedo</button><button class="b pri" data-a="metroliga">${m.on ? 'Parar' : 'Começar'}</button></div>`; };
const guardaMetro = () => { D.metro = { bpm: Som.metro.bpm, t: Som.metro.tempos, samba: Som.metro.samba }; salva(); };
const poeBpm = (n) => { Som.metro.bpm = Math.min(180, Math.max(40, Math.round(n))); poe('#bpm', String(Som.metro.bpm)); poe('#anda', ANDA(Som.metro.bpm)); if ($('#regua')) $('#regua').value = Som.metro.bpm; guardaMetro(); };
// biblioteca de posições: a pessoa escolhe como prefere fazer cada acorde e o app inteiro passa a usar
const TIPOS = [['M', 'Maior'], ['m', 'Menor'], ['7', '7'], ['m7', 'Menor 7'], ['7M', '7M'], ['6', '6'], ['m6', 'Menor 6'], ['dim', 'Diminuto'], ['m7b5', 'Meio diminuto'], ['sus4', '4'], ['7sus4', '7 com 4'], ['aug', 'Aumentado']];
const LIVRO = { r: 7, q: 'M', de: 'aulas', l: null };
const dica = (p) => [p.pestana ? 'um dedo deitado' : dedos(p).length ? dedos(p).length + (dedos(p).length > 1 ? ' dedos' : ' dedo') : 'cordas soltas', janela(p).base ? 'casa ' + (janela(p).base + 1) : ''].filter(Boolean).join(', ');
const gradeFormas = (a) => { const v = M.posicoes(a), uso = M.posicao(a).forma; return `<div class="formas">${v.map((p) => `<div class="forma ${p.forma === uso ? 'sel' : ''}"><button data-a="forma:${p.forma}" aria-pressed="${p.forma === uso}">${carta(p)}<b>${p.forma === uso ? '✓ Em uso' : 'Usar esta'}</b><small>${dica(p)}${p.falta.length ? '<br>sem a nota ' + p.falta.join(' e ').toLowerCase() : ''}</small></button><button class="op" data-a="ouveforma:${p.forma}">Ouvir</button></div>`).join('')}</div>`; };
T.acordes = () => {
  const l = LIVRO.l, a = { raiz: LIVRO.r, q: LIVRO.q }, k = M.id(a);
  return topo(LIVRO.de, l ? 'Posições da música' : 'Acordes') + `<div class="corpo"><h1>${M.nome(a)}</h1>${l ? `<div class="chips">${l.map((x) => chip(M.nome(x), M.id(x) === k, 'livro:' + M.id(x))).join('')}</div>` : `<div class="chips">${M.NOTAS.map((n, i) => chip(n, i === a.raiz, 'livro:' + i + ':' + a.q)).join('')}</div><div class="chips">${TIPOS.map(([q, n]) => chip(n, q === a.q, 'livro:' + a.raiz + ':' + q)).join('')}</div>`}
  <p>Escolha o jeito que cabe melhor na sua mão. Ele vale em todas as músicas.</p>${gradeFormas(a)}${D.formas[k] ? '<button class="b sec" data-a="forma:">Voltar à sugerida</button>' : ''}${l ? '<button class="b sec" data-a="livrotodo">Ver todos os acordes</button>' : ''}${LIVRO.toca ? `<div class="cresce"></div><a class="b pri" href="#video-${esc(LIVRO.toca)}">Tocar com estas posições</a>` : ''}</div>`;
};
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
  <div class="cresce"></div><div class="fila"><button class="b sec" data-a="ouvir">Ouvir</button><button class="b sec" data-a="posicoes:${p.id.replace(':', '~')}">Outro jeito</button></div><div class="fila">${S.i ? fim ? '<button class="b sec" data-a="passo:-9">Ainda não</button>' : '<button class="b sec" data-a="passo:-1">Voltar</button>' : ''}${fim ? `<button class="b pri" data-a="proxpos">Consegui</button>` : '<button class="b pri" data-a="passo:1">Pronto, próximo</button>'}</div></div>`;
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
const CORDA_ = ['Ré grave', 'Sol', 'Si', 'Ré agudo'], NOTA_ = ['Ré', 'Sol', 'Si', 'Ré'];
// mão do banjo vista de frente: tarraxas 3 e 4 de um lado, 2 e 1 do outro (canhoto: espelhado)
const TARR = [[0, 168], [0, 77], [1, 77], [1, 168]];
function maoBanjo() {
  const F = ['M249 303L246 447L244 512', 'M246 166L273 447L273 512', 'M351 166L327 447L327 512', 'M352 303L354 447L356 512'], P = [[160, 303], [160, 161], [440, 161], [440, 303]];
  return `<svg viewBox="124 41 352 469" aria-hidden="true"><g${D.canhoto ? ' transform="translate(600 0) scale(-1 1)"' : ''}><image href="cabeca.webp" x="124" y="41" width="352" height="469"/>${F.map((d, i) => `<g id="tr${i}" class="tarr"><ellipse class="bt" cx="${P[i][0]}" cy="${P[i][1]}" rx="30" ry="31"/><path class="cd luzc" d="${d}"/><path class="cd" d="${d}"/></g>`).join('')}</g></svg>`;
}
T.afinador = () => { const on = Som.ligado(), tudo = [0, 1, 2, 3].every((i) => S.ok?.[i]);
  return `<div class="corpo afina" style="padding-top:calc(14px + env(safe-area-inset-top))"><div class="fila"><h1 class="cresce">Afinador</h1><button class="op auto" data-a="autoaf" aria-pressed="${S.alvo == null}">Automático</button></div>
  <div class="visor"><canvas id="traco" role="img" aria-label="Agulha do afinador"></canvas>${on ? '' : '<div class="chama"><button class="b pri" data-a="mic">Ligar o microfone</button><small>Toque uma corda e siga a bolinha até o meio. Nada é gravado.</small></div>'}</div>
  <div class="diz" aria-live="polite"><b id="afd">${tudo ? 'Tudo afinado!' : on ? 'Toque uma corda' : 'Banjo afinado, samba bonito'}</b><span id="afn">${on ? S.alvo == null ? 'Eu descubro qual é' : 'Corda ' + (4 - S.alvo) + ', ' + CORDA_[S.alvo] : ''}</span></div>
  <div class="cabeca">${maoBanjo()}${TARR.map(([l, y], i) => `<button data-a="alvo:${i}" id="tk${i}" class="${S.alvo === i ? 'sel' : ''} ${S.ok?.[i] ? 'ok' : ''}" style="${(D.canhoto ? 1 - l : l) ? 'right' : 'left'}:0;top:${y / 3}%" aria-label="Corda ${4 - i}, ${CORDA_[i]}: ouvir e afinar só ela"><b>${NOTA_[i]}</b><small>${4 - i}ª</small></button>`).join('')}</div>
  <div class="cresce"></div><div class="fila">${on ? '<button class="b sec" data-a="religa">Religar</button>' : ''}<button class="b ${tudo ? 'pri' : 'sec'}" data-a="afinou">${tudo ? 'Pronto, bora tocar' : on ? 'Pronto' : 'Já está afinado'}</button></div></div>${abas('afinador')}`; };
T.musica = (id) => {
  const m = musica(id); if (!m) return T.inicio();
  const busca = 'https://www.cifraclub.com.br/?q=' + encodeURIComponent(m.titulo + ' ' + (m.artista || ''));
  if (S.edita || (!m.texto && !m.pronta)) return topo(m.texto || m.pronta ? 'musica-' + id : 'musicas', m.texto || m.pronta ? 'Editar' : 'Trazer a cifra') + `<div class="corpo"><h1>Traga a cifra. Saia tocando.</h1><p>Abra a música no <a href="${busca}" target="_blank" rel="noopener">Cifra Club</a>, copie a cifra inteira e cole aqui. Serve a de cavaquinho ou a de violão.</p>
   <label for="ft">Música<input id="ft" value="${esc(m.titulo)}"></label><label for="fa">Quem toca<input id="fa" value="${esc(m.artista)}"></label><label for="fx">Cifra<textarea id="fx" spellcheck="false" autocapitalize="off" autocorrect="off" placeholder="G            D7&#10;Letra da música…">${esc(m.texto)}</textarea></label><p id="achou" class="sub" aria-live="polite">A cifra fica só neste aparelho.</p><div class="cresce"></div><button class="b pri" data-a="guarda">Guardar</button><button class="b sec" data-a="apaga">${S.apaga ? 'Toque de novo para confirmar' : 'Tirar das minhas músicas'}</button></div>`;
  return luz(m.titulo) + topo('musicas', m.artista || 'Músicas') + `<div class="corpo"><div class="dominio"><div class="capona">${Capas.img(m.titulo)}</div><h1>${esc(m.titulo)}</h1></div>${D.afinado === dia() ? '' : '<div class="depois fila"><span class="cresce"><b>Já afinou hoje?</b> É rápido e tudo soa melhor.</span><button class="op" data-a="afinaja">Afinar</button></div>'}<a class="b pri" href="#${pronta(id) ? 'video' : 'tocar'}-${id}">Tocar agora</a>${pronta(id) ? `<a class="b pre" href="#aprender-${id}">Aprender esta música</a>` : ''}${pronta(id) ? '' : `<div class="fila"><a class="b sec" href="#montar-${id}">Aprender posições</a><a class="b sec" href="#trocar-${id}">Treinar trocas</a></div>`}
  ${recorde(id) != null ? `<div class="nota"><b>${virg(recorde(id))}</b><div><h2>Seu recorde</h2><p>Música inteira. Dá para bater?</p></div></div>` : (D.notas[id] || []).length ? '<p class="sub">Você já tocou pedaços desta. Vá até o fim e ganhe sua primeira nota.</p>' : ''}<h2>Vá por partes</h2><nav class="trilha" >${m.partes.map((p, i) => p.ev.length < 2 ? '' : `<a href="#tocar-${id}-p${i}"><span class="n ${D.partes[id + 'p' + i] ? 'feito' : ''}">${D.partes[id + 'p' + i] ? Icones.icone('certo') : i + 1}</span><span><b>${esc(p.nome)}</b><small>${new Set(p.ev.map((e) => e.pos.id)).size} posições, em repetição</small></span></a>`).join('')}</nav>
  <h2>${m.pos.length} posições</h2><button class="b sec" data-a="posicoes">Escolher como fazer cada uma</button><div class="minis">${m.pos.map((p, i) => `<button class="mini" data-a="vermini:${i}"><b>${p.nome}</b>${braco(p, { mini: 1 })}<span class="sub">${janela(p).base ? 'a partir da casa ' + (janela(p).base + 1) : dedos(p).length ? dedos(p).length + (dedos(p).length > 1 ? ' dedos' : ' dedo') : 'Cordas soltas'}</span></button>`).join('')}</div>
  ${m.pronta ? '' : `<h2>Tom</h2><div class="toms"><button class="op" style="font-size:24px" data-a="tom:-1" aria-label="Descer o tom">−</button><span><b>${m.original ? 'Igual ao da cifra' : Math.abs(m.tom) + (Math.abs(m.tom) > 1 ? ' semitons ' : ' semitom ') + (m.tom > 0 ? 'acima' : 'abaixo') + ' da cifra'}</b><br><small class="sub">${m.m.tom == null ? 'Escolhi o mais fácil para os dedos' : 'Escolhido por você'}</small></span><button class="op" style="font-size:24px" data-a="tom:1" aria-label="Subir o tom">+</button></div>
  <div class="fila"><button class="b sec" data-a="tomauto">Mais fácil</button><button class="b sec" data-a="tomzero">Tom da cifra</button></div>`}
  <button class="b sec" data-a="facil">${D.facil ? 'Posições simplificadas: ligado' : 'Posições simplificadas: desligado'}</button>${m.pronta ? '' : '<button class="b sec" data-a="edita">Editar a cifra</button>'}${m.pronta ? `<p class="sub fontes">${Prontas[id] || m.pronta.ok ? 'Acordes conferidos em' : 'Acordes de'} ${m.pronta.fontes.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(' e ')}. ${m.pronta.ritmo ? 'A duração de cada acorde vem de uma aula de cavaquinho.' : 'No treino por partes, a duração de cada acorde é estimada. Com a gravação, o tempo é o da música.'}</p>` : ''}</div>`;
};
const FITA = { certo: ['✓', 'certo'], atraso: ['›', 'chegou tarde'], falta: ['–', 'corda abafada'], errado: ['×', 'outra nota'], mudo: ['·', 'não ouvi'], pulou: ['»', 'passou pelo botão'] };
function boletim(x, comVideo) {
  const n = x.nota, pedaco = x.total && !inteira(x), frase = pedaco ? 'Nota deste pedaço' : n >= 9 ? 'Pode ir para a roda' : n >= 7 ? 'Já soa samba' : n >= 5 ? 'Está ganhando corpo' : 'Todo samba começa assim';
  return `<div class="nota"><b aria-label="Nota ${virg(n)} de 10">${virg(n)}</b><div><h2>${frase}</h2><p>${x.certos} de ${x.n} ${x.n > 1 ? 'trocas certas' : 'troca certa'}${x.tipos.atraso ? ', ' + x.tipos.atraso + ' com atraso' : ''}${x.vel ? `, a ${pct(x.vel)} da velocidade` : ''}.${pedaco ? ` Você tocou ${x.n} das ${x.total} trocas. Vá até o fim e leve a nota da música.` : ''}</p></div></div>
  <div class="fita">${x.l.map((e) => `<button class="f-${e.tipo}" ${comVideo ? `data-a="ytir:${Math.max(0, e.ini - 3)}"` : 'disabled'} aria-label="${esc(e.pos.nome + ': ' + FITA[e.tipo][1])}">${FITA[e.tipo][0]}</button>`).join('')}</div><div class="legenda">${Object.keys(FITA).filter((k) => x.tipos[k]).map((k) => `<span><i class="f-${k}">${FITA[k][0]}</i>${FITA[k][1]}</span>`).join('')}</div>${comVideo ? '<p class="sub">Toque num quadradinho para ouvir aquele ponto na música.</p>' : ''}
  ${x.erros.length ? '<h2>Onde ganhar pontos</h2>' + x.erros.slice(0, 4).map((e) => `<div class="erro"><h2>${esc(e.titulo)}</h2><p>${esc(e.texto)}</p><button class="b sec" data-a="${e.tipo === 'atraso' && e.par ? 'treinapior:' + e.par : 'aprende:' + e.pos.id}">${e.tipo === 'atraso' && e.par ? 'Treinar a troca' : 'Rever a posição'}</button></div>`).join('') : ''}`;
}
// ---------- motores (rodam a cada quadro) ----------
Q.metronomo = () => { const b = Som.metro.gira(); if (b !== S.bat) { S.bat = b; document.querySelectorAll('#bate i').forEach((x, i) => x.classList.toggle('on', i === b)); } };
const falaAf = (c) => { const a = Math.abs(c), lado = c < 0 ? 'Aperte' : 'Afrouxe'; return a <= 5 ? 'Afinada!' : a > 60 ? lado + ' bastante' : a > 20 ? lado : lado + ' só um pouco'; };
Q.afinador = () => {
  const agora = performance.now(), h = S.h ??= [], tr = S.tr ??= []; let c = null, i = S.cordaAf;
  if (Som.ligado()) {
    const cal = Som.calado(), f = cal ? null : Som.altura(), nv = Som.nivel(); S.desdeMic ??= agora; if (nv > 0.00001) S.temSom = 1;
    if (f) { if (h.length && Math.abs(1200 * Math.log2(f / h[h.length - 1])) > 70) { h.length = 0; S.cAf = null; } h.push(f); if (h.length > 7) h.shift(); S.visto = agora; } // salto = outra corda: começa de novo
    else if (agora - (S.visto || 0) > 700 && h.length) { h.length = 0; S.cAf = null; S.firme = 0; }
    if (h.length > 3) {
      const med = [...h].sort((a, b) => a - b)[h.length >> 1]; i = S.alvo ?? M.cordaPerto(med); const x = M.cents(med, M.CORDAS[i]); if (S.cordaAf !== i) { S.firme = 0; S.cAf = null; } if (S.cAf == null) tr.push([agora, null]); S.cordaAf = i;
      S.cAf = S.cAf == null ? x : S.cAf + (x - S.cAf) * 0.3; c = S.cAf;
    }
    if (c == null) { S.firme = 0; poe('#afn', !Som.acordado() ? 'O som pausou. Toque na tela.' : !S.temSom && agora - S.desdeMic > 2500 ? 'Não chega som. Toque em Religar.' : cal ? 'Escute a nota e toque igual' : S.alvo == null ? 'Eu descubro qual é' : 'Corda ' + (4 - S.alvo) + ', ' + CORDA_[S.alvo]); if (agora - (S.visto || 0) > 1500) poe('#afd', [0, 1, 2, 3].every((k) => S.ok?.[k]) ? 'Tudo afinado!' : 'Toque uma corda'); }
    else {
      poe('#afd', falaAf(c)); poe('#afn', 'Corda ' + (4 - i) + ', ' + CORDA_[i] + (Math.abs(c) <= 5 ? '' : c < 0 ? ' · está grave' : ' · está aguda'));
      if (Math.abs(c) <= 5) { S.firme ||= agora; if (agora - S.firme > 500 && !S.ok?.[i]) { (S.ok ??= [])[i] = true; navigator.vibrate?.(60); if ([0, 1, 2, 3].every((k) => S.ok[k])) return pinta(); $('#tk' + i)?.classList.add('ok'); } }
      else { S.firme = 0; if (Math.abs(c) > 15 && S.ok?.[i]) { S.ok[i] = false; $('#tk' + i)?.classList.remove('ok'); } }
    }
  }
  const viva = c == null ? S.alvo ?? -1 : i; if (S.viva !== viva || !$('#tr0.visto')) { S.viva = viva; $('#tr0')?.classList.add('visto'); for (let k = 0; k < 4; k++) { $('#tr' + k)?.classList.toggle('viva', k === viva); $('#tk' + k)?.classList.toggle('viva', k === viva); } }
  desenhaAf(c, agora, tr);
};
function desenhaAf(c, t, tr) { // bolinha com a diferença em cima; o traço desce e mostra o caminho até o meio
  const el = $('#traco'); if (!el) return; const r = Math.min(3, devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight; if (!w) return; if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) { el.width = Math.round(w * r); el.height = Math.round(h * r); }
  const x = el.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); const m = w / 2, X = (v) => m + Math.max(-50, Math.min(50, v)) / 50 * (m - 34), y0 = 44, bom = c != null && Math.abs(c) <= 5;
  x.fillStyle = '#2D3136'; for (const v of [-50, -37.5, -25, -12.5, 12.5, 25, 37.5, 50]) x.fillRect(X(v) - 1, 0, 2, h); x.fillStyle = bom ? '#C8F16955' : '#C8F16922'; x.fillRect(X(-5), 0, X(5) - X(-5), h); x.fillStyle = '#C8F169'; x.fillRect(m - 1.5, 0, 3, h);
  if (c != null) tr.push([t, c]); while (tr.length && t - tr[0][0] > 4000) tr.shift();
  x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; const Y = (q) => y0 + (t - q) / 4000 * (h - y0);
  for (let k = 1; k < tr.length; k++) { const [a, u] = tr[k - 1], [b, v] = tr[k]; if (u == null || v == null || b - a > 150) continue; x.globalAlpha = 1 - (t - b) / 4200; x.strokeStyle = Math.abs(v) <= 5 ? '#C8F169' : Math.abs(v) < 20 ? '#FFC94D' : '#FF7BAC'; x.beginPath(); x.moveTo(X(u), Y(a)); x.lineTo(X(v), Y(b)); x.stroke(); } x.globalAlpha = 1;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 14px Archivo, system-ui, sans-serif'; x.fillStyle = '#C9CDD1'; x.fillText('grave', 36, h - 14); x.fillText('aguda', w - 36, h - 14);
  x.beginPath(); x.arc(c == null ? m : X(c), y0, 28, 0, 7); x.fillStyle = c == null ? '#59616A' : bom ? '#C8F169' : Math.abs(c) < 20 ? '#FFC94D' : '#FF7BAC'; x.fill(); x.fillStyle = c == null ? '#FFF8EC' : '#16181A'; x.font = '900 21px Archivo, system-ui, sans-serif'; x.fillText(c == null ? '♪' : bom ? '✓' : (c > 0 ? '+' : '−') + Math.min(99, Math.round(Math.abs(c))), c == null ? m : X(c), y0 + 1);
}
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
  if (novo && S.atq && agora - S.atq > 450 && S.quadros >= 8) { S.falhas = (S.falhas || 0) + 1; S.erroUlt = S.falta; } // tocou de novo antes de acertar: a palhetada anterior conta como erro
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

// ---------- XP, dias seguidos, meta e conquistas (regras em jogo.js) ----------
const jogo = () => { if (!D.jogo) { let xp = 0; for (const o of Object.values(D.trilha)) for (const [k, v] of Object.entries(o)) if (k !== '$' && v.ok) xp += v.p ? Math.round(v.p / 10) : 5; D.jogo = Jogo.novo(D.dias, xp); Jogo.conquistas(D.jogo, feitos()); salva(); } return D.jogo; }; // quem já usava começa com o que fez
const feitos = () => { const g = D.jogo, tr = Object.values(D.trilha), tocadas = new Set([...Object.keys(D.feito).filter((k) => k.startsWith('tocar-') && D.feito[k]).map((k) => k.slice(6)), ...Object.keys(D.notas).filter((k) => recorde(k) != null)].filter((k) => !CURSO[k])); return { fases: tr.reduce((a, o) => a + Object.entries(o).filter(([k, v]) => k !== '$' && v.ok).length, 0), musicas: tocadas.size, melhor: g.melhor, batidas: Object.keys(g.bat).length, nota: Math.max(0, ...Object.keys(D.notas).map((k) => recorde(k) || 0)), videos: g.vid, acordes: Object.values(D.dom).filter((p) => p >= Trilha.PASSA).length, completas: tr.filter((o) => o.$ >= Trilha.PASSA && Object.entries(o).every(([k, v]) => k === '$' || v.ok) && o.fim).length }; };
function ganha(e) { const g = jogo(), r = Jogo.soma(g, e, dia()); if (r.xp) D.dias[dia()] = 1; if (g.metaNova) { g.metaNova = 0; r.meta = 1; const m = Jogo.soma(g, { t: 'meta' }, dia()); r.xp += m.xp; r.subiu ||= m.subiu; } r.conq = Jogo.conquistas(g, feitos()); salva(); setTimeout(() => contaMac().catch(() => {}), 1500); guardaConta(); return r; }
const FOGO = Icones.icone('fogo', 20);
const nDias = (n) => n + (n === 1 ? ' dia' : ' dias'), minutos = (g) => Math.min(g.meta, Math.floor(Jogo.doDia(g, dia()).seg / 60));
function placar() { const g = jogo(), n = Jogo.nivel(g.xp), s = Jogo.vale(g, dia()), hj = g.ult === dia(), m = minutos(g); return `<a class="placar" href="#jornada" aria-label="Sua jornada: ${nDias(s)} seguidos, nível ${n.n}, ${n.nome}, ${g.xp} XP, ${m} de ${g.meta} minutos hoje"><span class="${hj ? 'aceso' : ''}">${FOGO}<b>${s}</b><small>${s === 1 ? 'dia seguido' : 'dias seguidos'}</small></span><span>${Icones.icone('estrela', 20)}<b>${g.xp.toLocaleString('pt-BR')}</b><small>XP</small></span><span>${Icones.icone('relogio', 20)}<b>${m}/${g.meta}</b><small>minutos hoje</small></span></a>`; }
function premio() { // no fim de cada treino: o que a pessoa ganhou
  const r = S.ganho; if (!r) return ''; const g = jogo(), n = Jogo.nivel(g.xp), l = []; if (r.meta) l.push('Meta de hoje batida.'); if (r.dia) l.push(r.dia.usou ? `A folga segurou sua sequência: ${nDias(r.dia.seq)}.` : r.dia.seq > 1 ? nDias(r.dia.seq) + ' seguidos.' : 'Sequência começada. Volte amanhã.'); if (r.dia?.ganhou) l.push('Você ganhou uma folga para um dia corrido.');
  return `<div class="premio"><div class="fila"><b class="xp">+${r.xp} XP</b><span class="cresce">${r.subiu ? `<b>Novo nível: ${r.subiu.nome}</b>` : `${n.nome}${n.ate ? `<small>Faltam ${n.falta} XP para ${Jogo.NIVEIS[n.n][1]}</small>` : ''}`}</span></div><div class="trilho"><i style="width:${Math.round(n.parte * 100)}%"></i></div>${l.length ? `<p>${l.join(' ')}</p>` : ''}${r.conq.map((c) => `<div class="ganhou">${Icones.selo(DESENHO[Jogo.CONQ.find((y) => y[1] === c.nome)?.[0]] || 'estrela')}<p><b>Conquista: ${c.nome}.</b> ${c.como}.</p></div>`).join('')}</div>`;
}
const DESENHO = { fase: 'aulas', musica: 'musicas', seq3: 'fogo', bat: 'tambor', nota9: 'estrela', video: 'video', seq7: 'semana', ac10: 'acordes', trilha: 'ensina', mus5: 'disco', seq30: 'coroa' }; // um desenho por conquista
T.jornada = () => {
  const g = jogo(), n = Jogo.nivel(g.xp), s = Jogo.vale(g, dia()), c = feitos(), m = minutos(g), ok = Jogo.CONQ.filter(([k]) => g.conq[k]).length;
  return topo('', 'Sua jornada') + `<div class="corpo"><div class="posto"><small>Nível ${n.n} de ${Jogo.NIVEIS.length}</small><h1>${n.nome}</h1><div class="trilho"><i style="width:${Math.round(n.parte * 100)}%"></i></div><p>${g.xp.toLocaleString('pt-BR')} XP${n.ate ? `. Faltam ${n.falta} para ${Jogo.NIVEIS[n.n][1]}.` : '. Você chegou ao topo da roda.'}</p></div>
  <div class="dupla"><div class="${g.ult === dia() ? 'aceso' : ''}">${FOGO}<b>${s}</b><small>${s === 1 ? 'dia seguido' : 'dias seguidos'}</small></div><div>${Icones.icone('folga', 20)}<b>${g.folga}</b><small>${g.folga === 1 ? 'folga guardada' : 'folgas guardadas'}</small></div><div>${Icones.icone('medalha', 20)}<b>${g.melhor}</b><small>sua melhor sequência</small></div></div>
  <p class="sub">${g.ult === dia() ? 'Hoje já valeu.' : s ? 'Um treino hoje mantém a sequência.' : 'Um treino curto já começa uma sequência.'} A folga segura um dia sem treino. A cada 7 dias seguidos você ganha outra, até ${Jogo.MAXFOLGA}.</p>
  ${Icones.menu([['liga', 'Liga da semana', 'Veja sua posição no ranking', 'liga']])}
  <h2>Meta do dia</h2><div class="trilho"><i style="width:${Math.min(100, Math.round(Jogo.doDia(g, dia()).seg / g.meta / 0.6))}%"></i></div><p class="sub">${m >= g.meta ? 'Meta de hoje batida.' : `${m} de ${g.meta} minutos tocando hoje.`}</p><div class="chips">${Jogo.METAS.map((x) => `<button class="chip" data-a="meta:${x}" aria-pressed="${g.meta === x}">${x} minutos</button>`).join('')}</div>
  <h2>Conquistas</h2><p class="sub">${ok} de ${Jogo.CONQ.length}</p><ul class="conqs">${Jogo.CONQ.map(([k, nome, como, f, t]) => { const v = Math.min(t, f(c)); return `<li class="${g.conq[k] ? 'ok' : ''}">${Icones.selo(DESENHO[k] || 'estrela')}<div><b>${nome}</b><small>${como}${g.conq[k] ? '' : t > 1 ? `. ${v} de ${t}` : ''}</small></div>${g.conq[k] ? '<em>Ganhou</em>' : ''}</li>`; }).join('')}</ul></div>`;
};
// notificações: a pessoa liga, escolhe os tipos e a hora; o Mac decide e manda (avisos.js)
const semanaXP = () => { const g = jogo(), d = new Date(), l = []; for (let i = (d.getDay() + 6) % 7; i >= 0; i--) { const x = new Date(d); x.setDate(x.getDate() - i); l.push(g.d[x.toLocaleDateString('sv')]?.xp || 0); } return l.reduce((a, b) => a + b, 0); };
async function contaMac(forca) { // conta ao Mac o que mudou, no máximo uma vez a cada meia hora
  const a = D.avisos; if (!a?.on && !forca || !forca && Date.now() - (a.quando || 0) < 18e5) return; const g = jogo(), s = await Avisos.atual(); if (!s && a.on) return;
  const o = { i: a.i, on: a.on, s, tipos: a.tipos, hora: a.hora, fuso: Avisos.fuso(), cad: a.cad, ult: g.ult, seq: g.seq, xpSem: semanaXP(), sem: dia() }, k = JSON.stringify([o.on, o.s?.endpoint, o.tipos, o.hora, o.fuso, o.ult, o.seq, o.xpSem]); if (k === a.foi) return;
  await Avisos.manda(o); a.foi = k; a.quando = Date.now(); a.dono = ''; salva(); await ligaDono();
}
async function ligaDono() { const a = D.avisos, u = Conta.eu; if (!a?.on || !a.foi || !u || a.dono === u.uid) return; await Avisos.manda({ k: 'dono', i: a.i, tk: await Conta.prova() }); a.dono = u.uid; salva(); } // liga este aparelho à conta, para avisar de pedidos e respostas
const soltaDono = async () => { const a = D.avisos; if (!a?.dono) return; await Avisos.manda({ k: 'solta', i: a.i }); a.dono = ''; salva(); };
const evento = (ev, para = '') => { Conta.prova().then((tk) => Avisos.manda({ k: 'ev', ev, para, tk })).catch(() => {}); }; // só o tipo do fato e para quem; o texto do aviso é fixo no Mac
const sino = () => ['desligado', 'instalar'].includes(Avisos.estado(D.avisos)) ? Icones.menu([['aviso', 'Receber aviso no celular', 'Saiba quando chegar resposta', 'avisos']]) : '';
T.avisos = () => {
  const a = D.avisos, e = Avisos.estado(a), tudo = a || Avisos.novo(); tudo.tipos.contatos ??= 1;
  return topo('', 'Notificações') + `<div class="corpo"><h1>${e === 'ligado' ? 'Eu te chamo para a roda' : 'Quer que eu te chame?'}</h1><p>${e === 'ligado' ? 'No máximo um lembrete por dia. Pedidos e respostas chegam quando acontecem. Sempre entre 9h e 21h.' : 'Um toque no celular na hora do treino. No máximo um por dia, sempre entre 9h e 21h.'}</p>${
    e === 'instalar' ? '<div class="premio"><h2>No iPhone, instale o app antes</h2><p>1. Toque em Compartilhar, no Safari.<br>2. Escolha Adicionar à Tela de Início.<br>3. Abra o Cifra Coach pelo ícone novo e volte aqui.</p></div>'
    : e === 'sem' ? '<p><b>Este navegador não recebe notificações.</b> Tente pelo Chrome ou instale o app na tela inicial.</p>'
    : e === 'negado' ? '<p><b>As notificações estão bloqueadas.</b> Libere nos ajustes do celular para o Cifra Coach e volte aqui.</p>'
    : e === 'desligado' ? `<button class="b pri" data-a="avisosliga" ${S.ligando ? 'disabled' : ''}>${S.ligando ? 'Ligando…' : 'Ligar notificações'}</button>` : ''}${e === 'ligado' ? `<h2>O que eu mando</h2><div class="escolha">${Avisos.TIPOS.map(([k, t, x]) => `<button data-a="avisotipo:${k}" aria-pressed="${!!tudo.tipos[k]}">${t}<small>${x}</small></button>`).join('')}</div><h2>Melhor hora</h2><div class="chips">${[9, 12, 17, 18, 19, 20].map((h) => `<button class="chip" data-a="avisohora:${h}" aria-pressed="${tudo.hora === h}">${h}h</button>`).join('')}</div><button class="b qui" data-a="avisosdesliga">Desligar todas</button>` : ''}<p class="sub">Para avisar com o app fechado, este aparelho envia, cifrados, o endereço de notificação dele, suas escolhas, o último dia de treino, a sequência e o XP. Se você tem conta, ela também vai, para avisar de pedidos e respostas. Nunca som, vídeo ou mensagem.</p></div>`;
};
const chamaAvisos = () => { const e = Avisos.estado(D.avisos); return D.avisosNao || !jogo().ult || !['desligado', 'instalar'].includes(e) ? '' : `<div class="depois convite"><h2>Quer um lembrete amanhã?</h2><p>Eu te chamo na hora do treino e aviso quando chegar música nova.</p><div class="fila"><button class="b sec" data-a="avisosnao">Agora não</button><a class="b pre" href="#avisos">Quero</a></div></div>`; };
// conta: guarda o progresso e junta o de dois aparelhos (conta.js)
let tConta, subindo = null, subiu = 0;
function sincroniza() { // lê o que está na conta, junta com o deste aparelho e guarda o resultado
  return subindo ??= (async () => {
    const u = Conta.eu; if (!u) return; const g = await Conta.le(); if (Conta.eu?.uid !== u.uid) return; // saiu no meio
    const outra = D.conta && D.conta.u !== u.uid, antes = JSON.stringify(D);
    if (outra) { const fica = Object.fromEntries(['canhoto', 'grande', 'flip', 'semMic', 'facil', 'instr', 'nivel', 'visto', 'avisos', 'avisosNao', 'metro', 'vel'].map((k) => [k, D[k]])); for (const k of Object.keys(D)) delete D[k]; Object.assign(D, NOVO(), fica); Uso.zera(); } // entrou outra pessoa: o treino da anterior ficou na conta dela
    const r = Conta.junta(D, g); if (r !== D) Object.assign(D, r); D.conta = { u: u.uid, ...fotoJunto() }; if (D.usoNao && Uso.ligado) Uso.zera(true); Uso.entrega().catch(() => {}); Uso.manda(D, retrato()).catch(() => {}); D.formas ??= {}; M.prefere(D.formas); jogo(); salva();
    const leva = Conta.leva(D); if (JSON.stringify(leva) !== JSON.stringify(g)) await Conta.grava(leva); subiu = Date.now(); await mandaLiga().catch(() => {}); await Mur.sobe().catch(() => {}); await ligaDono().catch(() => {}); if (JSON.stringify(D) !== antes) veste();
  })().finally(() => { subindo = null; });
}
// foto de perfil: a escolhida pela pessoa (D.foto.s), nenhuma (s vazio) ou, sem escolha, a do Google ou Facebook (D.conta.g). Só a própria pessoa vê
const dentro = () => !!D.conta && !D.conta.fora;
const fotoDe = () => { if (!dentro()) return ''; const s = D.foto?.s ?? D.conta.g ?? ''; return /^(https:\/\/|data:image\/jpeg;base64,)/.test(s) ? s : ''; };
const avatar = (px = 44) => { const f = fotoDe(); return `<span class="avatar" style="width:${px}px;height:${px}px">${Icones.icone('conta', Math.round(px * .55))}${f ? `<img src="${esc(f)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`; };
const fotoJunto = () => { const g = Conta.eu?.photoURL; return /^https:\/\//.test(g || '') ? { g: g.replace(/=s\d+-c$/, '=s256-c') } : {}; };
async function encolheFoto(arq) { // quadrado do meio, 256 pontos; redesenhar também tira o local gravado na foto
  const u = URL.createObjectURL(arq), i = new Image(); try { i.src = u; await i.decode(); const l = Math.min(i.naturalWidth, i.naturalHeight), c = document.createElement('canvas'); if (!l) throw Error('vazia'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); x.drawImage(i, (i.naturalWidth - l) / 2, (i.naturalHeight - l) / 2, l, l, 0, 0, 256, 256);
    for (const q of [.85, .7, .5, .3]) { const s = c.toDataURL('image/jpeg', q); if (s.length <= 30000 || q === .3) return s; } } finally { URL.revokeObjectURL(u); } // pequena: divide o espaço da conta com o progresso
}
let campoFoto; // fora da tela: redesenhar a página com a galeria aberta não perde a escolha
function pedeFoto() { if (!campoFoto) { campoFoto = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', id: 'campofoto', hidden: true }); campoFoto.addEventListener('change', async () => { const f = campoFoto.files[0], de = D.conta?.u; campoFoto.value = ''; if (!f) return; let s; try { s = await encolheFoto(f); } catch { return avisa('Não consegui abrir essa foto. Tente outra.'); } if (dentro() && D.conta.u === de) poeFoto({ s }); }); document.body.append(campoFoto); } campoFoto.click(); }
async function poeFoto(o) { D.foto = { ...o, q: Date.now() }; salva(); if (rota[0] === 'conta') pinta(); try { await subindo?.catch(() => {}); await sincroniza(); avisa('Foto atualizada.'); } catch { avisa('A foto já aparece aqui. Vai para a conta quando a internet voltar.'); } }
const guardaConta = (ms = 20000) => { if (!D.conta) return; clearTimeout(tConta); tConta = setTimeout(() => sincroniza().catch(() => {}), ms); };
async function abreConta() { if (!D.conta || D.conta.fora) return; try { if (!await Conta.prepara()) { D.conta.fora = 1; salva(); } else { await sincroniza(); if (['inicio', 'conta', 'jornada'].includes(rota[0])) pinta(); } } catch {} }
const nomeConta = (u) => esc(u.displayName || u.email || 'Você');
// login obrigatório: a pessoa toca a primeira aula sem conta; depois dela, ou a partir do segundo dia, precisa entrar. O progresso vai junto
const precisaConta = () => { if (!D.visto || Conta.eu || D.conta && !D.conta.fora || D.semConta === dia()) return false; if (!D.desde) { D.desde = dia(); salva(); } return (D.jogo?.xp || 0) >= 15 || D.desde !== dia(); }; // 15 XP = a primeira fase de uma música; afinar e conhecer o banjo rendem menos
function entrada(h1, p) { // Google primeiro; e-mail e senha para quem não usa. S.em = 'criar' ou 'entrar'
  const s = S, novo = s.em !== 'entrar', of = s.ocupado ? 'disabled' : '';
  return `<div class="corpo"><h1>${h1}</h1><p>${p}</p><button class="b pri" data-a="contaentra:google" ${of}>Continuar com Google</button>${s.face ? `<button class="b sec" data-a="contaentra:facebook" ${of}>Continuar com Facebook</button>` : ''}<p class="ou"><span>ou com e-mail</span></p>
  <form class="form" data-f="contaemail"><label for="ce">E-mail<input id="ce" type="email" inputmode="email" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(s.mail || '')}" aria-describedby="cerro"></label><label for="cs">${novo ? 'Crie uma senha' : 'Senha'}<input id="cs" type="password" autocomplete="${novo ? 'new-password' : 'current-password'}" aria-describedby="cerro"></label><p class="sub erro-f" id="cerro" role="alert"></p><button class="b pre" type="submit" ${of}>${novo ? 'Criar conta' : 'Entrar'}</button></form>
  <button class="b qui" data-a="contatroca">${novo ? 'Já tenho conta' : 'Criar uma conta'}</button>${novo ? '' : '<button class="b qui" data-a="contaesqueci">Esqueci a senha</button>'}${s.defeito && rota[0] === 'entrar' ? '<button class="b sec" data-a="contahoje">Continuar sem conta por hoje</button>' : ''}
  <p class="sub">Guardamos seu e-mail, seu progresso e, sem o seu nome, como você usa o app. Com Google, também nome e foto. Menores de 18 precisam de um responsável. <a href="privacidade.html">Como cuidamos dos seus dados</a></p></div>`;
}
T.entrar = () => {
  const s = S; if (!s.pronto && !s.falhou && !s.indo) { s.indo = true; Promise.all([Conta.prepara(), Conta.temFacebook()]).then(([u, f]) => { s.face = f === true; s.pronto = true; if (u && s === S) return A.contapronta(); }, () => { s.falhou = true; }).finally(() => { s.indo = false; if (s === S) pinta(); }); }
  const cab = '<div class="topo" style="padding-left:20px"><span>Cifra Coach</span></div>';
  if (s.falhou) return cab + '<div class="corpo"><h1>Sem conexão agora</h1><p>Para criar a conta ou entrar é preciso internet. Seu treino continua guardado neste aparelho.</p><button class="b pri" data-a="contadenovo">Tentar de novo</button><button class="b sec" data-a="contahoje">Continuar sem conta por hoje</button></div>';
  if (!s.pronto) return cab + '<div class="corpo"><p role="status">Um instante…</p></div>';
  return cab + entrada(D.jogo?.xp ? 'Você já começou. Agora guarde.' : 'Crie sua conta e siga tocando', `É grátis. ${D.jogo?.xp ? `Seus ${D.jogo.xp.toLocaleString('pt-BR')} XP vão junto, e` : 'Seu progresso fica guardado, e'} você continua em qualquer celular.`);
};
T.conta = () => {
  const s = S, u = Conta.eu; if (!s.pronto && !s.falhou && !s.indo) { s.indo = true; Promise.all([Conta.prepara(), Conta.temFacebook()]).then(([, f]) => { s.face = f === true; s.pronto = true; }, () => { s.falhou = true; }).finally(() => { s.indo = false; if (s === S) pinta(); }); }
  if (s.falhou) return topo('', 'Sua conta') + '<div class="corpo"><h1>Sem conexão agora</h1><p>Para entrar na conta é preciso internet. Seu treino continua guardado neste aparelho.</p><button class="b pri" data-a="contadenovo">Tentar de novo</button></div>';
  if (!s.pronto) return topo('', 'Sua conta') + '<div class="corpo"><p role="status">Abrindo sua conta…</p></div>';
  if (u && s.apagar && Conta.jeito() === 'senha' && !s.ocupado) return topo('', 'Sua conta') + `<div class="corpo"><h1>Excluir sua conta?</h1><p>Seu cadastro e o progresso guardado na conta serão apagados para sempre. O treino que está neste aparelho continua aqui.</p><form class="form" data-f="contaapaga"><label for="cs">Sua senha, para confirmar<input id="cs" type="password" autocomplete="current-password" aria-describedby="cerro"></label><p class="sub erro-f" id="cerro" role="alert"></p><button class="b pri" type="submit">Excluir para sempre</button></form><button class="b sec" data-a="contanao">Manter minha conta</button></div>`;
  if (u && s.apagar) return topo('', 'Sua conta') + `<div class="corpo"><h1>Excluir sua conta?</h1><p>Seu cadastro e o progresso guardado na conta serão apagados para sempre. O treino que está neste aparelho continua aqui.</p><p class="sub">Vamos pedir que você confirme quem é.</p><button class="b pri" data-a="contaapaga" ${s.ocupado ? 'disabled' : ''}>${s.ocupado ? 'Excluindo…' : 'Excluir para sempre'}</button><button class="b sec" data-a="contanao">Manter minha conta</button></div>`;
  if (u) return topo('', 'Sua conta') + `<div class="corpo"><div class="eu-foto">${avatar(96)}<div><button class="b sec" data-a="foto">${fotoDe() ? 'Trocar foto' : 'Colocar foto'}</button>${D.foto?.s != null && D.conta?.g ? `<button class="b qui" data-a="fotoconta">Usar a foto do ${Conta.jeito() === 'facebook' ? 'Facebook' : 'Google'}</button>` : ''}${fotoDe() ? '<button class="b qui" data-a="fototira">Tirar foto</button>' : ''}</div></div><h1>${u.displayName ? esc(u.displayName) : 'Sua conta está ativa'}</h1><p style="overflow-wrap:anywhere">${u.email ? esc(u.email) + '<br>' : ''}${s.ocupado ? 'Guardando seu progresso…' : subiu ? 'Progresso guardado. Entre com esta conta em outro celular e continue de onde parou.' : 'Ainda não consegui guardar o progresso. Tente de novo.'}</p><button class="b pri" data-a="contaguarda" ${s.ocupado ? 'disabled' : ''}>Guardar agora</button><section class="ajuste"><h2>Ajudar a melhorar o app</h2><div class="seg" role="group"><button data-a="contauso:1" aria-pressed="${Uso.ligado}">Sim</button><button data-a="contauso:" aria-pressed="${!Uso.ligado}">Não</button></div><p class="sub">Conta quais músicas você toca, as posições que prefere e onde trava. Vai cifrado e sem o seu nome.</p></section><a class="sub" href="privacidade.html">Privacidade</a><button class="b qui" data-a="contasai" ${s.ocupado ? 'disabled' : ''}>${Icones.icone('sair', 20)}Sair</button><button class="b qui per" data-a="contaexclui">${Icones.icone('apagar', 20)}Excluir minha conta</button></div>`;
  return topo('', 'Sua conta') + entrada('Leve seu treino para qualquer celular', 'Entre e seu progresso fica guardado. Trocou de aparelho? É só entrar de novo.');
};
// liga da semana: só entra quem quer, com apelido (liga.js); a posição aparece para quem tem conta
let ligaFoi = '';
async function mandaLiga() { const u = Conta.eu; if (!u || !D.liga?.n) return; const l = Liga.linha(D.liga.n, semanaXP()), k = u.uid + JSON.stringify(l); if (k === ligaFoi) return; await Conta.ligaGrava(l); ligaFoi = k; }
T.liga = () => {
  const s = S, cab = topo('', 'Liga da semana'), regra = '<p class="sub">Vale o XP de segunda a domingo. Toda segunda começa de novo, com todo mundo no zero.</p>';
  if (!s.pronto && !s.falhou && !s.indo) { s.indo = true; (async () => { await Conta.prepara(); if (Conta.eu && D.liga?.n) { await sincroniza(); await mandaLiga(); s.l = Liga.lista(await Conta.ligaLe(Liga.semana(), Liga.TOPO), Conta.eu.uid); } s.pronto = true; })().catch(() => { s.falhou = true; }).finally(() => { s.indo = false; if (s === S) pinta(); }); }
  if (s.falhou) return cab + '<div class="corpo"><h1>Não consegui abrir a liga</h1><p>Confira a internet e tente de novo. O XP do seu treino continua valendo.</p><button class="b pri" data-a="contadenovo">Tentar de novo</button></div>';
  if (!s.pronto) return cab + '<div class="corpo"><p role="status">Chamando a roda…</p></div>';
  if (!Conta.eu) return cab + `<div class="corpo"><h1>Quem treinou mais esta semana?</h1><p>Cada treino vale XP e sobe você no ranking. Entre com sua conta e escolha um apelido.</p><a class="b pri" href="#conta">Entrar para participar</a>${regra}</div>`;
  if (!D.liga?.n || s.troca) return cab + `<div class="corpo"><h1>Como a roda te chama?</h1><label for="apelido">Seu apelido<input id="apelido" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(s.nome ?? D.liga?.n ?? '')}" ${s.erro ? 'aria-invalid="true"' : ''} aria-describedby="apelidoajuda"></label><p class="sub" id="apelidoajuda" ${s.erro ? 'role="alert"' : ''}>${s.erro || 'De 2 a 20 letras. Prefira um que não revele seu nome completo.'}</p><button class="b pri" data-a="ligaentra" ${s.ocupado ? 'disabled' : ''}>${s.ocupado ? 'Um instante…' : s.troca ? 'Salvar apelido' : 'Entrar na liga'}</button>${s.troca ? '<button class="b sec" data-a="ligavolta">Voltar</button>' : ''}<p class="sub">Quem tem conta vê seu apelido e o XP da semana. Seu nome, e-mail e foto não aparecem.</p>${regra}</div>`;
  const eu = s.l.find((x) => x.eu), acima = eu && [...s.l].reverse().find((x) => x.x > eu.x), xp = semanaXP();
  return cab + `<div class="corpo"><div class="posto"><small>${Liga.falta()}</small><h1>${eu ? eu.p + 'º lugar' : xp ? 'Fora dos ' + Liga.TOPO + ' primeiros' : 'Sua semana começa agora'}</h1><p>${xp.toLocaleString('pt-BR')} XP nesta semana.${acima ? ` Mais ${acima.x - eu.x + 1} e você passa ${esc(acima.n)}.` : eu && s.l.length > 1 ? ' Segura a ponta.' : ''}</p></div>${xp ? '' : '<p>Faça um treino para aparecer no ranking.</p>'}
  ${s.l.length ? `<ol class="liga">${s.l.map((x) => `<li class="${x.eu ? 'eu' : ''}"${x.eu ? ' aria-current="true"' : ''}><b>${x.p}º</b><span>${esc(x.n)}${x.eu ? '<small>Você</small>' : ''}</span><em>${x.x.toLocaleString('pt-BR')} XP</em></li>`).join('')}</ol>` : ''}${s.l.length === 1 && eu ? '<p>Por enquanto, só você na roda. Chame alguém para tocar.</p>' : ''}<a class="b pri" href="#musicas">Treinar agora</a>${regra}<button class="b sec" data-a="ligatroca">Trocar apelido</button><button class="b qui" data-a="ligasai" ${s.ocupado ? 'disabled' : ''}>${Icones.icone('sair', 20)}Sair da liga</button></div>`;
};
// uso: o que foi aberto, terminado ou largado (uso.js)
const retrato = () => ({ versao: VERSAO, instalado: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, sistema: /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios' : /Android/.test(navigator.userAgent) ? 'android' : 'outro' });
const usoTela = () => { const [t, id] = rota; if (t === 'aprender') Uso.conta('a', id); else if (t !== 'video' && t !== 'fase') Uso.conta('t', t); };
const usoComeca = () => { if (rota[0] === 'video') Uso.conta(treino() === 2 ? 'o' : 'k', rota[1]); };
function largou() { if (!S.tocou || S.cabou || S.fase === 'nota' || S.f || !S.linha?.length) return; Uso.conta('l', S.tocou, Uso.onde(S.kv, S.linha.length)); Uso.conta('r', S.tocou, Math.round(S.vel * 100)); S.tocou = ''; } // saiu no meio
// "Tem algo errado": folha por cima da tela (não perde o ponto da música). Vai cifrado para o Mac (uso.js, bin/cifracoach-uso.mjs --erros)
const ERRADO = [['acorde', 'Acorde errado'], ['letra', 'Letra errada'], ['tempo', 'Fora do tempo'], ['som', 'Problema no som'], ['escuta', 'O app não me ouviu'], ['outro', 'Outra coisa']];
const botaoErro = () => `<button class="b qui" data-a="erroabre">${Icones.icone('bandeira', 20)}Tem algo errado</button>`;
let segs = 0, tMac; // conta só o tempo tocando
function contaTempo(dt) { if (document.hidden || !(Som.banda.rodando() || Som.metro.on || S.F && S.F !== Som.banda && S.F.tocando() || rota[0] === 'fase' && S.q && !S.acabou && Som.ligado() && performance.now() - (S.ti || 0) < 30000)) return; segs += dt; if (segs < 5) return; const g = jogo(); if (Jogo.tempo(g, segs, dia())) g.metaNova = 1; if (['video', 'fase'].includes(rota[0])) Uso.conta('s', rota[1], segs); segs = 0; salva(); }
function pegaVideo() { let v; try { v = localStorage.getItem('cifracoach-gravou'); localStorage.removeItem('cifracoach-gravou'); } catch {} if (!v) return; Uso.conta('g', v); const g = jogo(), d = Jogo.doDia(g, dia()), hoje = !!d.v; d.v = 1; g.vid++; const r = ganha({ t: 'video', hoje }), x = [r.xp ? `+${r.xp} XP pelo vídeo.` : '', ...r.conq.map((c) => 'Conquista: ' + c.nome + '.')].filter(Boolean).join(' '); if (x) avisa(x); }
// só a música inteira vale como nota da música; pedaço e parte ficam marcados como treino
const inteira = (x) => !!x?.total && x.n >= x.total * 0.95;
const recorde = (id) => { const l = (D.notas[id] || []).filter((x) => x.t); return l.length ? Math.max(...l.map((x) => x.n)) : null; };
function guardaNota(x) { if (x?.nota != null && x.n > 3 && !CURSO[rota[1]]) { (D.notas[rota[1]] ??= []).push({ d: dia(), n: x.nota, t: inteira(x) ? 1 : 0, ...(x.vel ? { v: x.vel } : {}) }); D.notas[rota[1]] = D.notas[rota[1]].slice(-30); treinou(); } }

// ---------- ações ----------
const feito = (k) => { const ja = D.feito[k]; D.feito[k] = 1; salva(); if (!ja && ['mao', 'afinador', 'montar', 'trocar', 'escuta'].includes(k) && rota[0] !== 'fase') { const r = ganha({ t: 'aula' }); avisa(`+${r.xp} XP`); } };
const vai = (h) => { location.hash = h; };
const mexe = (f) => { const m = dona(rota[1]); f(m); salva(); pinta(); };
const A = {
  flip() { D.flip = !D.flip; salva(); pinta(); },
  feito(k, h) { feito(k); vai(h); },
  bpm(n) { poeBpm(Som.metro.bpm + +n); }, metrosom(v) { const on = Som.metro.on; Som.metro.samba = v === '1'; guardaMetro(); if (on) Som.metro.liga(); pinta(); }, metrot(n) { const on = Som.metro.on; Som.metro.tempos = +n; guardaMetro(); if (on) Som.metro.liga(); pinta(); },
  metroliga() { if (Som.metro.on) Som.metro.para(); else Som.metro.liga(); pinta(); },
  batuca() { const t = performance.now(), l = S.toques = (S.toques || []).filter((x) => t - x < 6000 && t - (S.toques.at(-1) || t) < 2000); l.push(t); if (l.length > 5) l.shift(); if (l.length > 2) poeBpm(60000 * (l.length - 1) / (t - l[0])); else avisa('Continue batendo no tempo.'); },
  metromus() { D.metroMus = Som.banda.metro = !D.metroMus; salva(); pintaPalco(); },
  antes(id) { const m = musica(id); if (!m) return; S = { linha: m.pos.map((pos) => ({ pos })) }; A.posicoes(); LIVRO.toca = id; },
  nova_versao() { atualiza(true); },
  async religa() { Som.desliga(); S.temSom = 0; S.desdeMic = null; S.h = []; if (await ligaMic()) pinta(); },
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
  autoaf() { S.alvo = null; S.h = []; pinta(); },
  alvo(i) { i = +i; if (S.alvo === i) S.alvo = null; else { S.alvo = i; Som.nota(M.CORDAS[i]); } S.h = []; pinta(); },
  nova() { const id = 'm' + Date.now().toString(36); D.musicas.push({ id, titulo: '', artista: '', texto: '' }); salva(); vai('musica-' + id); },
  guarda() { const x = $('#fx').value, t = $('#ft').value.trim(); if (!M.lerCifra(x).length) return avisa('Não achei acordes nesse texto. Cole a cifra com os acordes em cima da letra.'); S.edita = false; mexe((m) => { if (m.texto !== x) { delete m.dur; delete m.tom;  } m.texto = x; m.titulo = t || 'Sem nome'; m.artista = $('#fa').value.trim(); }); scrollTo(0, 0); },
  apaga() { if (!S.apaga) { S.apaga = true; $('[data-a=apaga]').textContent = 'Toque de novo para confirmar'; return; } D.musicas = D.musicas.filter((m) => m.id !== rota[1]); salva(); vai('musicas'); },
  edita() { S.edita = true; pinta(); scrollTo(0, 0); },
  vermini(i) { S = {}; proxS = { k: +i }; vai('montar-' + rota[1]); },
  tom(n) { const t = musica(rota[1]).tom + +n; mexe((m) => (m.tom = t > 6 ? t - 12 : t < -5 ? t + 12 : t)); },
  tomauto() { mexe((m) => delete m.tom); }, tomzero() { mexe((m) => (m.tom = 0)); },
  facil() { D.facil = !D.facil; Acervo.prontas.forEach((x) => delete x.ids); salva(); pinta(); },
  livro(r, q) { LIVRO.r = +r; LIVRO.q = q; pinta(); document.querySelectorAll('.chips [aria-pressed=true]').forEach((x) => x.scrollIntoView({ block: 'nearest', inline: 'center' })); },
  livrotodo() { LIVRO.l = LIVRO.toca = null; pinta(); scrollTo(0, 0); },
  forma(f) { const k = LIVRO.r + ':' + LIVRO.q; if (f) D.formas[k] = f; else delete D.formas[k]; M.prefere(D.formas); Acervo.prontas.forEach((x) => delete x.ids); delete D.dom[k]; // jeito novo se aprende de novo
    if (rota[0] === 'fase' && S.q) { const f = fasesDe(rota[1]).fs[+rota[2]]; S.q = Trilha.perguntas(f).map((y, i) => ({ ...y, v: S.q[i]?.v, dica: S.q[i]?.dica })); } salva(); pinta(); },
  ouveforma(f) { Som.abre(); const p = M.posicoes({ raiz: LIVRO.r, q: LIVRO.q }).find((x) => x.forma === f); if (p) Som.acorde(p); },
  posicoes(k) { // da música: só os acordes dela. Durante o toque, na ordem em que aparecem
    const l = S.linha ? S.linha.map((e) => e.pos.ac) : rota[0] === 'musica' ? musica(rota[1]).pos.map((p) => p.ac) : null; LIVRO.l = l && [...new Map(l.map((a) => [M.id(a), a])).values()]; LIVRO.de = location.hash.slice(1) || ''; LIVRO.toca = rota[0] === 'video' ? rota[1] : null;
    const a = k ? { raiz: +k.split('~')[0], q: k.split('~')[1] } : LIVRO.l?.[0]; if (a) { LIVRO.r = a.raiz; LIVRO.q = a.q; } vai('acordes'); },
  aprende(...k) { // o acorde novo se aprende dentro da música mais curta que pede por ele
    const c = k.join(':'), l = Acervo.prontas.filter((x) => pronta(x.id)).map((x) => musica(x.id)).filter((m) => m?.pos.some((p) => p.id === c)).sort((a, b) => a.pos.length - b.pos.length)[0]; vai(l ? 'aprender-' + l.id : 'montar-so-' + c); },
  opcao(k, v) { D[k] = v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; salva(); veste(); pinta(); },
  bv(p) { S.bv = +p; pinta(); scrollTo(0, 0); },
  bvfim() { D.visto = 1; salva(); navigator.storage?.persist?.().catch(() => {}); /* pede ao aparelho para não apagar o que a pessoa escolheu */ if (S.bv === 3 && D.nivel === 1) ['7:M', '2:7', '0:M'].forEach((x) => (D.sabe[x] = 9)); S = {}; const h = S.bv, n = D.nivel; vai(n === 2 ? 'musicas' : n === 1 ? (voltaDe = 'trocar', 'afinador') : n === 0 ? 'mao' : ''); pinta(); scrollTo(0, 0); },
  rever() { D.visto = 0; salva(); vai(''); },
  filtro(f) { FILTRO.f = f; FILTRO.n = 40; pinta(); }, mais() { FILTRO.n += 60; $('#lista').innerHTML = listaH(); },
  estilo(e = '') { FILTRO.e = e; FILTRO.n = 40; pinta(); },
  async acervo(id) { const este = S; S.semRede = false; if (rota[0] === 'libera') pinta(); try { await Acervo.abre(); if (este !== S) return; if (destino) { destino = null; return abre(); } location.replace('#' + (id && pronta(id) ? 'video-' + id : 'musicas')); } catch { if (este === S) { S.semRede = true; pinta(); } } },
  afinou() { D.afinado = dia(); feito('afinador'); marcaHoje('afina'); const v = voltaDe; voltaDe = null; vai(v ?? (noTreino() ? 'hoje' : D.feito.montar ? '' : 'montar')); },
  afinaja() { voltaDe = location.hash.slice(1); vai('afinador'); },
  reteste() { S = {}; pinta(); },
  meta(x) { jogo().meta = +x; salva(); pinta(); },
  foto: pedeFoto, fototira: () => poeFoto({ s: '' }), fotoconta: () => poeFoto({}),
  contadenovo() { S = {}; pinta(); },
  async contaentra(q) { const s = S; if (s.ocupado) return; const p = Conta.entra(q); s.ocupado = true; pinta(); await A.contafim(p, s); },
  async contafim(p, s) { // depois do Google, do Facebook ou do e-mail: junta o progresso e segue para onde a pessoa ia
    let ok = false; try { await p; ok = true; } catch (e) { s.defeito = Conta.defeito(e); const t = Conta.erro(e); if (t) avisa(t); }
    if (ok) try { await sincroniza(); avisa('Pronto. Seu progresso está guardado.'); } catch { D.conta ??= { u: Conta.eu?.uid, ...fotoJunto() }; delete D.conta.fora; salva(); avisa('Você entrou, mas não consegui guardar o progresso. Tento de novo sozinho.'); }
    s.ocupado = false; if (s !== S) return ok; if (ok && rota[0] === 'entrar') A.contapronta(); else pinta(); return ok; },
  contapronta() { D.conta ??= { u: Conta.eu?.uid, ...fotoJunto() }; delete D.conta.fora; salva(); abre(); },
  async contaemail() { const s = S; if (s.ocupado) return; const e = $('#ce').value.trim(), k = $('#cs').value, novo = s.em !== 'entrar', b = $('[type=submit]'), diz = (t) => { $('#cerro').textContent = t; }; s.mail = e;
    if (!/^\S+@\S+\.\S+$/.test(e)) { diz('Confira o e-mail.'); return $('#ce').focus(); } if (k.length < 6) { diz(novo ? 'A senha precisa de pelo menos 6 letras ou números.' : 'Confira a senha.'); return $('#cs').focus(); }
    s.ocupado = true; b.disabled = true; diz(''); let u; try { u = await Conta.email(e, k, novo); } catch (x) { s.ocupado = false; b.disabled = false; if (s !== S) return; s.defeito = Conta.defeito(x); const t = Conta.erro(x) || 'Não deu certo agora. Tente de novo.'; if (s.defeito) { pinta(); $('#cerro').textContent = t; } else diz(t); return; } await A.contafim(u, s); },
  contatroca() { S.mail = $('#ce')?.value.trim(); S.em = S.em === 'entrar' ? 'criar' : 'entrar'; pinta(); $('#ce').focus(); },
  async contaesqueci() { const e = $('#ce').value.trim(), diz = (t) => { const x = $('#cerro'); if (x) x.textContent = t; }; if (!/^\S+@\S+\.\S+$/.test(e)) { diz('Escreva seu e-mail acima e toque de novo.'); return $('#ce').focus(); } try { await Conta.esqueci(e); } catch (x) { if (x?.code !== 'auth/user-not-found') return diz(Conta.erro(x)); } diz('Se houver conta com este e-mail, a mensagem para trocar a senha já foi. Olhe também o spam.'); },
  contahoje() { D.semConta = dia(); salva(); abre(); },
  async contauso(v) { const s = S; if (s.ocupado) return; s.ocupado = true; try { await Uso.liga(!!v); D.usoNao = v ? 0 : 1; salva(); guardaConta(0); avisa(v ? 'Obrigado. Isso ajuda a melhorar o app.' : 'Desligado. O que eu tinha guardado será apagado.'); } catch { avisa('Sem internet. Tente de novo.'); } s.ocupado = false; if (s === S) pinta(); },
  async contaguarda() { const s = S; s.ocupado = true; pinta(); try { await sincroniza(); avisa('Progresso guardado.'); } catch { avisa('Sem internet. Seu treino continua neste aparelho.'); } s.ocupado = false; if (s === S) pinta(); },
  async contasai() { const s = S; s.ocupado = true; pinta(); try { await sincroniza(); await soltaDono(); await Uso.manda(D, retrato(), true).catch(() => {}); await Conta.sai(); clearTimeout(tConta); subiu = 0; if (D.conta) D.conta.fora = 1; salva(); avisa('Você saiu. O treino continua neste aparelho.'); s.ocupado = false; if (s === S) return abre(); } catch { avisa('Não consegui guardar antes de sair. Confira a internet e tente de novo.'); } s.ocupado = false; if (s === S) pinta(); },
  contaexclui() { S.apagar = true; pinta(); }, contanao() { S.apagar = false; pinta(); },
  async contaapaga() { const s = S; if (s.ocupado) return; clearTimeout(tConta); const era = D.conta, p = Conta.exclui(subindo, async () => { await soltaDono(); await Uso.apaga(); await Mur.apagaTudo(); await Rod.apagaTudo(); }, $('#cs')?.value); delete D.conta; s.ocupado = true; pinta(); try { await p; subiu = 0; delete D.foto; salva(); s.apagar = false; avisa('Conta excluída.'); s.ocupado = false; if (s === S) return abre(); } catch (e) { D.conta = era; salva(); const t = Conta.erro(e); if (t) avisa(t); } s.ocupado = false; if (s === S) pinta(); },
  async ligaentra() { const s = S, n = Liga.limpo($('#apelido').value); s.nome = n; s.erro = Liga.erro(n); if (s.erro) { pinta(); $('#apelido')?.focus(); return; } const era = D.liga; s.ocupado = true; pinta(); D.liga = { n, q: Date.now() }; try { await mandaLiga(); salva(); guardaConta(500); if (s === S) { S = {}; pinta(); } } catch { D.liga = era; s.ocupado = false; s.erro = 'Não consegui entrar agora. Confira a internet e a hora do celular.'; if (s === S) pinta(); } },
  ligatroca() { S.troca = true; pinta(); $('#apelido')?.focus(); }, ligavolta() { S.troca = false; S.erro = ''; S.nome = null; pinta(); },
  async ligasai() { const s = S, era = D.liga; if (s.ocupado) return; s.ocupado = true; pinta(); D.liga = { n: '', q: Date.now() }; try { await Conta.ligaSai(); ligaFoi = ''; salva(); guardaConta(500); avisa('Você saiu da liga. Seu XP continua com você.'); } catch { D.liga = era; avisa('Sem internet. Tente de novo para sair.'); } s.ocupado = false; if (s === S) pinta(); },
  avisosnao() { D.avisosNao = 1; salva(); pinta(); },
  async avisosliga() { const s = S; S.ligando = true; pinta(); try { await Avisos.assina(); D.avisos = { ...(D.avisos || Avisos.novo()), on: true, foi: '' }; D.avisos.cad ||= dia(); await contaMac(true); salva(); avisa('Pronto. Eu te chamo às ' + D.avisos.hora + 'h.'); } catch (e) { if (D.avisos) D.avisos.on = false; salva(); if (e.message !== 'negado') avisa('Não consegui ligar agora. Confira a internet e tente de novo.'); } if (s === S) { S.ligando = false; pinta(); } },
  async avisosdesliga() { D.avisos.on = false; salva(); pinta(); try { await contaMac(true); avisa('Notificações desligadas.'); } catch { D.avisos.on = true; salva(); pinta(); avisa('Sem internet. Tente de novo para desligar.'); } },
  avisotipo(k) { const t = D.avisos.tipos; t[k] = t[k] ? 0 : 1; salva(); pinta(); clearTimeout(tMac); tMac = setTimeout(() => contaMac(true).catch(() => {}), 2500); },
  avisohora(h) { D.avisos.hora = +h; salva(); pinta(); clearTimeout(tMac); tMac = setTimeout(() => contaMac(true).catch(() => {}), 2500); },
  trocahoje(id) { D.ultima = id; D.hoje = null; planoHoje(); pinta(); },
  treinapior(...k) { vai('trocar-' + rota[1] + '-' + k.join(':').replace('>', '~')); }
};
// ---------- tocar: a música não para e as notas descem na pista ----------
// video = gravação original, com a pista que já vem pronta; tocar = base de samba do app (aulas e treino por partes)
const VERSAO = '2026.12.30-2322'; // escrita por bin/cifracoach-publicar.sh, igual em versao.json e sw.js
const PALCO = { tocar: 1, video: 1, fase: 1 };
const naBanda = () => S.F === Som.banda;
// treino 1 = karaokê: base do app, andamento fixo. treino 2 = com a gravação original. Música ao vivo não entra no app
const treino = (id = rota[1]) => comOriginal(id) ? D.treinos?.[id] || 1 : 1;
const sinc = () => S.y || null; // pista da gravação: { v, sq, fim, T, tom, aj, w }
// pistas que já vêm prontas: [duração da gravação, compasso, 'segundo:acorde …', …]. A duração do vídeo diz qual serve
const lerSq = (s) => s.split(' ').map((x) => { const i = x.indexOf(':'); return [+x.slice(0, i), M.lerAcorde(x.slice(i + 1))]; });
const vids = (p) => [].concat(p?.vs || p?.video?.[0] || []);
function usaPronta(v, d) { // d = duração do vídeo, quando já se sabe
  const p = S.m.pronta, l = p?.s; if (!l?.length) return false; const e = d ? [...l].sort((a, b) => Math.abs(a[0] - d) - Math.abs(b[0] - d))[0] : l[0]; if (d && Math.abs(e[0] - d) > 3.5) return false;
  const c = p.c?.[v] || [0, -0.6], q = lerSq(e[2]); S.y = { v, sq: e[2], T: e[1], fim: q[q.length - 1][0] + e[1] * 2, tom: c[0], aj: c[1], w: c[2] || [] }; return true;
}
const ajuste = (t = S.F?.tempo() || 0) => { // ajuste da pessoa + o que o app aprendeu ouvindo cada trecho
  if (naBanda()) return 0; const y = sinc(), w = y?.w; if (!w?.length) return y?.aj || 0; let k = 0; while (k < w.length && w[k][0] <= t) k++;
  const a = w[k - 1], b = w[k]; return (y.aj || 0) + (!a ? b[1] : !b ? a[1] : a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]));
};
const ajusteDe = (y) => y.aj || 0;
const naGravacao = () => { // que segundo da gravação está soando, também na base sem voz
  if (!naBanda()) return S.F.tempo(); const t = S.F.tempo(), L = S.linha, k = Math.max(0, Pista.quando(L, t)), e = L[k]; return e.o + (t - e.ini) * (e.fo - e.o) / (e.fim - e.ini);
};
const ABAS = [['aprender', 'Aprender'], [1, 'Karaokê'], [2, 'Original']];
const modos = (id, qual) => `<div class="modo" role="group" aria-label="Como tocar">${ABAS.filter(([k]) => k !== 2 || comOriginal(id)).map(([k, t]) => `<button data-a="modo:${k}:${esc(id)}" aria-pressed="${k === qual}">${t}</button>`).join('')}</div>`;
// velocidade: o karaokê guarda a de cada música; a gravação original aceita só três
const VELS = () => naBanda() ? [0.5, 0.6, 0.75, 0.9, 1] : [0.5, 0.75, 1], pct = (v) => Math.round(v * 100) + '%';
const escolheVel = () => `<div class="vels"><p id="rv">Velocidade</p><div class="seg" role="group" aria-labelledby="rv" style="grid-template-columns:repeat(${VELS().length},1fr)">${VELS().map((v) => `<button data-a="vel:${v}" aria-pressed="${Math.abs(v - S.vel) < 0.01}">${pct(v)}</button>`).join('')}</div></div>`;
const PAD = [0, 4]; // batidas da pista: uma por tempo
T.tocar = T.video = (id) => {
  if (!CURSO[id] && !dona(id)) return T.inicio();
  S.F ??= rota[0] === 'video' && treino(id) === 2 ? Video : Som.banda; const x = CURSO[id] ? null : D.musicas.find((y) => y.id === id);
  S.m = musica(id, rota[0] === 'video' ? 0 : undefined); if (rota[0] === 'video' && !pronta(id)) return T.musica(id); if (!S.m?.ev.length) return T.musica(id); if (x) { S.m.m = x; D.ultima = id; salva(); }
  const pt = rota[2] && S.m.partes[+rota[2].slice(1)];
  return `<div class="palco ${naBanda() ? '' : 'comvideo'}">${luz(S.m.titulo)}${topo(S.m.curso ? 'aulas' : rota[0] === 'video' ? 'musicas' : 'musica-' + id, S.m.titulo + (pt ? ' · ' + pt.nome : '')).replace('<span>', '<span role="heading" aria-level="1">').replace(/<\/div>$/, (naBanda() && rota[0] === 'video' ? '<button class="op ritmo" id="ritmo" data-a="ritmo" hidden></button>' : '') + '<button class="op" id="pausar" data-a="pausa" hidden>Pausar</button></div>')}${naBanda() ? '' : '<div id="vaga"></div>'}<div id="din"></div></div>`;
};
function abrePalco() {
  if (!$('#din')) return; S.fase = 'toca'; if (S.f) return abreTrecho();
  if (rota[0] === 'tocar') { montaLinha(); S.vel = D.vel; Som.banda.so = false; Som.banda.metro = !!D.metroMus; Som.banda.velocidade(S.vel); Som.banda.monta(PULSO, -PULSO * 16, (t) => S.linha?.[Pista.quando(S.linha, t)]?.pos); return pintaPalco(); }
  S.vel = naBanda() && D.vels?.[rota[1]] || 1; S.tocou = rota[1]; usoComeca(); usaPronta(vids(S.m.pronta)[0]); montaLinha(); buscaLetra(); const este = S;
  if (!naBanda()) return poeVideo();
  Som.banda.so = false; Som.banda.metro = !!D.metroMus; Som.banda.velocidade(S.vel); Som.banda.monta(S.pulso, -S.pulso * 16, (t) => S.linha?.[Pista.quando(S.linha, t)]?.pos); S.comecou = true; Som.banda.toca(); pintaPalco(); // abre tocando
  const t0 = Som.banda.tempo(); setTimeout(() => { if (este === S && Som.banda.rodando() && Som.banda.tempo() - t0 < 0.05) { Som.banda.pausa(); Som.banda.vai(-S.pulso * 16); S.comecou = false; pintaPalco(); } }, 600); // aparelho que exige um toque
}
function poeVideo() { // abre tocando
  const este = S, y = S.y; S.abrindo = true; S.erro = ''; pintaPalco(); const solta = () => { if (este === S && S.abrindo) { S.abrindo = false; pintaPalco(); } };
  Video.monta($('#vaga'), y.v, (q, d) => {
    if (este !== S || y.v !== S.y.v) return; if (q === 'pronto') { Video.toca(); setTimeout(solta, 3500); } if (q === 'estado' && d === 1) S.comecou = true;
    if (q === 'taxa') S.vel = d; if (q === 'erro') { if (/conexão/.test(d)) S.erro = d; else return outroVideo(); }
    if (q === 'estado' && d === 1) { S.abrindo = false; if (!S.conf) confere(); } pintaPalco();
  });
}
function buscaLetra() { const este = S, v = S.y?.v; Letra.pega(letraDe(rota[1]), v).then((l) => { if (este === S && S.y?.v === v) { S.letra = l; S.kl = null; } }); } // a hora das palavras é a desta gravação
function outroVideo() { // não toca ou é outra gravação: passa sozinho para o próximo da lista
  S.fui = [...(S.fui || []), S.y.v]; const v = vids(S.m.pronta).find((x) => !S.fui.includes(x)); Video.fecha();
  if (!v) { S.abrindo = false; S.erro = 'Esta gravação saiu do ar no YouTube.'; return pintaPalco(); } usaPronta(v); montaLinha(); buscaLetra(); poeVideo();
}
function confere() { // a duração diz qual pista é a desta gravação
  const d = Video.dura(); if (!d) return; const antes = S.y.sq; if (!usaPronta(S.y.v, d)) return outroVideo(); S.conf = true; if (S.y.sq !== antes) montaLinha();
}
function montaLinha() {
  const ev = S.m.ev, y = sinc(); S.marcas = []; S.ac = {}; S.kv = -2;
  if (y) {
    const C = y.T;
    S.linha = lerSq(y.sq).map(([a, ac], k, l) => ({ ini: a, fim: l[k + 1]?.[0] ?? y.fim, pos: M.posicao(M.transpoe(D.facil ? M.simplifica(ac) : ac, y.tom)) })).filter((e) => e.pos && e.fim > e.ini);
    for (const e of S.linha) e.o = e.ini - ajusteDe(y); // hora na gravação, para casar com a letra
    if (naBanda()) { // sem voz: as mesmas trocas, em compassos exatos da base
      const lento = C < 1.1, q = S.pulso = C / (lento ? 4 : 8); let a = 0; for (const e of S.linha) { const n = Math.min(32, Math.max(1, Math.round((e.fim - e.ini) / C * 2)) * (lento ? 2 : 4)); e.fo = e.fim - ajusteDe(y); e.ini = a; e.fim = a += n * q; for (let k = 4; k < n; k += 4) S.marcas.push({ t: e.ini + k * q }); }
      return;
    }
    for (const e of S.linha) { const n = Math.max(0.5, Math.round((e.fim - e.ini) / C * 2) / 2), q = (e.fim - e.ini) / (8 * n); for (let k = 1; k < 8 * n; k++) if (PAD.includes(k % 8)) S.marcas.push({ t: e.ini + k * q }); }
  } else {
    const pt = rota[2] && S.m.partes[+rota[2].slice(1)], g = pt ? pt.ev : ev, voltas = pt ? 40 : S.m.curso ? 3 : 1; let a = 0; S.linha = []; S.porVolta = g.length;
    for (let v = 0; v < voltas; v++) for (const e of g) { S.linha.push({ ini: a, fim: a + e.dur, pos: e.pos, i: ev.indexOf(e) }); for (let k = 4; k * PULSO < e.dur - 0.01; k += 4) S.marcas.push({ t: a + k * PULSO }); a += e.dur; }
  }
}
const relogio = () => { const t = S.F.tempo(); return t + ajuste(t); };
const fala = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
// no fim do karaokê, tocado até a última troca: convida a gravar. Com nota, só a partir de 7; quem foi mal vê o que melhorar
const convida = () => rota[0] === 'video' && treino() === 1 && !S.f && S.cabou && (!S.res?.n || S.res.nota >= 7);
const cartaoGrava = (texto, cor) => `<div class="depois convite"><h2>Agora grave a sua</h2><p>${texto}</p><button class="b ${cor}" data-a="gravar:${esc(rota[1])}">Gravar meu vídeo</button></div>`;
const convite = () => convida() ? cartaoGrava(`Uns 20 segundos tocando ${esc(S.m.titulo)}. Sai um vídeo com os acordes na tela, pronto para postar.`, noTreino() ? 'sec' : 'pri') : '';
// na aula, só depois da última fase de batida, e se passou. "Próxima fase" segue como botão principal
const conviteBatida = () => S.f === S.x.fs.filter((f) => f.tipo === 'batida').at(-1) && (S.p == null || S.p >= Trilha.PASSA) ? cartaoGrava(`${S.p == null ? '' : `Você já tem o ${batidaDe().nome.toLowerCase()} na mão. `}Uns 20 segundos de ${esc(S.x.m.titulo)} e sai um vídeo pronto para postar.`, 'pre') : '';
function pintaPalco() {
  const el = $('#din'); if (!el) return; const id = rota[1], f = S.fase, on = S.F.rodando(); $('#pausar').hidden = !(f === 'toca' && on); const rt = $('#ritmo'); if (rt) { rt.hidden = $('#pausar').hidden; rt.innerHTML = Icones.icone('metronomo') + pct(S.vel); rt.setAttribute('aria-label', `Velocidade: ${pct(S.vel)}. Mudar`); }
  if (S.erro) { el.innerHTML = `${rota[0] === 'video' ? modos(id, treino()) : ''}<div class="corpo"><h2>${esc(S.erro)}</h2>${rota[0] === 'video' ? '<p>O karaokê funciona sem o vídeo.</p><button class="b pri" data-a="modo:1">Tocar no karaokê</button>' : ''}${/conexão/.test(S.erro) ? '<button class="b sec" data-a="denovo">Tentar de novo</button>' : ''}<a class="b sec" href="#musicas">Escolher outra música</a></div>`; return; }
  if (f === 'toca') {
    if (!$('#tampa')) { el.innerHTML = (rota[0] === 'video' ? modos(id, treino()) : '') + (D.descendo ? '<div class="hud"><span class="nome" id="ag"></span><span id="dp"></span><b id="placar"></b></div><div class="caixa"><canvas id="pista" data-a="pausa" role="img" aria-label="Pista de notas"></canvas><div id="tampa"></div></div>' : '<div class="caixa"><div class="toque" data-a="pausa"><div class="cartas"><div class="carta agora" id="agora"><small id="quando">Agora</small><b id="ag"></b><div id="c1"></div></div><div class="carta prox"><small>Depois</small><b id="dp"></b><div id="c2"></div><div class="barrinha"><i id="bt"></i></div></div></div><div class="passo"><i></i><i></i><p class="conta" id="placar"></p><i></i><i></i></div><div class="canto" id="lt"></div><div class="vem" id="vem"></div></div><div id="tampa"></div></div>'); S.kv = -2; S.kl = null; }
    const tp = $('#tampa'), y = sinc(), comecou = S.comecou; tp.hidden = on; if (on) return; if (S.f) { tp.className = comecou ? '' : 'cheio'; tp.innerHTML = tampaTrecho(); return; } if (S.abrindo) { tp.innerHTML = '<p style="text-align:center"><b>Já vai começar…</b></p>'; return; }
    tp.innerHTML = `<button class="b pri" data-a="toca">${comecou ? 'Continuar' : 'Tocar'}</button>${comecou && S.av ? '<button class="b pre" data-a="termina">Parar e ver a nota</button>' : ''}${!S.av && !D.semMic ? '<button class="b pre" data-a="valendo">Tocar valendo nota</button>' : ''}${escolheVel()}<div class="ops">${comecou ? '<button class="op" data-a="denovo">Do começo</button>' : ''}${y ? `<button class="op" data-a="laco" aria-pressed="${!!S.laco}">${S.laco ? 'Repetindo' : 'Repetir trecho'}</button>` : ''}<button class="op" data-a="vista">${D.descendo ? 'Ver acordes e letra' : 'Ver notas descendo'}</button></div>${naBanda() ? `<button class="b sec" data-a="metromus" aria-pressed="${!!D.metroMus}">Metrônomo: ${D.metroMus ? 'ligado' : 'desligado'}</button>` : ''}<button class="b sec" data-a="posicoes">Trocar posições</button>${rota[0] === 'video' ? botaoErro() : ''}`;
    return;
  }
  const h = {
    fone: () => S.fone === 'vaza' ? '<h2>Estou ouvindo a música pelo microfone</h2><p>A nota tem que ser só sua. Ponha o fone, confira se o som saiu nele e teste de novo.</p><button class="b pri" data-a="medefone">Testar de novo</button><button class="b sec" data-a="semnota">Tocar sem nota</button>'
      : S.fone ? `<h2>${S.fone === 'silencio' ? 'Fique em silêncio um instante' : 'Agora a música, ainda sem tocar'}</h2>${ouvido('Conferindo o fone…')}<button class="b sec" data-a="semnota">Cancelar</button>`
      : '<h2>Para valer nota, use fone</h2><p>A música fica no seu ouvido e eu escuto só o banjo. Com fio funciona melhor.</p><button class="b pri" data-a="medefone">Estou de fone</button><button class="b sec" data-a="semnota">Agora não</button>',
    nota: () => S.f ? fimTrecho() : (S.res?.n ? boletim(S.res, !!sinc()).replace('<div class="fita">', () => premio() + convite() + '<div class="fita">') : `<h1>${S.cabou ? 'Da primeira à última troca' : 'Boa! Amanhã tem mais'}</h1>` + premio() + convite()) + `${S.pts ? `<p><b>${S.pts.p.toLocaleString('pt-BR')} pontos.</b> Maior sequência: ${S.pts.max}.</p>` : ''}${noTreino() ? '<a class="b pri" href="#hoje">Continuar o treino de hoje</a>' : ''}<button class="b ${noTreino() || convida() ? 'sec' : 'pri'}" data-a="denovo">Tocar de novo</button>${rota[0] === 'video' && treino() === 1 && comOriginal(id) ? '<button class="b pre" data-a="modo:2">Agora com a original</button>' : ''}${rota[0] === 'video' ? `<a class="b sec" href="#aprender-${esc(id)}">Treinar os acordes desta música</a>` : ''}${S.pior ? `<button class="b sec" data-a="treinapior:${S.pior}">Treinar a troca mais lenta</button>` : ''}${rota[0] === 'video' && !S.f ? botaoErro() : ''}`
  }[f];
  if (h) el.innerHTML = '<div class="corpo">' + h() + '</div>';
}
function tela() { // canvas no tamanho certo para a nitidez do aparelho
  const c = $('#pista'); if (!c) return null; const r = Math.min(3, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return null;
  if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); } const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); return { x, w, h };
}
Q.tocar = Q.grav = Q.video = () => {
  const F = S.F; if (!F) return; if (naBanda()) Som.banda.gira(); const y = sinc(), agora = performance.now();
  if (S.fase === 'fone' && S.fone && S.fone !== 'vaza' && Som.ligado()) { // prova do fone: com a música tocando, o microfone tem que continuar no silêncio
    const n = Som.nivel(); mostraNivel(n);
    if (S.fone === 'silencio') { S.sil.push(n); if (agora - S.ft > 1800) { S.sil.sort((a, b) => a - b); ruido = Math.max(0.0003, S.sil[S.sil.length >> 1]); S.fone = 'som'; S.som = []; S.ft = 0; F.vai(S.linha[S.linha.length >> 1].ini); F.toca(); pintaPalco(); } return; }
    if (!F.tocando()) return; S.ft ||= agora; if (agora - S.ft > 700) S.som.push(n); if (agora - S.ft < 4200) return;
    S.som.sort((a, b) => a - b); if (S.som[Math.floor(S.som.length * 0.8)] > Math.max(0.0012, ruido * 2.2)) { S.fone = 'vaza'; F.pausa(); return pintaPalco(); }
    S.fone = null; S.fase = 'toca'; comecaNota(); F.vai(Math.max(0, S.linha[0].ini - 4 - ajuste())); pintaPalco(); return;
  }
  if (S.fase !== 'toca' || S.erro || !S.linha?.length) return; const q = D.descendo && tela(); if (D.descendo && !q) return;
  const t = relogio(), on = F.tocando(), L = S.linha, k = q ? Pista.desenha(q.x, { ...q, t, linha: L, marcas: S.marcas.filter((m) => m.t > t && m.t < t + 6), olha: 5.5 * Math.max(0.6, S.vel), canhoto: D.canhoto, acertos: S.ac, calmo: calmo() }) : Pista.quando(L, t);
  if (!q) mostraCartas(k, t);
  if (S.laco && on && t >= S.laco[1]) { F.vai(S.laco[0] - 1.5 - ajuste()); if (S.av) comecaNota(); return; }
  if (on && S.av) {
    let c = null; const { n, novo } = ataque(); S.av.quadro(t, n, limiar(), () => (c = Som.notas())); const e = L[k];
    if (e && c && !S.ac[k]) { if (novo && t - e.ini > 0.03) S.bateu = k; const r = M.confere(c, e.pos); S.bons = S.kb === k && r.limpo ? S.bons + 1 : r.limpo ? 1 : 0; S.kb = k; if (S.bons >= 3 && (S.bateu === k || t - e.ini > 0.25)) { S.ac[k] = 1; const p = S.pts; p.seq++; p.max = Math.max(p.max, p.seq); p.p += 100 * Math.min(4, 1 + Math.floor(p.seq / 8)); D.sabe[e.pos.id] = (D.sabe[e.pos.id] || 0) + 1; } }
  }
  if (k !== S.kv) {
    if (S.av && k > 0 && S.kv === k - 1 && !S.ac[k - 1]) S.pts.seq = 0; S.kv = k; const e = L[k]; let j = Math.max(0, k + 1); while (e && L[j] && L[j].pos.id === e.pos.id) j++;
    if (D.descendo) { poe('#ag', e ? e.pos.nome : L[0].pos.nome); poe('#dp', e ? L[j] ? 'depois ' + L[j].pos.nome : 'última' : 'primeiro acorde'); }
    if (rota[2] && k >= 2 * S.porVolta && !S.marcou) { S.marcou = true; D.partes[rota[1] + rota[2]] = 1; marcaHoje('parte'); treinou(); }
  }
  poe('#placar', k < 0 && on ? 'Entra em ' + Math.max(1, Math.ceil((L[0].ini - t) / S.vel)) : S.av ? S.pts.p.toLocaleString('pt-BR') + (S.pts.seq > 1 ? ' ×' + S.pts.seq : '') : S.porVolta && rota[2] ? 'Volta ' + (Math.floor(Math.max(0, k) / S.porVolta) + 1) : Math.max(0, k) + 1 + ' de ' + L.length);
  if (on && t > L[L.length - 1].fim + 0.3) { S.cabou = true; termina(); }
};
// acorde em pé, como o braço visto de frente: corda 4 à esquerda (espelha para canhoto)
function carta(p) {
  const j = janela(p), X = (i) => 26 + (D.canhoto ? 3 - i : i) * 30, Y = (f) => 22 + (f - j.base - 0.5) * (120 / j.n), COR = ['', '#FFC94D', '#FF8A65', '#8AB8FF', '#FFFFFF']; const id = 'm' + (carta.n = (carta.n || 0) + 1); let h = `<defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#35190F"/><stop offset=".45" stop-color="#5A3020"/><stop offset="1" stop-color="#2E150C"/></linearGradient></defs><rect x="16" y="20" width="110" height="125" rx="5" fill="url(#${id})"/>`; for (let f = 1; f <= j.n; f++) if ([3, 5, 7, 10, 12].includes(j.base + f)) h += `<circle cx="71" cy="${Y(j.base + f)}" r="3.6" fill="#E9E3D6" opacity=".55"/>`;
  for (let f = 0; f <= j.n; f++) h += `<rect x="16" y="${22 + f * 120 / j.n - (f || j.base ? 1 : 4)}" width="110" height="${f || j.base ? 2.4 : 6}" fill="${f || j.base ? '#B9AF9C' : '#FFF8EC'}"/>`;
  for (let i = 0; i < 4; i++) h += `<rect x="${X(i) - 1}" y="22" width="2" height="120" fill="#F3E9D6" opacity=".85"/>`;
  if (j.base) h += `<text x="3" y="${Y(j.base + 1) + 5}" font-size="15" fill="#C9CDD1">${j.base + 1}</text>`;
  if (p.pestana) { const c = ondeEsta(p, 1), xs = c.map((o) => X(o.i)); h += `<rect x="${Math.min(...xs) - 12}" y="${Y(c[0].casa) - 12}" width="${Math.max(...xs) - Math.min(...xs) + 24}" height="24" rx="12" fill="${COR[1]}"/>`; }
  p.d.forEach((d, i) => { h += d ? `<circle cx="${X(i)}" cy="${Y(p.f[i])}" r="12" fill="${COR[d]}"/><text x="${X(i)}" y="${Y(p.f[i]) + 5.5}" font-size="16" fill="#16181A">${d}</text>` : p.f[i] ? '' : `<circle cx="${X(i)}" cy="9" r="5" fill="none" stroke="#FFF8EC" stroke-width="2"/>`; });
  return `<svg viewBox="-8 0 144 148" role="img" aria-label="${esc(p.nome + ': ' + falaPos(p))}" font-weight="800" text-anchor="middle">${h}</svg>`;
}
const troca = (k) => { const L = S.linha; let j = k + 1; while (L[j] && L[j].pos.id === L[Math.max(0, k)].pos.id) j++; return k < 0 ? 0 : j; }; // próxima posição diferente
function mostraCartas(k, t) {
  if (naBanda()) { const q = S.pulso || PULSO, b = Math.floor(t / (q * 4) + 0.02), n = ((b % 4) + 4) % 4; if (n !== S.bat) { S.bat = n; document.querySelectorAll('.passo i').forEach((x, i) => x.classList.toggle('on', S.F.tocando() && i === n)); } } // metrônomo à vista
  const L = S.linha, e = L[Math.max(0, k)], j = troca(Math.max(0, k)), px = L[j];
  if (k !== S.kc || !$('#c1').firstChild) {
    if (!$('#c1').firstChild || S.pc !== e.pos.id) { $('#c1').innerHTML = carta(e.pos); S.pc = e.pos.id; S.desde = Math.max(0, k); } S.kc = k;
    poe('#quando', k < 0 ? 'Prepare' : 'Agora'); poe('#ag', e.pos.nome); poe('#dp', px ? px.pos.nome : 'Fim'); $('#c2').innerHTML = px ? carta(px.pos) : '';
    const v = []; for (let q = j; L[q] && v.length < 4;) { q = troca(q); if (L[q]) v.push(L[q].pos); } $('#vem').innerHTML = v.map((p) => `<div><b>${esc(p.nome.length > 9 ? p.cifra : p.nome)}</b>${carta(p)}</div>`).join('');
  }
  $('#agora').classList.toggle('certo', !!S.ac[k]); const de = k < 0 ? t : L[Math.min(S.desde ?? k, k)].ini; $('#bt').style.transform = `scaleX(${px && k >= 0 ? Math.min(1, Math.max(0, (t - de) / (px.ini - de))) : 0})`;
  const l = S.letra; if (!l) return; const g = naGravacao(), n = Letra.onde(l, g + 0.15);
  if (n !== S.kl) { S.kl = n; $('#lt').innerHTML = [n < 0 ? null : l[n], l[n + 1]].map((v, i) => v ? `<p class="${i ? 'abaixo' : 'canta'}">${verso(v, l[n + 1 + i])}</p>` : '').join(''); S.pal = [...document.querySelectorAll('.canta .w b')]; }
  if (n >= 0) l[n].p.forEach((p, i) => { const b = S.pal[i], f = Math.round(Math.min(1, Math.max(0, (g - p.a) / (p.b - p.a))) * 20) * 5 + '%'; if (b && b.dataset.f !== f) { b.dataset.f = f; b.style.setProperty('--f', f); } });
}
function verso(v, seg) { // acordes em cima da palavra em que mudam
  const ac = v.p.map(() => []), sobra = [], ate = Math.min(seg?.t ?? 1e9, v.fim + 4); let ult = '';
  for (const e of S.linha) { if (e.o < v.t - 0.35) { ult = e.pos.id; continue; } if (e.o >= ate - 0.35) break; if (e.pos.id === ult) continue; ult = e.pos.id; const i = v.p.findIndex((p) => e.o < p.b - (p.b - p.a) * 0.25); (i < 0 ? sobra : ac[i]).push(e.pos.cifra); }
  return v.p.map((p, i) => `<span class="w"><i>${ac[i].join(' ')}</i><b>${esc(p.x)}</b></span>`).join(' ') + (sobra.length ? ` <span class="w"><i>${sobra.join(' ')}</i><b>&nbsp;</b></span>` : '');
}
function comecaNota() { if (rota[0] === 'video' && !S.f) Uso.conta('v', rota[1]); S.av = Nota.novo(S.linha.map((e, i) => ({ ...e, i }))); S.pts = { p: 0, seq: 0, max: 0 }; S.ac = {}; S.kv = -2; S.vmin = S.vel; }
function termina() {
  const ate = relogio(), id = rota[1], antes = recorde(id); S.F.pausa(); S.res = null; S.pior = '';
  if (S.av) {
    const r = S.av.fim(ate); S.av = null; Som.desliga(); Som.banda.so = false; Som.banda.metro = !!D.metroMus; r.total = rota[2] ? 0 : S.linha.length; if (!S.f && S.vmin < 1) r.vel = S.vmin;
    if (r.n > 3) { S.res = r; if (!S.f) guardaNota(r); const pior = {}; r.l.forEach((x, j) => { const a = r.l[j - 1]; if (!a || a.pos.id === x.pos.id || x.tipo === 'mudo') return; const s = x.tipo === 'atraso' ? x.atraso + 0.6 : x.tipo === 'certo' ? 0.6 : 1.5; guardaTroca([a.pos, x.pos], s); (pior[a.pos.id + '>' + x.pos.id] ??= []).push(s); }); const p = Object.entries(pior).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length]).sort((a, b) => b[1] - a[1])[0]; if (p?.[1] > 0.7 && !CURSO[id]) S.pior = p[0]; }
  }
  if (S.f) { if (S.cabou) guardaFase(rota[1], S.f, S.res ? Math.round(S.res.nota * 10) : null); }
  else if (S.cabou) { marcaHoje('musica'); feito('tocar-' + id); treinou(); const d = Jogo.doDia(jogo(), dia()), hoje = d.m?.[id]; (d.m ??= {})[id] = 1; S.ganho = ganha({ t: 'musica', nota: S.res?.n ? S.res.nota : null, antes, hoje }); if (!S.res) S.m.pos.forEach((p) => (D.sabe[p.id] = (D.sabe[p.id] || 0) + 1)); salva(); }
  if (!S.f && rota[0] === 'video') { if (S.cabou) { Uso.conta('f', id); Uso.conta('r', id, Math.round(S.vel * 100)); } else largou(); if (S.res?.n) Uso.conta('n', id, S.res.nota); }
  S.fase = 'nota'; pintaPalco(); scrollTo(0, 0);
}
Object.assign(A, {
  toca() { if (!S.F.pronto()) return avisa('Ainda está carregando.'); S.comecou = true; S.ritmo = false; S.F.velocidade(S.vel); S.F.toca(); const s = S; setTimeout(() => { if (s === S) pintaPalco(); }, 60); if (!naBanda()) setTimeout(() => { if (s === S && S.fase === 'toca' && !Video.rodando()) avisa('Toque no vídeo para começar.'); }, 2000); },
  pausa() { if (S.fase !== 'toca' || !S.F.rodando()) return; S.F.pausa(); const s = S; setTimeout(() => { if (s === S) pintaPalco(); }, 60); },
  async valendo() { if (!naBanda()) { S.fase = 'fone'; S.fone = null; return pintaPalco(); } const s = S; if (!await ligaMic() || s !== S) return; Som.banda.so = true; comecaNota(); if (S.f) S.F.vai(-S.pulso * 16); A.toca(); },
  async medefone() { const s = S; S.F.pausa(); if (!await ligaMic() || s !== S) return; S.sil = []; S.fone = 'silencio'; S.ft = performance.now(); pintaPalco(); },
  semnota() { S.F.pausa(); S.F.vai(0); S.av = S.fone = null; S.fase = 'toca'; Som.desliga(); pintaPalco(); },
  termina() { termina(); },
  denovo() { S.F.pausa(); largou(); S = {}; app.innerHTML = ''; pinta(); abrePalco(); },
  vel(v) { S.vel = +v; if (S.vmin) S.vmin = Math.min(S.vmin, S.vel); if (rota[0] === 'tocar') D.vel = S.vel; else if (naBanda()) { D.vels ??= {}; if (S.vel === 1) delete D.vels[rota[1]]; else D.vels[rota[1]] = S.vel; } salva(); S.F.velocidade(S.vel); if (S.ritmo) return A.toca(); pintaPalco(); },
  ritmo() { if (S.fase !== 'toca' || !S.F.rodando()) return; A.pausa(); S.ritmo = true; }, // veio tocando: escolheu, volta a tocar
  modo(v, id) {
    if (v === 'aprender') return rota[0] === 'aprender' || vai('aprender-' + id); if (rota[0] === 'aprender') { (D.treinos ??= {})[id] = +v; salva(); return vai('video-' + id); }
    if (+v === treino() && S.fase !== 'nota') return; (D.treinos ??= {})[rota[1]] = +v; salva(); largou(); Video.fecha(); Som.banda.fecha(); Som.desliga(); S = {}; app.innerHTML = ''; pinta(); abrePalco(); },
  vista() { D.descendo = !D.descendo; salva(); $('#din').innerHTML = ''; pintaPalco(); },
  laco() { if (S.laco) S.laco = null; else { const L = S.linha, a = Math.floor(Math.max(0, S.kv) / 8) * 8; S.laco = [L[a].ini, L[Math.min(L.length, a + 8) - 1].fim]; } pintaPalco(); },
  ytir(t) { S.fase = 'toca'; S.comecou = true; S.av = null; pintaPalco(); S.F.vai(+t); A.toca(); }
});
// ---------- aprender: a trilha de cada música ----------
let memo = {};
function fasesDe(id) { // as mesmas trocas que o karaokê toca, separadas em fases
  const k = id + D.facil + JSON.stringify(D.formas) + VERSAO; if (memo.k === k) return memo; const antes = S;
  S = { F: Som.banda, m: musica(id, 0) }; usaPronta(vids(S.m.pronta)[0]); montaLinha(); const x = S; S = antes;
  return (memo = { k, m: x.m, y: x.y, L: x.linha, marcas: x.marcas, pulso: x.pulso, fs: Trilha.fases(x.linha) });
}
const luz = (t) => `<i class="luz" style="--luz:${Capas.cor(t)}"></i>`;
const E_ = (l) => l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l.at(-1) : l[0] || '';
const nomeFase = (f) => f.tipo === 'acordes' ? E_(f.pos.map((p) => p.nome)) : f.tipo === 'sequencia' ? 'Na ordem da música' : f.tipo === 'batida' ? ['A batida: primeira metade', 'A batida inteira', 'A batida nas trocas da música'][f.parte - 1] : f.num ? f.aula ? 'O mesmo pedaço, no ritmo' : 'Mais um pedaço da música' : 'Ensaio geral';
const subFase = (f) => f.tipo === 'acordes' ? (f.aula > 1 ? 'Os próximos que a música pede' : 'Os primeiros que a música pede') : f.tipo === 'sequencia' ? f.seq.slice(0, 5).map((x) => x.pos.nome).join(', ') + (f.seq.length > 5 ? '…' : '') : f.tipo === 'batida' ? ['Escolha a sua e comece num acorde só', 'Eu toco, você responde', 'As duas mãos juntas, devagar'][f.parte - 1] : f.num ? 'Com a percussão, bem devagar' : 'O começo da música, quase no tempo';
function pontoDe(id, f) { // o que a pessoa já fez aqui ou já aprendeu em outra música
  const o = D.trilha[id]?.[f.k]; if (o) return o; const v = f.tipo === 'acordes' ? f.pos.map((p) => D.dom[p.id]) : f.tipo === 'batida' && f.parte < 3 ? [D.bat?.[f.k]] : [];
  return v.length && v.every((x) => x >= Trilha.PASSA) ? { p: Math.round(v.reduce((a, b) => a + b, 0) / v.length), ok: 1, ja: 1 } : null;
}
function andamento(id) { const x = fasesDe(id), l = x.fs.map((f) => pontoDe(id, f)), falta = l.findIndex((o) => !o?.ok); return { ...x, l, prox: falta < 0 ? l.length : falta, total: Math.round(l.reduce((a, o) => a + (o?.p || 0), 0) / l.length) }; }
function guardaFase(id, f, p) { // vale a melhor tentativa; sem microfone a fase passa, mas não ganha percentual
  const o = (D.trilha[id] ??= {}), v = o[f.k] || {}; S.antes = v.p; S.p = p; o[f.k] = { p: Math.max(v.p || 0, p || 0), ok: v.ok || p == null || p >= Trilha.PASSA ? 1 : 0 }; const an = andamento(id); o.$ = an.total; if (an.prox === an.l.length) o.fim = 1; marcaHoje('aula'); treinou(); if (f.tipo === 'batida' && p >= Trilha.PASSA) jogo().bat[D.batida || 'teleco'] = 1; S.ganho = ganha({ t: 'fase', tipo: f.tipo === 'trecho' && !f.num ? 'ensaio' : f.tipo, p, antes: v.p, ok: v.ok });
}
const estr = (p) => `<span class="estr" role="img" aria-label="${Trilha.estrelas(p)} de 3 estrelas">${[1, 2, 3].map((i) => `<i class="${Trilha.estrelas(p) >= i ? 'on' : ''}">★</i>`).join('')}</span>`;
// onde o acorde entra na música: a letra vem da internet na hora e nunca fica guardada
const letras = {};
function pegaLetra(id) { if (id in letras) return; letras[id] = null; Letra.pega(letraDe(id), vids(musica(id)?.pronta)[0]).then((l) => { if (!l) return void delete letras[id]; letras[id] = l; if (rota[0] === 'fase' && rota[1] === id && !S.F && !S.acabou) pinta(); }); }
function naLetra(i) {
  const l = letras[rota[1]], e = S.x.L[i]; if (!l || !e) return ''; const n = Letra.onde(l, e.o + 0.35), v = l[n]; if (!v) return '<p class="nalet">Na introdução</p>'; if (e.o > v.fim + 3) return '<p class="nalet">No solo, sem voz</p>';
  let k = v.p.findIndex((p) => e.o < p.b - (p.b - p.a) * 0.25); if (k < 0) k = v.p.length - 1; return `<p class="nalet">${v.p.map((p, q) => q === k ? `<b>${esc(p.x)}</b>` : esc(p.x)).join(' ')}</p>`;
}
const partitura = (f, i) => `<div class="partitura" role="img" aria-label="Sequência: ${f.seq.map((x) => x.pos.nome).join(', ')}">${f.seq.map((x) => `<span class="${x.i === i ? 'aqui' : i >= 0 && x.i < i ? 'foi' : ''}">${esc(x.pos.nome.length > 7 ? x.pos.cifra : x.pos.nome)}</span>`).join('')}</div>`;
T.aprender = (id) => {
  if (!pronta(id)) return T.musica(id); dona(id); const x = andamento(id), n = x.fs.length, st = x.l.reduce((a, o) => a + (o ? Trilha.estrelas(o.p) : 0), 0), P_ = (f) => f.aula ? 'Aula ' + f.aula + ' · ' + { acordes: 'Acordes', sequencia: 'Sequência', trecho: 'Ritmo', batida: 'Mão direita' }[f.tipo] : 'Música';
  return luz(x.m.titulo) + topo('musicas', x.m.artista || '') + modos(id, 'aprender') + `<div class="corpo"><div class="dominio"><div class="capona">${Capas.img(x.m.titulo)}${anel(x.total)}</div><div><small>${esc(x.m.titulo)}</small><h1>${x.prox === n ? 'Pronta para a roda' : !x.prox ? 'A aula é a própria música' : x.prox < n / 2 ? 'Você está pegando o jeito' : 'Falta pouco para a roda'}</h1><p class="sub">${x.prox} de ${n} fases · ${st} de ${n * 3} estrelas</p></div></div><button class="b sec" data-a="gravar:${esc(id)}">Gravar meu vídeo</button>
  <ol class="mapa">${x.fs.map((f, i) => { const o = x.l[i], preso = i > x.prox && !o?.ok, d = `${o?.ok ? o.p ? anel(o.p, '✓', 'ok') : anel(100, '✓', 'ok') : o ? anel(o.p, i + 1, 'vez') : anel(0, preso ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>' : i + 1, preso ? '' : 'vez')}<span class="cresce"><small>${P_(f)}</small><b>${esc(nomeFase(f))}</b>${i === x.prox ? `<small>${esc(subFase(f))}</small>` : ''}</span>${o?.p ? `<span class="pt"><b>${o.p}%</b>${estr(o.p)}</span>` : o?.ok ? '<small>feita</small>' : ''}`; return `<li class="${i === x.prox ? 'atual' : preso ? 'preso' : 'feita'}">${preso ? `<div aria-label="Fase ${i + 1}, ainda fechada">${d}</div>` : `<a href="#fase-${esc(id)}-${i}">${d}</a>`}</li>`; }).join('')}</ol>
  <button class="b sec" data-a="antes:${esc(id)}">Escolher como fazer cada acorde</button>${botaoErro()}<div class="cresce"></div>${x.prox < n ? `<a class="b pri" href="#fase-${esc(id)}-${x.prox}">${x.prox ? 'Continuar' : 'Começar'}</a>` : `<button class="b pri" data-a="modo:1:${esc(id)}">Tocar no karaokê</button>`}</div>`;
};
T.fase = (id, n) => {
  if (!pronta(id)) return T.inicio(); const x = andamento(id), i = +n, f = S.f = x.fs[i]; if (!f || i > x.prox && !x.l[i]?.ok && !S.acabou && !S.q && !S.bt) { delete S.f; return T.aprender(id); }
  S.x = x; const cab = luz(x.m.titulo) + topo('aprender-' + id, 'Fase ' + (i + 1) + ' de ' + x.fs.length);
  if (f.tipo === 'trecho') return `<div class="palco">${cab.replace(/<\/div>$/, '<button class="op" id="pausar" data-a="pausa" hidden>Pausar</button></div>')}<div id="din"></div></div>`;
  if (S.acabou) return cab + '<div class="corpo">' + fimFase(f.tipo === 'batida' ? conviteBatida() + fimBatida() : '') + '</div>'; if (f.tipo === 'batida') return cab + telaBatida(f);
  pegaLetra(id);
  if (S.jeito) { const a = { raiz: LIVRO.r, q: LIVRO.q }; return cab + `<div class="corpo"><h1>Como você quer fazer ${M.nome(a)}?</h1><p>A música pede ${M.nome(a)}, e todos estes servem. A aula e a pista passam a usar o que você escolher.</p>${gradeFormas(a)}<div class="cresce"></div><button class="b pri" data-a="jeito">Pronto</button></div>`; }
  if (!S.q) { const ps = f.tipo === 'acordes' ? f.pos.map((p, k) => [p, f.prim[k]]) : [...new Map(f.seq.map((y) => [y.pos.id, [y.pos, null]])).values()];
    return cab + `<div class="corpo"><h1>${esc(nomeFase(f))}</h1><p>${f.tipo === 'acordes' ? 'Na ordem em que aparecem na música. Escolha o jeito que prefere fazer cada um.' : 'Um acorde depois do outro, como na música e no seu tempo. A primeira volta tem desenho; ' + (Trilha.perguntas(f).some((y) => y.mem) ? 'a segunda é de memória.' : 'vá sem pressa.')}</p>${f.tipo === 'sequencia' ? partitura(f, -1) : ''}<div class="minis">${ps.map(([p, k]) => { const n = M.posicoes(p.ac).length; return `<div class="mini"><b>${p.nome}</b>${carta(p)}${k == null ? '' : naLetra(k)}${n > 1 ? `<button class="op" data-a="jeito:${p.id}" aria-label="${p.nome}: ver outros jeitos">Outro jeito</button>` : ''}</div>`; }).join('')}</div><p class="sub">Com ${Trilha.PASSA}% a próxima fase abre. Com 95% você leva três estrelas.</p><div class="cresce"></div><button class="b pri" data-a="comecafase">Começar</button><button class="b sec" data-a="comecafase:1">Treinar sem microfone</button></div>`; }
  const it = S.q[S.n], p = it.pos, ver = !it.mem || it.dica || S.espera, tr = f.tipo === 'sequencia';
  return cab + `<div class="corpo jogo"><div class="passos" role="img" aria-label="${S.n} de ${S.q.length}">${S.q.map((y, k) => `<i class="${k < S.n || k === S.n && S.espera ? y.v == null ? 'neutro' : y.v >= 0.8 ? 'bom' : y.v ? 'meio' : 'zero' : k === S.n ? 'aqui' : ''}"></i>`).join('')}</div>
  <div class="fila"><div class="cresce"><small class="sub">${it.modo === 'novo' ? 'Monte com calma' : it.modo === 'arma' ? 'Comece em' : it.mem ? 'De memória' : tr ? 'Agora vá para' : 'Toque'}</small><div class="nome">${p.nome}</div></div>${S.seq > 1 ? `<b class="combo">${S.seq} seguidas</b>` : ''}</div>
  ${tr ? partitura(f, it.i) : ''}${naLetra(it.i)}
  ${ver ? braco(p, { j: janela(p, it.prox), prox: tr && !S.espera ? it.prox : null }) + `<div class="movs">${dedos(p).map((d) => `<div>${bola(d)}<span>casa ${ondeEsta(p, d)[0].casa}<br>corda ${ondeEsta(p, d).map((o) => o.corda).join(' e ')}</span></div>`).join('') || semDedo(p)}</div>` : '<button class="escondido" data-a="dica"><b>Lembra dele?</b><small>Toque aqui para ver o desenho. Vale metade.</small></button>'}
  ${S.espera ? `<div class="ouvido ok"><span>${S.fala}</span></div>` : S.semMic ? '' : Som.ligado() ? ouvido('Toque as quatro cordas de uma vez.') : '<button class="b pre" data-a="mic">Ligar o microfone</button>'}<div class="cresce"></div><div class="fila">${S.semMic ? '' : '<button class="b sec" data-a="pulafase">Pular</button>'}<button class="b sec" data-a="ouvefase">Ouvir</button>${it.mem || S.espera ? '' : `<button class="b sec" data-a="jeito:${p.id}">Outro jeito</button>`}${S.semMic ? '<button class="b pri" data-a="pulafase">Toquei</button>' : ''}</div></div>`;
};
Q.fase = () => {
  if (S.bt) return giraBatida();
  if (S.F) return Q.tocar(); if (!S.q || S.jeito || S.acabou || S.espera || S.semMic || !Som.ligado()) return;
  if (escutou(S.q[S.n].pos)) { const it = S.q[S.n], f = S.passou.f, tr = it.modo === 'troca', seg = tr ? (performance.now() - S.ti) / 1000 : 0; if (it.modo !== 'novo' && it.modo !== 'arma') { it.v = Trilha.vale({ erros: f, dica: it.dica, seg }); S.seq = it.v === 1 ? S.seq + 1 : 0; if (tr) { guardaTroca([it.ant, it.pos], seg); } }
    S.fala = it.v == null ? 'Isso! É assim que ele soa.' : it.v === 1 ? 'Certinho!' : it.dica ? 'Certo, com ajuda do desenho.' : f ? 'Agora foi!' : 'Certo. Dá para ir mais rápido.'; andaFase(tr ? 350 : 800); }
};
function andaFase(ms) { S.espera = true; const s = S; pinta(); pisca(); setTimeout(() => { if (s !== S) return; S.espera = false; S.falhas = 0; S.atq = 0; S.n++; S.ti = performance.now(); if (S.n >= S.q.length) fechaFase(); else pinta(); }, ms); }
function fechaFase() {
  const id = rota[1], f = S.f, g = {}, vale = S.q.filter((x) => x.v != null), tr = f.tipo === 'sequencia'; S.acabou = true; Som.desliga();
  vale.forEach((x) => (g[x.chave] ??= []).push(x.v)); S.itens = Object.entries(g).map(([k, v]) => ({ k, p: Trilha.media(v), nome: tr ? k.split('>').map((y) => daId(y).nome).join(' ⇄ ') : daId(k).nome })).sort((a, b) => a.p - b.p);
  for (const x of S.itens) { const d = tr ? D.domT : D.dom; d[x.k] = Math.max(d[x.k] || 0, x.p); if (!tr && x.p >= Trilha.PASSA) D.sabe[x.k] = Math.max(D.sabe[x.k] || 0, 4); }
  guardaFase(id, f, S.semMic ? null : Trilha.media(vale.map((x) => x.v)) ?? 0); feito(tr ? 'trocar' : 'montar'); pinta(); scrollTo(0, 0);
}
function fimFase(corpo) {
  const id = rota[1], i = +rota[2], p = S.p, ult = i === S.x.fs.length - 1, passou = p == null || p >= Trilha.PASSA, pr = ult ? `<button class="b pri" data-a="modo:1:${esc(id)}">Tocar no karaokê</button>` : `<a class="b pri" href="#fase-${esc(id)}-${i + 1}">Próxima fase</a>`;
  return (p == null ? '<h1>Fase feita</h1><p>Sem microfone eu não ouço, então ela fica sem percentual. Quando quiser, faça de novo valendo.</p>' : `<div class="nota pct">${estr(p)}${anel(p)}<div><h2>${p >= 95 ? 'Perfeito' : p >= 85 ? 'Muito bem' : passou ? 'Passou' : 'Falta pouco'}</h2><p>${passou ? S.antes != null && p > S.antes ? 'Novo recorde nesta fase.' : ult ? 'A trilha acabou. Agora é com a banda.' : 'A próxima fase está aberta.' : 'Com ' + Trilha.PASSA + '% a próxima fase abre.'}</p></div></div>`)
    + premio() + (corpo || (S.itens?.length ? `<h2>Acertos</h2><div class="acertos">${S.itens.map((x) => `<div><b>${esc(x.nome)}</b><span><i style="width:${x.p}%"></i></span><em>${x.p}%</em></div>`).join('')}</div>` : '')) + `<div class="cresce"></div>${passou ? pr : '<button class="b pri" data-a="refaz">Tentar de novo</button>'}${passou ? `<button class="b sec" data-a="refaz">${p === 100 ? 'Repetir' : p == null ? 'Fazer valendo' : 'Melhorar a nota'}</button>` : '<button class="b sec" data-a="seguefase">Seguir mesmo assim</button>'}${noTreino() ? '<a class="b sec" href="#hoje">Voltar ao treino de hoje</a>' : `<a class="b sec" href="#aprender-${esc(id)}">Ver a trilha</a>`}`;
}
function abreTrecho() { // um pedaço do karaokê, mais devagar e só com a percussão quando vale nota
  const x = S.x, f = S.f, t0 = x.L[f.de].ini, t1 = x.L[f.ate - 1].fim; Object.assign(S, { F: Som.banda, m: x.m, y: x.y, pulso: x.pulso, vel: f.vel, ac: {}, kv: -2 });
  S.linha = x.L.slice(f.de, f.ate).map((e) => ({ ...e, ini: e.ini - t0, fim: e.fim - t0 })); S.marcas = x.marcas.filter((m) => m.t >= t0 && m.t < t1).map((m) => ({ ...m, t: m.t - t0 }));
  buscaLetra();
  Som.banda.so = false; Som.banda.metro = !!D.metroMus; Som.banda.velocidade(f.vel); Som.banda.monta(S.pulso, -S.pulso * 16, (t) => S.linha?.[Pista.quando(S.linha, t)]?.pos); pintaPalco();
}
const tampaTrecho = () => S.comecou ? '<button class="b pri" data-a="toca">Continuar</button><button class="b sec" data-a="refaz">Do começo</button>' : `<h1>${nomeFase(S.f)}</h1><p>${S.f.num ? S.f.ate - S.f.de + ' trocas da música, a 60% da velocidade.' : 'As primeiras trocas da música, a 80% da velocidade.'} A percussão marca o tempo e eu escuto você.</p><button class="b pri" data-a="valendo">Tocar valendo</button><button class="b sec" data-a="toca">Só treinar, sem nota</button>`;
const fimTrecho = () => S.cabou ? fimFase(S.res ? boletim(S.res, false).replace(/^[\s\S]*?(?=<div class="fita">)/, '') : '') : '<h1>Vá até o fim do trecho</h1><p>O percentual sai quando você toca o trecho inteiro.</p><button class="b pri" data-a="refaz">Tentar de novo</button>';
Object.assign(A, {
  jeito(r, q) { S.jeito = q ? r + ':' + q : null; if (q) { LIVRO.r = +r; LIVRO.q = q; } S.ti = performance.now(); pinta(); scrollTo(0, 0); },
  async comecafase(sem) { const s = S; if (!sem && !Som.ligado() && !await ligaMic() || s !== S) return; Object.assign(S, { q: Trilha.perguntas(S.f), n: 0, seq: 0, falhas: 0, semMic: !!sem, ti: performance.now() }); pinta(); scrollTo(0, 0); },
  pulafase() { if (S.espera) return; const it = S.q[S.n]; if (!S.semMic && it.modo !== 'novo' && it.modo !== 'arma') { it.v = 0; S.seq = 0; } S.falhas = 0; S.atq = 0; S.n++; S.ti = performance.now(); if (S.n >= S.q.length) fechaFase(); else pinta(); },
  dica() { S.q[S.n].dica = true; pinta(); },
  ouvefase() { const it = S.q[S.n]; Som.acorde(it.pos); if (it.mem && !S.semMic) it.dica = true; },
  refaz() { S.F?.pausa(); if (S.bt) Som.banda.fecha(); Som.desliga(); S = {}; app.innerHTML = ''; pinta(); abrePalco(); scrollTo(0, 0); },
  seguefase() { const o = D.trilha[rota[1]]; o[S.f.k].ok = 1; salva(); vai(+rota[2] === S.x.fs.length - 1 ? 'video-' + rota[1] : 'fase-' + rota[1] + '-' + (+rota[2] + 1)); }
});
// ---------- a batida: mão direita ----------
const SETA = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d ? 'M12 4v16M5.5 13.5L12 20l6.5-6.5' : 'M12 20V4M5.5 10.5L12 4l6.5 6.5'}"/></svg>`;
const batidaDe = () => Batida.TODAS[D.batida] || Batida.TODAS.teleco;
const frase = (n, b = S.bt?.p.bat || batidaDe()) => `<div class="frase" role="img" aria-label="A batida: ${b.sil.slice(0, n).map((x, k) => b.soa[k] ? x + (b.desce(k) ? ' para baixo' : ' para cima') : b.roca ? 'roça de leve' : 'mão no ar').join(', ')}">${b.sil.slice(0, n).map((x, k) => `<span id="fr${k}" class="${b.soa[k] ? 'soa' : ''}">${x === '.' ? '' : SETA(b.desce(k)) + `<b>${x}</b>`}</span>`).join('')}</div>`;
const TXB = {
  teleco: [null, ['Fale antes de tocar: <b>teco teco teleco te</b>.', 'A mão não para: desce, sobe, desce, sobe. Nas sílabas acesas ela acerta as cordas com vontade. No “co” ela passa no ar, ou só roça de leve.'], ['Agora a frase inteira: <b>teco teco teleco teco teco teco teleco</b>.', 'É a frase do tamborim no samba. Eu toco uma vez, você responde.']],
  partido: [null, ['Fale antes de tocar: <b>ta, tu, tu</b>.', 'Aqui todo toque é para baixo, e a mão volta pelo ar. O “ta” pega todas as cordas e cai logo depois do tempo. O “tu” é curto, só nas duas graves.'], ['Agora a frase inteira: <b>ta, tu, tu, tu, ta, tu, tu</b>.', 'O último “tu” já chama a volta seguinte. Eu toco uma vez, você responde.']],
  enredo: [null, ['Fale antes de tocar: <b>ta ko ta ki, ta ki ta ko</b>.', 'A mão não para: desce, sobe, desce, sobe. Nas sílabas acesas ela vai com vontade, e o “ki” é forte para cima. Nas apagadas ela só roça de leve, com os dedos do acorde afrouxados.'], ['Agora a frase inteira. Capriche no <b>ki</b>, que é para cima.', 'O último “ki” já chama a volta seguinte. Eu toco uma vez, você responde.']],
};
const TROCAB = ['A mesma frase, agora trocando os acordes como na música.', 'Se embolar, deixe a mão direita andando e troque o acorde quando der.'];
const SOBREB = { teleco: 'O balanço do tamborim. Boa para começar.', partido: 'Menos toques, com espaço entre eles.', enredo: 'A mais cheia: a mão não para.' };
const escolheB = () => { const q = Object.keys(Batida.TODAS).find((x) => Batida.TODAS[x] === batidaDe()); return `<div class="chips" role="group" aria-label="Escolha a batida">${Object.entries(Batida.TODAS).map(([x, b]) => `<button data-a="qualbatida:${x}" aria-pressed="${x === q}">${b.nome}</button>`).join('')}</div><p class="sub">${SOBREB[q]}</p>`; };
function telaBatida(f) {
  const n = f.parte === 1 ? 8 : 16, L = S.x.L, tx = f.parte === 3 ? TROCAB : TXB[D.batida in TXB ? D.batida : 'teleco'][f.parte], p = S.bt ? S.bt.p.pos(Math.max(0, S.bt.k)) : L[f.de].pos;
  if (!S.bt) return `<div class="corpo"><h1>${nomeFase(f)}</h1>${escolheB()}<p class="grande">${tx[0]}</p>${frase(n)}<p>${tx[1]}</p>${f.parte < 3 ? `<div class="mini umso"><b>${p.nome}</b>${carta(p)}</div>` : `<div class="partitura">${L.slice(f.de, f.ate).map((e) => `<span>${esc(e.pos.nome.length > 7 ? e.pos.cifra : e.pos.nome)}</span>`).join('')}</div>`}<p class="sub">Eu escuto se cada toque caiu na hora. Para que lado a mão foi, eu não ouço: siga as setas.</p><div class="cresce"></div><button class="b pri" data-a="batida">Tocar valendo</button><button class="b sec" data-a="batida:1">Só treinar, sem nota</button></div>`;
  return `<div class="corpo jogo batendo"><div class="vez" id="vez">Prepare</div>${frase(n)}<div class="duas"><div class="mini"><b id="ba"></b><div id="bc"></div></div>${f.parte === 3 ? '<div class="mini prox"><b id="pa"></b><div id="pc"></div></div>' : ''}</div><div class="andam"><i id="bp"></i></div><div class="cresce"></div><button class="b sec" data-a="refaz">Parar</button></div>`;
}
function giraBatida() {
  const b = S.bt; if (S.acabou) return; if (!Som.banda.rodando()) { if (performance.now() - b.em > 1500) A.refaz(); return; }
  Som.banda.gira(); const t = Som.banda.tempo(), k = Math.floor(t / b.u + 1e-6), eu = k >= 0 && b.p.eu(k);
  if (!b.sem) { const { novo, forca } = Som.toque(), uq = b.toq.at(-1); if (!novo && uq && t - uq.t < 0.06) uq.n = Math.max(uq.n, forca); if (novo && t > -0.1 && !b.p.eu(Math.max(0, Math.floor((t + 0.1) / b.u)))) { b.toq.push({ t, n: forca }); const j = b.esp.reduce((m, e) => Math.abs(t - 0.06 - e.t) < Math.abs(t - 0.06 - m.t) ? e : m, b.esp[0]); if (Math.abs(t - 0.06 - j.t) < Math.min(0.15, b.u * 0.45)) $('#fr' + j.k % b.p.tam)?.classList.add('bom'); } }
  if (k !== b.k) {
    b.k = k; const c = ((k % b.p.tam) + b.p.tam) % b.p.tam; if (k >= 0 && !c) document.querySelectorAll('.frase .bom').forEach((x) => x.classList.remove('bom'));
    document.querySelector('.frase .aqui')?.classList.remove('aqui'); if (k >= 0) $('#fr' + c)?.classList.add('aqui');
    const v = k < 0 ? 'Entra em ' + Math.ceil(-k / 4) : b.sem && !eu ? 'Toque junto' : eu ? 'Ouça' : 'Sua vez'; if (v !== b.v) { b.v = v; poe('#vez', v); $('#vez').classList.toggle('sua', k >= 0 && !eu); }
    const a = b.p.pos(k), x = b.p.prox(k); if (a.id !== b.a) { b.a = a.id; poe('#ba', a.nome.length > 13 ? a.cifra : a.nome); $('#bc').innerHTML = carta(a); } if ($('#pa') && (x?.id || '') !== b.x) { b.x = x?.id || ''; poe('#pa', x ? 'Depois ' + (x.nome.length > 7 ? x.cifra : x.nome) : 'Última'); $('#pc').innerHTML = x ? carta(x) : ''; }
    $('#bp').style.transform = `scaleX(${Math.min(1, Math.max(0, k / b.p.total))})`;
  }
  if (t > b.p.total * b.u + 0.25) { Som.banda.pausa(); Som.desliga(); S.acabou = true; b.r = b.sem ? null : Batida.julga(b.esp, b.toq, b.u); const p = b.r ? b.r.p : null; if (S.f.parte < 3 && p != null) (D.bat ??= {})[S.f.k] = Math.max(D.bat[S.f.k] || 0, p); guardaFase(rota[1], S.f, p); pinta(); scrollTo(0, 0); }
}
function fimBatida() { // onde a frase falhou, por pedaço, e o que fazer
  const r = S.bt?.r; if (!r) return '<p class="sub">A batida entra no corpo pela repetição. Fale a frase enquanto toca.</p>'; const bat = S.bt.p.bat, G = bat.pedacos, tam = S.bt.p.tam, g = G.slice(0, tam / 4).map((nome, i) => { const l = r.l.filter((x) => Math.floor(x.k % tam / 4) === i); return { nome, p: Trilha.media(l.map((x) => x.v)) ?? 0 }; }), pior = [...g].sort((a, b) => a.p - b.p)[0];
  const dica = !r.n ? 'Não ouvi nenhum toque. Chegue o aparelho mais perto do banjo.' : r.extras > r.l.length * 0.25 ? bat.roca ? 'As sílabas apagadas estão soando tão forte quanto as acesas. Nelas a mão só roça de leve.' : bat === Batida.TODAS.partido ? 'Saiu toque a mais. Depois de cada golpe para baixo, a mão volta sem encostar nas cordas.' : 'O “co” está soando tão forte quanto o “te”. Nele a mão passa no ar, ou só roça de leve.' : r.corre < -0.04 ? 'Você foi acelerando. Fale a frase em voz alta enquanto toca.' : r.corre > 0.04 ? 'Você foi ficando para trás. Solte o pulso e toque mais leve.' : pior.p < 85 ? `O pedaço que mais escapou foi “${pior.nome}”. Repita só ele algumas vezes, falando.` : 'Mão firme. É isso que segura uma roda.';
  return `<p class="grande">${dica}</p><h2>A frase, por pedaço</h2><div class="acertos">${g.map((x) => `<div><b>${x.nome}</b><span><i style="width:${x.p}%"></i></span><em>${x.p}%</em></div>`).join('')}</div>`;
}
// a câmera mora em outra página, que não consegue mandar nada para fora do aparelho; leva daqui só o que precisa da música
T.videos = () => {
  if (!S.l && !S.falhou) { const s = S; Fitas.lista().then((l) => { s.l = l; }, () => { s.falhou = true; }).then(() => { if (s === S) pinta(); }); return topo('', 'Meus vídeos') + '<div class="corpo"><p>Abrindo…</p></div>'; }
  const l = S.l || []; return topo('', 'Meus vídeos') + `<div class="corpo">${S.falhou ? '<h1>Este navegador não deixa guardar vídeos</h1><p>Dá para gravar e compartilhar na hora. Em aba anônima, nada fica guardado.</p>' : l.length ? `<h1>${l.length > 1 ? l.length + ' gravações suas' : 'Sua primeira gravação'}</h1>` : '<h1>Grave o seu samba</h1><p>Escolha a música e toque uns 20 segundos. O vídeo sai com os acordes e a batida na tela, pronto para postar.</p>'}<a class="b pri" href="#videonovo">${Icones.icone('video')}Gravar um vídeo</a>${l.length ? `<div class="fitas">${l.map((f) => `<a href="#fita-${f.id}"><span class="foto">${f.capa ? `<img src="${esc(f.capa)}" alt="">` : Icones.icone('video', 36)}<span class="selo peq a-videos">${Icones.icone('ver')}</span></span><span><b>${esc(f.t)}</b><small>${esc(Fitas.linha(f))}</small></span></a>`).join('')}</div><p class="sub">Os vídeos ficam só neste aparelho e ocupam ${Fitas.peso(l)}. Se você apagar os dados do navegador, eles somem. Salve no celular os que quiser guardar.</p>` : ''}</div>`;
};
let fitaUrl = '';
T.fita = (id) => {
  if (S.v === undefined) { const s = S; Fitas.pega(id).catch(() => null).then((v) => { s.v = v; if (s !== S) return; URL.revokeObjectURL(fitaUrl); fitaUrl = v ? URL.createObjectURL(v.blob) : ''; pinta(); }); return topo('videos', 'Meus vídeos') + '<div class="corpo"><p>Abrindo…</p></div>'; }
  const v = S.v; if (!v) return topo('videos', 'Meus vídeos') + '<div class="corpo"><h1>Este vídeo não está mais aqui</h1><p>Os vídeos ficam só no aparelho em que foram gravados.</p><a class="b pri" href="#videos">Ver meus vídeos</a></div>';
  return topo('videos', v.t) + `<div class="corpo"><video class="fita-v" src="${fitaUrl}" ${v.capa ? `poster="${esc(v.capa)}"` : ''} playsinline controls preload="metadata" aria-label="Você tocando ${esc(v.t)}"></video><p>${esc(Fitas.linha(v))}</p><button class="b pri" data-a="fitamanda">Compartilhar ou salvar</button>${pronta(v.m) ? `<button class="b sec" data-a="gravar:${esc(v.m)}">Gravar de novo</button>` : ''}${Icones.menu([['roda', 'Mostrar na Roda', 'Poste o vídeo e cole o link lá', 'rodanova']])}<button class="b qui per" data-a="fitaapaga">${Icones.icone('apagar', 20)}${S.certeza ? 'Toque de novo para apagar de vez' : 'Apagar vídeo'}</button></div>`;
};
T.videonovo = () => {
  if (!Acervo.lista.length && !S.semRede) { const s = S; Acervo.abre().catch(() => { s.semRede = true; }).then(() => { if (s === S) pinta(); }); return topo('videos', 'Gravar um vídeo') + '<div class="corpo"><p>Abrindo as músicas…</p></div>'; }
  const v = new Set(), l = [...D.musicas.map((m) => ({ id: m.id, t: m.titulo, a: m.artista })), ...Acervo.prontas].filter((x) => pronta(x.id) && !v.has(Acervo.chave(x.t)) && v.add(Acervo.chave(x.t)));
  return topo('videos', 'Gravar um vídeo') + `<div class="corpo"><h1>Qual você vai mostrar?</h1><p>Uns 20 segundos do começo da música. Você pode gravar quantas vezes quiser.</p><nav class="trilha">${l.map((x) => `<button data-a="gravar:${esc(x.id)}">${Capas.img(x.t)}<span class="cresce"><b>${esc(x.t)}</b><small>${esc(x.a || '')}</small></span></button>`).join('')}</nav></div>`;
};
A.fitamanda = () => Fitas.manda(S.v.blob, S.v.t);
A.fitaapaga = async () => { if (!S.certeza) { S.certeza = true; return pinta(); } try { await Fitas.apaga(rota[1]); } catch { return avisa('Não consegui apagar. Tente de novo.'); } avisa('Vídeo apagado.'); history.replaceState(null, '', '#videos'); abre(); };
A.gravar = (id) => {
  if (!dona(id)) return avisa('Não achei essa música. Tente de novo.');
  const x = fasesDe(id), b = batidaDe(), pos = {}; for (const e of x.L) pos[e.pos.id] ??= { id: e.pos.id, nome: e.pos.nome.length > 13 ? e.pos.cifra : e.pos.nome, midi: e.pos.midi, html: carta(e.pos) };
  try { sessionStorage.setItem('cifracoach-gravar', JSON.stringify({ de: { videonovo: 'videonovo', fita: rota.join('-') }[rota[0]] || '', id, t: x.m.titulo, a: x.m.artista || '', pulso: x.pulso, L: x.L.slice(0, 80).map((e) => ({ ini: e.ini, fim: e.fim, id: e.pos.id })), pos, batida: Object.keys(Batida.TODAS).find((k) => Batida.TODAS[k] === b), canhoto: !!D.canhoto, grande: !!D.grande })); } catch { return avisa('Não consegui abrir a câmera neste aparelho.'); }
  location.href = 'camera.html#' + encodeURIComponent(id);
};
A.qualbatida = (x) => { D.batida = x; salva(); pinta(); };
A.batida = async (sem) => {
  const s = S, f = S.f, x = S.x; if (!sem && !await ligaMic() || s !== S) return; if (sem) Som.desliga(); Som.abre();
  const p = Batida.plano(f.parte, x.L.slice(f.de, f.ate), x.pulso, batidaDe()), bat = p.bat, u = Math.max(x.pulso, Math.min(x.pulso / f.vel, f.parte < 3 ? 0.32 : 0.28)), B = Som.banda; // devagar, sem virar câmera lenta nas músicas que já são lentas
  S.bt = { p, u, sem: !!sem, k: -99, toq: [], esp: Batida.esperadas(p).map((k) => ({ k, t: k * u })), em: performance.now() };
  B.velocidade(1); B.monta(u, -u * 8, () => null); B.so = false; B.metro = false;
  B.faz = (em, k) => { if (k >= p.total) return; const eu = p.eu(k), c = k % p.tam; if (eu || sem) Som.percussao(em, k, bat.soa); else Som.marca(em, k); if (!(eu || sem && f.parte === 3)) return; const a = p.pos(k); if (bat.soa[c]) Som.palheta(em, bat.curto(c) ? { midi: a.midi.slice(0, 2) } : a, bat.desce(c), c === 0 || c === 8 ? 0.2 : 0.15, u * (bat.curto(c) ? 0.35 : 0.7)); else if (bat.roca) Som.palheta(em, a, bat.desce(c), 0.03, 0.02); };
  pinta(); scrollTo(0, 0); B.toca();
};
let voltaDe = null, proxS = null, trava, destino = null;
// botões principais presos embaixo: dá para pausar e avançar sem rolar
function prende() { if ($('.abas') || $('.nota')) return; const c = $('.corpo>.cresce:last-of-type') || [...app.querySelectorAll('.corpo>.cresce')].pop(); if (!c?.nextSibling) return; const d = document.createElement('div'); d.className = 'pe'; while (c.nextSibling) d.append(c.nextSibling); if (d.children.length) c.after(d); }
function pinta() { if (PALCO[rota[0]] && $('#din')) return pintaPalco(); const y = scrollY; app.innerHTML = (T[rota[0]] || T.inicio)(...rota.slice(1)); prende(); for (const c of app.querySelectorAll('.chips')) { const s = $('[aria-pressed=true]', c); if (s) c.scrollLeft = s.offsetLeft - 40; } app.classList.toggle('comabas', !!$('.abas')); scrollTo(0, y); }
const veste = () => document.documentElement.classList.toggle('grande', !!D.grande);
async function abre() {
  const h = decodeURIComponent(location.hash.slice(1)), p = h.split('-'); rota = h ? [p[0], p[1], p.slice(2).join('-').replace('~', '>')].filter(Boolean) : ['inicio'];
  if (h === '') { if (D.hoje) D.hoje.on = false; }
  if (rota[0] !== 'libera' && /^ac/.test(rota[1] || '') && !Acervo.pega(rota[1])) { if (Acervo.lista.length) { history.replaceState(null, '', '#musicas'); rota = ['musicas']; } else { destino = h; rota = ['libera', rota[1]]; } } // chegou por um link antes de as músicas carregarem: espera e segue para onde ia
  if (rota[0] === 'acervo' && rota[1]) { history.replaceState(null, '', '#musicas'); rota = ['musicas']; Acervo.abre().then(() => { if (rota[0] === 'musicas') pinta(); avisa(Acervo.prontas.length + ' músicas prontas para tocar.'); }, () => avisa('Sem conexão. Tente de novo com internet.')); }
  if (precisaConta()) rota = ['entrar'];
  if (rota[0] !== 'afinador') voltaDe = null;
  largou(); if (rota[0] !== 'entrar' && D.visto) usoTela();
  Video.fecha(); Som.banda.fecha(); Som.metro.para(); S = proxS || {}; proxS = null; picoAntes = 0; quadro = Q[rota[0]] || null; Som.desliga();
  app.innerHTML = ''; pinta(); scrollTo(0, 0); if (PALCO[rota[0]]) abrePalco(); if (rota[0] === 'libera') A.acervo(rota[1]);
  try { if (quadro && navigator.wakeLock) trava ??= await navigator.wakeLock.request('screen'); else if (!quadro) { trava?.release(); trava = null; } } catch {}
}
let erroDe = null;
Object.assign(A, {
  erroabre() { const e = S.fase === 'toca' && S.comecou && !S.f && S.linha?.[S.kv], id = rota[1]; let s = null; if (e) s = Math.max(0, Math.round(naGravacao()));
    erroDe = { m: id, tela: rota[0] === 'video' ? treino() === 2 ? 'original' : 'karaoke' : rota[0], ...(e ? { s, a: e.pos.nome, f: e.pos.forma, vel: Math.round(S.vel * 100) } : {}), ...(S.y?.v ? { v: S.y.v } : {}) }; let d = $('#folha'); if (!d) { d = document.createElement('dialog'); d.id = 'folha'; d.setAttribute('aria-labelledby', 'errot'); document.body.append(d); }
    d.innerHTML = `<form class="form" data-f="errovai"><h2 id="errot">O que está errado?</h2><p class="sub">${esc(achada(id)?.titulo || 'Esta música')}${e ? `, em ${fala(s)}, no ${esc(e.pos.nome)}` : ''}</p><div class="escolhas" role="group" aria-labelledby="errot">${ERRADO.map(([k, t]) => `<button type="button" class="op" data-a="erroq:${k}" aria-pressed="false">${t}</button>`).join('')}</div><label for="errox">Quer contar mais? (opcional)<textarea class="normal" id="errox" maxlength="300"></textarea></label><p class="sub erro-f" id="erroa" role="alert"></p><button class="b pri" type="submit">Enviar</button><button class="b sec" type="button" data-a="errofecha">Cancelar</button></form>`; d.showModal(); },
  erroq(k) { erroDe.q = k; $('#erroa').textContent = ''; for (const b of document.querySelectorAll('#folha .op')) b.setAttribute('aria-pressed', b.dataset.a === 'erroq:' + k); },
  errofecha() { $('#folha').close(); },
  async errovai() { if (!erroDe.q) { $('#erroa').textContent = 'Escolha o que está errado.'; return $('#folha .op').focus(); } const o = { ...erroDe, x: $('#errox').value.trim(), ver: VERSAO, sis: retrato().sistema, facil: !!D.facil }; $('#folha').close(); avisa(await Uso.relata(o) ? 'Obrigado. Vamos conferir.' : Conta.eu ? 'Guardado. Envio quando a internet voltar.' : 'Guardado. Envio quando você entrar na sua conta.'); },
});
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) { if (e.target.closest('a[href^="#"]')) Som.abre(); return; } Som.abre(); const [n, ...a] = b.dataset.a.split(':'); A[n](...a); });
document.addEventListener('input', (e) => { if (e.target.id === 'busca') { FILTRO.q = e.target.value; FILTRO.n = 40; $('#lista').innerHTML = listaH(); return; } if (e.target.id === 'regua') return poeBpm(+e.target.value); if (e.target.id !== 'fx') return; const u = M.unicos(M.lerCifra(e.target.value)); poe('#achou', u.length ? 'Achei ' + u.length + ' acordes: ' + u.map(M.cifra).join(', ') : 'Ainda não achei acordes.'); });
addEventListener('hashchange', abre);
document.addEventListener('submit', (e) => { e.preventDefault(); const f = e.target.dataset.f; if (f) A[f](); });
document.addEventListener('visibilitychange', () => { if (document.hidden) S.F?.pausa(); }); document.addEventListener('visibilitychange', async () => { try { if (!document.hidden && quadro) trava = await navigator.wakeLock?.request('screen'); } catch {} });
addEventListener('som-parou', () => { Som.metro.para(); trava = null; S.F?.pausa(); pinta(); });
let antes = performance.now();
(function gira(n) { const dt = Math.min(0.1, Math.max(0, (n - antes) / 1000)); antes = n; try { contaTempo(dt); quadro?.(dt); } catch (e) { console.error(e); quadro = null; } requestAnimationFrame(gira); })(antes);
// ---------- loja: vitrine de lojas parceiras, nada é vendido aqui ----------
let precos = null;
const LOJAS_H = () => { const n = [...new Set(Loja.ITENS.map(Loja.nome))]; return n.length > 1 ? 'em lojas de música' : 'na loja ' + esc(n[0]); };
T.loja = () => { if (!S.foi) { S.foi = true; const s = S; fetch('loja.json', { cache: 'no-cache' }).then((r) => r.ok ? r.json() : null).then((j) => { if (j) precos = j; }).catch(() => {}).finally(() => { s.pronto = true; if (s === S) pinta(); }); } if (!S.pronto && !precos) return topo('', 'Loja') + '<div class="corpo"><p role="status">Um instante…</p></div>';
  const l = Loja.secoes(precos), q = Loja.quando(precos), cartao = (x) => { const p = Loja.preco(x, precos); return `<article class="prod"><img src="${x.i}.webp" width="96" height="96" alt="" loading="lazy"><div><h3>${esc(x.n)}</h3><p>${esc(x.d)}</p><p class="val">${p == null ? 'Veja o preço na loja' : `<b>${Loja.reais(p)}</b> no Pix`}</p></div><a class="b sec" href="${esc(Loja.link(x))}" target="_blank" rel="noopener noreferrer${x.af ? ' sponsored' : ''}" aria-label="Ver ${esc(x.n)} na loja ${esc(Loja.nome(x))}">Ver na loja${Icones.icone('fora', 20)}</a></article>`; };
  return topo('', 'Loja') + `<div class="corpo"><h1>Seu banjo pronto para a roda</h1><p>Uma seleção curta, para samba, ${LOJAS_H()}.</p>${l.map((s) => `<h2>${s.t}</h2>${s.l.map(cartao).join('')}`).join('') || '<p>Tudo esgotado por enquanto. Volte em breve.</p>'}<p class="sub">${q ? `Preços conferidos em ${q}, sem frete. Vale o que estiver na loja. ` : ''}Imagens ilustrativas. A compra, a entrega e a troca são com a loja. ${Loja.comissao() ? 'O Cifra Coach pode ganhar comissão por algumas compras, sem custo para você.' : 'O Cifra Coach não ganha comissão por estas indicações.'}</p></div>`; };
const pecas = { T, A, D, evento, sino, topo, esc, avisa, salva, achada, guardaConta, semanaXP, dia, pinta: () => pinta(), get S() { return S; }, musicas: () => { const v = new Map(); for (const m of [...visiveis(), ...Acervo.prontas.map((y) => achada(y.id))]) if (m && !v.has(m.id)) v.set(m.id, m); return [...v.values()].sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR')); } }, Mur = MuralTelas(pecas), Rod = RodaTelas(pecas, Mur); // classificados, professor e aluno (mural-telas.js); comunidade (roda.js)
veste(); abre(); pegaVideo(); contaMac().catch(() => {}); abreConta(); document.addEventListener('visibilitychange', () => { if (document.hidden) { contaMac().catch(() => {}); if (D.conta && Conta.eu) { sincroniza().catch(() => {}); Uso.manda(D, retrato()).catch(() => {}); } } }); addEventListener('pageshow', (e) => { if (e.persisted) { pegaVideo(); if (rota[0] === 'inicio') pinta(); } }); Acervo.renova().then(() => { if (rota[0] === 'musicas' && document.activeElement?.id !== 'busca' || rota[0] === 'inicio' && D.visto) pinta(); else if (rota[0] === 'musicas') $('#lista').innerHTML = listaH(); }); Acervo.indice().then((mudou) => { if (mudou && rota[0] === 'musicas' && document.activeElement?.id !== 'busca') pinta(); else if (mudou && rota[0] === 'musicas') $('#lista').innerHTML = listaH(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
// saiu versão nova: troca sozinho, menos no meio de uma música, da escuta ou de um texto sendo escrito
let viu = 0;
const escrevendo = () => S.ocupado || document.activeElement?.matches?.('input,textarea,select') || [...app.querySelectorAll('input:not([type=range]):not([type=search]),textarea,select')].some((e) => e.type === 'checkbox' ? e.checked !== e.defaultChecked : e.tagName === 'SELECT' ? e.value && ![...e.options].some((o) => o.defaultSelected && o.selected) && e.selectedIndex > 0 : e.value.trim()); // formulário começado nunca é perdido
async function atualiza(pediu) {
  if (!pediu && Date.now() - viu < 20000) return; viu = Date.now(); let v; try { v = (await (await fetch('versao.json?' + viu, { cache: 'no-store' })).json()).v; } catch { return pediu && avisa('Sem internet para procurar atualização.'); }
  if (v === VERSAO) return pediu && avisa('Você já está na versão mais nova.'); if (PALCO[rota[0]] || Som.metro.on || Som.ligado() || S.edita || escrevendo()) return;
  const ja = sessionStorage.getItem('nova'); if (ja === v && !pediu) return; sessionStorage.setItem('nova', v); try { await (await navigator.serviceWorker?.getRegistration())?.update(); } catch {} location.reload();
}
if (sessionStorage.getItem('nova') === VERSAO) { sessionStorage.removeItem('nova'); avisa('App atualizado.'); }
atualiza(); document.addEventListener('visibilitychange', () => { if (!document.hidden) atualiza(); }); addEventListener('hashchange', () => atualiza()); addEventListener('pageshow', (e) => { if (e.persisted) atualiza(); });
}
