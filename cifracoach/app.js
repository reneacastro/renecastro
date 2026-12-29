// Telas do Cifra Coach. Músicas e ajustes ficam só neste aparelho (localStorage).
{
const M = Musica, $ = (s, p = document) => p.querySelector(s), app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- dados ----------
const CHAVE = 'cifracoach';
const D = { flip: false, facil: true, modo: 'espera', vel: 0.75, cheia: false, feito: {}, musicas: [
  { id: 'jogo', titulo: 'Jogo de sedução', artista: 'Grupo Revelação', texto: '' },
  { id: 'coracao', titulo: 'Coração radiante', artista: 'Grupo Revelação', texto: '' },
  { id: 'conselho', titulo: 'Conselho', artista: 'Almir Guineto', texto: '' }] };
try { Object.assign(D, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch {}
const salva = () => { try { localStorage.setItem(CHAVE, JSON.stringify(D)); } catch { avisa('Não consegui guardar neste aparelho.'); } };
const CURSO = { samba2: ['Samba de duas posições', 'G G D7 D7 G G D7 D7 G'], samba3: ['Samba de três posições', 'G C D7 G G C D7 G'] };
function musica(id) {
  const c = CURSO[id], m = c ? { id, titulo: c[0], texto: c[1], curso: true } : D.musicas.find((x) => x.id === id);
  if (!m) return null;
  const bruto = M.lerCifra(m.texto || ''), facil = !c && D.facil;
  const tom = c ? 0 : m.tom ?? M.tomFacil(bruto, facil);
  const ev = bruto.map((e) => ({ ...e, pos: M.posicao(M.transpoe(facil ? M.simplifica(e.ac) : e.ac, tom)) })).filter((e) => e.pos);
  const pos = [...new Map(ev.map((e) => [e.pos.id, e.pos])).values()], pares = new Map();
  ev.forEach((e, i) => { const n = ev[i + 1]; if (n && n.pos.id !== e.pos.id) pares.set(e.pos.id + '>' + n.pos.id, [e.pos, n.pos]); });
  return { ...m, m, ev, pos, tom, original: tom === 0, pares: [...pares.values()] };
}
const P = (s) => M.posicao(M.lerAcorde(s));
const BASICAS = ['D7', 'C', 'E7', 'Am', 'G7', 'Em'].map(P);
const PARES = [['G', 'D7'], ['C', 'D7'], ['G', 'C'], ['E7', 'Am']].map((x) => x.map(P));

// ---------- avisos e microfone ----------
let tAviso;
function avisa(t) { const a = $('#aviso'); a.textContent = t; a.className = 'on'; clearTimeout(tAviso); tAviso = setTimeout(() => (a.className = ''), 5000); }
async function ligaMic() {
  try { await Som.liga(); return true; } catch (e) {
    avisa(e.name === 'NotFoundError' ? 'Não achei microfone neste aparelho.' : 'O microfone está bloqueado. Libere nos ajustes do navegador para este site. Dá para seguir tocando nos botões.');
    return false;
  }
}
let picoAntes = 0;
function ataque() { // detecta uma palhetada nova
  const n = Som.nivel(), novo = n > 0.012 && n > picoAntes * 1.5;
  picoAntes = Math.max(n, picoAntes * 0.93);
  return { n, novo };
}

// ---------- desenho do braço ----------
const janela = (...ps) => { const a = ps.filter(Boolean).flatMap((p) => p.f.filter(Boolean)), max = Math.max(0, ...a); const base = max <= 4 ? 0 : Math.min(...a) - 1; return { base, n: Math.max(4, max - base) }; };
const linha = (i) => (D.flip ? i : 3 - i); // i: 0 = corda 4
const ponto = (p, i, j) => ({ x: 11 + (89 / j.n) * (p.f[i] - j.base) - (89 / j.n) * 0.42, y: linha(i) });
const falaPos = (p) => p.d.some(Boolean) ? dedos(p).map((n) => 'dedo ' + n + ' na casa ' + ondeEsta(p, n)[0].casa + ', corda ' + ondeEsta(p, n).map((o) => o.corda).join(' e ')).join('; ') : 'cordas soltas';
const dedos = (p) => [...new Set(p.d.filter(Boolean))].sort();
const ondeEsta = (p, n) => p.d.map((d, i) => d === n ? { casa: p.f[i], corda: 4 - i, i } : null).filter(Boolean);
function braco(p, o = {}) {
  const j = o.j || janela(p, o.prox), mini = o.mini, H = mini ? 84 : 198, y = (r) => mini ? 12 + 20 * r : 30 + 46 * r;
  let h = `<div class="braco" role="img" aria-label="${esc(p.nome + ': ' + falaPos(p))}">` + (mini ? '' : '<i class="nut"></i>');
  for (let k = 0; k <= j.n; k++) h += `<i class="traste${k || j.base ? '' : ' pest'}" style="left:calc(${11 + 89 / j.n * k}% - ${k ? 4 : 0}px)"></i>`;
  for (let r = 0; r < 4; r++) h += `<i class="corda" style="top:${y(r) - 1}px"></i>` + (mini ? '' : `<span class="num" style="top:${y(r) - 13}px">${D.flip ? 4 - r : r + 1}</span>`);
  const por = (q, cls, filtro) => {
    let s = '';
    if (q.pestana && filtro(1)) { const l = ondeEsta(q, 1).map((a) => linha(a.i)), a = Math.min(...l), b = Math.max(...l), pt = ponto(q, ondeEsta(q, 1)[0].i, j), m = mini ? 10 : 22; if (!cls) s += `<div class="barra" style="left:${pt.x}%;top:${y(a) - m}px;height:${y(b) - y(a) + 2 * m}px"></div>`; }
    q.d.forEach((d, i) => { if (d && filtro(d, i)) { const a = ponto(q, i, j); s += `<div class="dedo d${d} ${cls}" style="left:${a.x}%;top:${y(a.y)}px">${d}</div>`; } });
    return s;
  };
  h += por(p, '', (d) => o.ate == null || d <= o.ate);
  if (o.prox) h += por(o.prox, 'vai', (d, i) => i === undefined || !(p.d[i] === d && p.f[i] === o.prox.f[i]));
  h += '</div>';
  if (!mini) h += `<div class="casas" style="grid-template-columns:repeat(${j.n},1fr)">` + Array.from({ length: j.n }, (_, k) => `<span>casa ${j.base + k + 1}</span>`).join('') + '</div>';
  return `<div${o.anda ? ' class="anda"' : ''}>${h}</div>`;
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
const bola = (n) => `<span class="bola d${n}">${n}</span>`;
const movs = (a, b) => mov(a, b).map((m) => `<div>${bola(m.n)}<span>${m.curto}</span></div>`).join('') || '<div>Nada muda</div>';
const mao = (w) => { const f = [[1, 54, 38, 100], [2, 87, 16, 122], [3, 120, 28, 110], [4, 153, 58, 80]], c = { 1: ['#FFC531', '#15120F'], 2: ['#E4481F', '#15120F'], 3: ['#2456CF', '#fff'], 4: ['#0C6B50', '#fff'] };
  return `<svg width="${w}" height="${w * 1.18}" viewBox="0 0 200 236" style="flex:none" role="img" aria-label="Mão esquerda: 1 indicador, 2 médio, 3 anelar, 4 mindinho"><path d="M78 206L24 138" stroke="#C98A5B" stroke-width="32" stroke-linecap="round"/>${f.map(([, x, y, h]) => `<rect x="${x}" y="${y}" width="29" height="${h}" rx="14.5" fill="#C98A5B"/>`).join('')}<path d="M54 118H182V176C182 212 160 234 122 234C80 234 54 206 54 170Z" fill="#C98A5B"/><path d="M72 176C96 160 130 158 160 164" stroke="#A3683F" stroke-width="3" fill="none"/>${f.map(([n, x, y]) => `<circle cx="${x + 14.5}" cy="${y + 16}" r="14.5" fill="${c[n][0]}"/><text x="${x + 14.5}" y="${y + 23}" text-anchor="middle" font-size="20" font-weight="900" fill="${c[n][1]}">${n}</text>`).join('')}</svg>`; };
const topo = (volta, t) => `<div class="topo"><a href="#${volta}" aria-label="Voltar"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M15 5l-7 7 7 7"/></svg></a><span>${esc(t)}</span></div>`;
const chip = (t, on, a) => `<button data-a="${a}" aria-pressed="${on}">${esc(t)}</button>`;
const ouvido = (t) => `<div class="ouvido" id="ouvido"><span class="nivel"><i id="nivel"></i></span><span id="ouvi">${t}</span></div>`;
const mostraNivel = (n) => { const e = $('#nivel'); if (e) e.style.transform = `scaleY(${Math.min(1, n * 8)})`; };
const poe = (id, t) => { const e = $(id); if (e && e.textContent !== t) e.textContent = t; };

// ---------- telas ----------
let S = {}, rota = [], quadro = null;
const T = {};
T.inicio = () => {
  const passos = [['mao', 'Conheça a mão e o braço', 'Números, casas e cordas'], ['montar', 'Sua primeira posição', 'Um dedo de cada vez'], ['trocar', 'Troque sem parar', 'O que fica, o que sai, o que entra'], ['tocar-samba2', 'Toque um samba', 'Só com duas posições'], ['tocar-samba3', 'Agora com três', 'Sol, Dó e Ré 7']];
  return `<div class="capa"><svg width="250" height="250" viewBox="0 0 250 250" aria-hidden="true"><g transform="rotate(38 125 125)"><rect x="112" y="-70" width="26" height="150" fill="#4A2A18"/><path d="M112 -40H138M112 -14H138M112 10H138M112 32H138M112 52H138" stroke="#B9AFA3" stroke-width="3"/><circle cx="125" cy="150" r="82" fill="#15120F"/><circle cx="125" cy="150" r="70" fill="#F4EFE8"/><rect x="104" y="184" width="42" height="8" rx="2" fill="#4A2A18"/><path d="M116 -70V188M122 -70V188M128 -70V188M134 -70V188" stroke="#15120F" stroke-width="1.6"/></g></svg>
  <h1 style="width:200px">Seu primeiro samba usa dois dedos</h1><p style="width:170px;font-size:16px">Banjo de quatro cordas, em ré, sol, si, ré.</p><a class="b" style="background:#fff;color:var(--tinta)" href="#afinador">Afinar o banjo</a></div>
  <div class="corpo"><nav class="trilha">${passos.map(([r, t, s], i) => `<a href="#${r}"><span class="n ${D.feito[r] ? 'feito' : ''}">${D.feito[r] ? '✓' : i + 1}</span><span><b>${t}</b><small>${s}</small></span></a>`).join('')}</nav>
  <h2 style="padding-top:10px">Minhas músicas</h2><nav class="trilha" style="margin-top:-14px">${D.musicas.map((m) => `<a href="#musica-${esc(m.id)}"><span style="flex:1"><b>${esc(m.titulo)}</b><small>${esc(m.artista)}</small></span><small>${m.texto ? musica(m.id).pos.length + ' posições' : 'Colar a cifra'}</small></a>`).join('')}</nav>
  <button class="b sec" data-a="nova">Adicionar outra música</button></div>`;
};
T.mao = () => topo('', 'Passo 1') + `<div class="corpo"><h1>Cada dedo tem um número e uma cor</h1><div class="fila" style="gap:16px">${mao(170)}<div><p><b>1</b> indicador</p><p><b>2</b> médio</p><p><b>3</b> anelar</p><p><b>4</b> mindinho</p></div></div>
  <p>Mão esquerda, palma virada para você. O número no braço diz <b>qual dedo</b> e <b>onde</b>.</p>${braco(P('D7'), { ate: 1 })}
  <p><b>Aqui:</b> dedo 1 na casa 1, corda 2. Aperte perto do ferrinho da direita, com a ponta do dedo. A corda 1 é a mais fina, perto do chão.</p>
  <button class="b sec" data-a="flip">${D.flip ? 'Pôr a corda 1 em cima' : 'Está ao contrário para mim? Virar as cordas'}</button><div class="cresce"></div><button class="b pri" data-a="feito:mao:montar">Entendi</button></div>`;

T.montar = (id) => {
  const m = id && musica(id), lista = m ? m.pos : BASICAS; if (!lista.length) return T.musica(id);
  S.i ??= 0; S.k ??= 0; S.lista = lista; S.volta = id;
  const p = S.p = lista[Math.min(S.k, lista.length - 1)], ns = dedos(p), fim = S.i >= ns.length, n = ns[S.i], o = !fim && ondeEsta(p, n);
  S.ok ??= [false, false, false, false]; S.fim = fim;
  return topo(m && !m.curso ? 'musica-' + id : '', m ? m.titulo : 'Passo 2') + `<div class="corpo"><div class="chips">${lista.map((x, i) => chip(x.nome, i === S.k, 'pos:' + i)).join('')}</div>
  <div class="fila" style="align-items:baseline"><span class="nome">${p.nome}</span><span class="sub">nas cifras: ${esc(p.cifra)}</span></div>${braco(p, { ate: fim ? 4 : n, j: janela(p) })}
  ${fim ? `<h2>${ns.length ? 'Toque uma corda de cada vez' : 'Nenhum dedo. Toque uma corda de cada vez'}</h2><div class="ticks">${[0, 1, 2, 3].map((i) => `<button data-a="corda:${i}" id="tk${i}" class="${S.ok[i] ? 'ok' : ''}">Corda ${4 - i}<small>${M.NOTAS[p.midi[i] % 12]}</small></button>`).join('')}</div>
   ${Som.ligado() ? ouvido('Estou ouvindo. Comece pela corda 4.') : '<button class="b pre" data-a="mic">Conferir com o microfone</button>'}<p class="sub">Alguma abafou? Aperte mais perto do ferrinho e levante a curva do dedo. Toque num quadro para ouvir a nota certa.</p>`
   : `<div class="fila" style="gap:16px">${mao(116)}<div>${bola(n)}<p style="font-size:23px;line-height:1.15;font-weight:800;padding:10px 0 6px">Dedo ${n} ${o.length > 1 ? 'deitado ' : ''}na casa ${o[0].casa}, corda${o.length > 1 ? 's' : ''} ${o.map((x) => x.corda).join(' e ')}</p><p class="sub">${S.i ? 'Não tire os dedos que já estão lá.' : o.length > 1 ? 'Um dedo só aperta todas essas cordas.' : 'Use a ponta do dedo, em pé.'}</p></div></div>`}
  <div class="cresce"></div><button class="b sec" data-a="ouvir">Ouvir a posição</button><div class="fila">${S.i ? '<button class="b sec" data-a="passo:-1">Voltar</button>' : ''}${fim ? `<button class="b pri" data-a="proxpos">${S.k < lista.length - 1 && m ? 'Próxima posição' : 'Treinar trocas'}</button>` : '<button class="b pri" data-a="passo:1">Pronto, próximo</button>'}</div></div>`;
};
T.trocar = (id, par) => {
  const m = id && musica(id), pares = m ? m.pares : PARES; if (!pares.length) return m ? T.montar(id) : '';
  S.pares = pares; if (S.k == null) S.k = Math.max(0, pares.findIndex(([a, b]) => a.id + '>' + b.id === par));
  const [a, b] = S.par = pares[S.k], at = S.b ? b : a, j = janela(a, b), tr = S.treino;
  return topo(m && !m.curso ? 'musica-' + id : '', m ? m.titulo : 'Passo 3') + `<div class="corpo"><div class="chips">${pares.map(([x, y], i) => chip(x.nome + ' → ' + y.nome, i === S.k, 'par:' + i)).join('')}</div>` + (tr
    ? `<div class="fila"><span class="nome cresce">${at.nome}</span><h2 id="resta">60 s</h2></div>${braco(at, { j, prox: S.b ? a : b })}<div class="depois"><b>Trocas: <span id="n">${tr.n}</span></b><div class="movs">${movs(at, S.b ? a : b)}</div></div>${Som.ligado() ? ouvido('Toque ' + at.nome) : ''}<div class="cresce"></div><button class="b pri" data-a="troquei">Toquei ${at.nome}</button><button class="b sec" data-a="paratreino">Parar</button>`
    : `<h1>${S.b ? 'Agora é ' + b.nome : 'De ' + a.nome + ' para ' + b.nome}</h1>${braco(at, { j, prox: S.b ? null : b })}<p class="sub">${S.b ? 'Os dedos chegaram.' : 'Cheio: onde está. Tracejado: para onde vai.'}</p><div style="display:grid;gap:12px">${mov(a, b).map((x) => `<div class="fila" style="gap:14px;font-weight:600">${bola(x.n)}<span>${x.longo}</span></div>`).join('')}</div>${S.nota ? `<p><b>${S.nota}</b></p>` : ''}<div class="cresce"></div><button class="b sec" data-a="anda">${S.b ? 'Voltar para ' + a.nome : 'Ver os dedos andando'}</button><button class="b pri" data-a="treino">Treinar por 1 minuto</button>`) + '</div>';
};
T.afinador = () => topo('', 'Afinador') + `<div class="corpo"><h1 id="afn">${Som.ligado() ? 'Toque uma corda' : 'Vamos afinar corda por corda'}</h1><div class="agulha"><div class="meio"></div><div class="pino" id="pino" style="visibility:hidden"></div></div><p id="afd" style="min-height:48px;font-weight:700;font-size:19px">${Som.ligado() ? 'Deixe o celular perto do banjo.' : 'Preciso do microfone para ouvir o banjo. O som não sai do aparelho.'}</p>
  <div class="ticks">${[0, 1, 2, 3].map((i) => `<button data-a="alvo:${i}" id="tk${i}" class="${S.alvo === i ? 'sel' : ''} ${S.ok?.[i] ? 'ok' : ''}">Corda ${4 - i}<small>${['Ré grave', 'Sol', 'Si', 'Ré agudo'][i]}</small></button>`).join('')}</div><p class="sub">${S.alvo == null ? 'Reconheço a corda sozinho. Toque num quadro para ouvir a nota e afinar só aquela corda.' : 'Afinando só a corda ' + (4 - S.alvo) + '. Toque nela de novo para voltar ao automático.'}</p><div class="cresce"></div>${Som.ligado() ? '<a class="b pri" href="#">Pronto</a>' : '<button class="b pri" data-a="mic">Ligar o microfone</button>'}</div>`;
T.musica = (id) => {
  const m = musica(id); if (!m) return T.inicio();
  const busca = 'https://www.cifraclub.com.br/?q=' + encodeURIComponent(m.titulo + ' ' + (m.artista || ''));
  if (S.edita || !m.texto) return topo(m.texto ? 'musica-' + id : '', m.texto ? 'Editar' : 'Trazer a cifra') + `<div class="corpo"><h1>Cole a cifra. Você recebe dedos.</h1><p>Abra a música no <a href="${busca}" target="_blank" rel="noopener">Cifra Club</a>, copie a cifra inteira e cole aqui. Serve a de cavaquinho ou a de violão.</p>
   <label for="ft">Música<input id="ft" value="${esc(m.titulo)}"></label><label for="fa">Quem toca<input id="fa" value="${esc(m.artista)}"></label><label for="fx">Cifra<textarea id="fx" spellcheck="false" autocapitalize="off" autocorrect="off" placeholder="G            D7&#10;Letra da música…">${esc(m.texto)}</textarea></label><p id="achou" class="sub" aria-live="polite">A cifra fica só neste aparelho.</p><div class="cresce"></div><button class="b pri" data-a="guarda">Guardar</button><button class="b sec" data-a="apaga">${S.apaga ? 'Toque de novo para apagar' : 'Apagar música'}</button></div>`;
  return topo('', m.artista || 'Minhas músicas') + `<div class="corpo"><h1>${esc(m.titulo)}</h1><a class="b pri" href="#tocar-${id}">Tocar</a><div class="fila"><a class="b sec" href="#montar-${id}">Aprender posições</a><a class="b sec" href="#trocar-${id}">Treinar trocas</a></div>
  <h2>${m.pos.length} posições</h2><div class="minis">${m.pos.map((p, i) => `<button class="mini" data-a="vermini:${i}"><b>${p.nome}</b>${braco(p, { mini: 1 })}<span class="sub">${janela(p).base ? 'a partir da casa ' + (janela(p).base + 1) : dedos(p).length ? dedos(p).length + (dedos(p).length > 1 ? ' dedos' : ' dedo') : 'Cordas soltas'}</span></button>`).join('')}</div>
  <h2>Tom</h2><div class="toms"><button class="op" style="font-size:24px" data-a="tom:-1" aria-label="Descer o tom">−</button><span><b>${m.original ? 'Igual ao da cifra' : Math.abs(m.tom) + (Math.abs(m.tom) > 1 ? ' semitons ' : ' semitom ') + (m.tom > 0 ? 'acima' : 'abaixo') + ' da cifra'}</b><br><small class="sub">${m.m.tom == null ? 'Escolhi o mais fácil para os dedos' : 'Escolhido por você'}</small></span><button class="op" style="font-size:24px" data-a="tom:1" aria-label="Subir o tom">+</button></div>
  <div class="fila"><button class="b sec" data-a="tomauto">Mais fácil</button><button class="b sec" data-a="tomzero">Tom da cifra</button></div>
  <button class="b sec" data-a="facil">${D.facil ? 'Posições simplificadas: ligado' : 'Posições simplificadas: desligado'}</button><a class="b sec" href="#tempo-${id}">${m.m.dur ? 'Marcar o ritmo de novo' : 'Marcar o ritmo das trocas'}</a><button class="b sec" data-a="edita">Editar a cifra</button></div>`;
};
const trecho = (e) => !e.linha ? (e.secao ? esc(e.secao) : '') : esc(e.linha.slice(0, e.de)) + '<b>' + (esc(e.linha.slice(e.de, e.ate)) || '&nbsp;') + '</b>' + esc(e.linha.slice(e.ate));
T.tempo = (id) => {
  const m = S.m ??= musica(id); if (!m?.ev.length) return T.musica(id);
  const e = m.ev[S.i ?? 0], n = m.ev[(S.i ?? 0) + 1];
  return topo('musica-' + id, 'Marcar o ritmo') + `<div class="corpo">${S.t0 ? `<div class="letra">${trecho(e)}</div><div class="nome">${e.pos.nome}</div>${n ? `<div class="depois"><b>Depois vem ${n.pos.nome}</b><div class="letra" style="min-height:0">${trecho(n)}</div></div>` : '<p><b>Última posição.</b></p>'}<div class="cresce"></div><button class="b pri" style="min-height:200px;font-size:28px" data-a="marca">${n ? 'Trocou!' : 'Acabou'}</button>`
    : `<h1>Ponha a gravação para tocar em outro aparelho</h1><p>Você só escuta e toca no botão a cada troca de acorde. Assim o app aprende o tempo da música.</p><p>São ${m.ev.length} trocas. Comece quando soar o primeiro acorde, <b>${e.pos.nome}</b>.</p><div class="cresce"></div><button class="b pri" style="min-height:120px" data-a="marca">Começou</button>`}</div>`;
};
T.tocar = (id) => {
  const m = S.m ??= musica(id); if (!m?.ev.length) return T.musica(id);
  if (S.fim) return resultado(id, m);
  S.i ??= 0; const e = m.ev[S.i], n = m.ev[S.i + 1], espera = D.modo === 'espera';
  let k = S.i + 1; while (m.ev[k] && m.ev[k].pos.id === e.pos.id) k++; const px = m.ev[k];
  return topo(m.curso ? '' : 'musica-' + id, m.titulo) + `<div class="corpo" style="gap:10px"><div class="letra" id="letra">${trecho(e)}</div><div class="fila"><span class="nome cresce">${e.pos.nome}</span><b id="conta">${S.i + 1} de ${m.ev.length}</b></div>
  ${braco(e.pos, { prox: espera && n ? (n.pos.id !== e.pos.id ? n.pos : null) : S.fantasma && n ? n.pos : null, j: janela(e.pos, px?.pos) })}
  <div class="depois"><b>${px ? 'Depois vem ' + px.pos.nome : 'Última posição'}</b><div class="movs">${px ? movs(e.pos, px.pos) : ''}</div></div>
  ${espera ? (Som.ligado() ? ouvido('Toque as quatro cordas para baixo') : '<button class="b pre" data-a="mic">Me ouvir pelo microfone</button>') : `<b style="font-size:15px">Mão direita: ${D.cheia ? 'a palheta desce e sobe' : 'a palheta só desce'}</b><div class="pista"><div class="alvo"></div><div id="setas"></div></div>`}
  <div class="cresce"></div>${espera ? `<button class="b pri" data-a="toquei">Toquei ${e.pos.nome}</button>` : `<button class="b pre" data-a="pausa">${S.on ? 'Pausar' : 'Começar'}</button>`}
  <div class="ops"><button class="op" data-a="modo">${espera ? 'Me espera' : 'Com ritmo'}</button>${espera ? '<button class="op" data-a="ouviracorde">Ouvir</button><button class="op" data-a="volta1">Voltar um</button>' : `<button class="op" data-a="vel">${D.vel * 100}% vel.</button><button class="op" data-a="cheia">${D.cheia ? 'Batida cheia' : 'Batida fácil'}</button>`}<button class="op" data-a="encerra">Encerrar</button></div></div>`;
};
function resultado(id, m) {
  const l = Object.entries(S.rec || {}).map(([k, v]) => ({ k, s: v.reduce((a, b) => a + b, 0) / v.length })).sort((a, b) => b.s - a.s).slice(0, 5), pior = l[0], max = pior?.s || 1;
  const nm = (k) => k.split('>').map((x) => m.pos.find((p) => p.id === x)?.nome).join(' → ');
  return topo(m.curso ? '' : 'musica-' + id, m.titulo) + `<div class="corpo"><h1>${pior ? 'A troca mais lenta foi ' + nm(pior.k) : S.i >= m.ev.length - 1 ? 'Você chegou ao fim' : 'Por hoje está bom'}</h1>${l.length ? `<h2>Tempo médio para trocar</h2><div style="display:grid;gap:14px">${l.map((x, i) => `<div class="linha"><span>${nm(x.k)}</span><span>${x.s.toFixed(1).replace('.', ',')} s</span><div><i style="width:${x.s / max * 100}%;${i ? '' : 'background:var(--verm)'}"></i></div></div>`).join('')}</div>` : ''}<div class="cresce"></div>${pior ? `<button class="b pri" data-a="treinapior:${pior.k}">Treinar esta troca</button>` : ''}<button class="b sec" data-a="denovo">Tocar de novo</button></div>`;
}

// ---------- motores (rodam a cada quadro) ----------
const Q = {};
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
  if (S.c > 4) { S.ok[i] = true; S.c = 0; const t = $('#tk' + i); t.classList.add('ok'); const falta = [0, 1, 2, 3].filter((k) => !S.ok[k]); poe('#ouvi', falta.length ? 'Boa! Agora a corda ' + (4 - falta[0]) + '.' : 'As quatro soaram limpas.'); if (!falta.length) { $('#ouvido').classList.add('ok'); feito('montar'); } }
};
function escutou(pos) { // verdadeiro quando a posição soou depois de uma palhetada nova
  const { n, novo } = ataque(); mostraNivel(n);
  if (Som.calado()) return false;
  if (novo) { S.atq = performance.now(); S.bons = 0; }
  if (!S.atq || performance.now() - S.atq < 160 || n < 0.006) return false;
  const r = M.confere(Som.notas(), pos);
  S.bons = r.ok ? (S.bons || 0) + 1 : 0;
  if (S.bons >= 3) { S.atq = 0; S.bons = 0; return true; }
  if (performance.now() - S.atq > 700) { poe('#ouvi', r.faltam.length ? 'Ainda não. Faltou soar ' + r.faltam.map((x) => M.NOTAS[x]).join(' e ') + '.' : 'Ainda não. Confira os dedos e toque de novo.'); S.atq = 0; }
  return false;
}
Q.trocar = () => {
  if (!S.treino) return;
  const r = 60 - (performance.now() - S.treino.t0) / 1000;
  if (r <= 0) { S.nota = `Você fez ${S.treino.n} trocas em 1 minuto.`; S.treino = null; S.b = false; feito('trocar'); return pinta(); }
  poe('#resta', Math.ceil(r) + ' s');
  if (Som.ligado() && escutou(S.par[S.b ? 1 : 0])) A.troquei();
};
function avanca() {
  const m = S.m, a = m.ev[S.i], b = m.ev[S.i + 1], agora = performance.now();
  if (S.i && m.ev[S.i - 1].pos.id !== a.pos.id && S.desde) { const s = (agora - S.desde) / 1000; if (s < 20) ((S.rec ??= {})[m.ev[S.i - 1].pos.id + '>' + a.pos.id] ??= []).push(s); }
  S.desde = agora; if (!b) return acaba(); S.i++; pinta();
}
function acaba() { S.fim = true; S.on = false; feito('tocar-' + rota[1]); pinta(); }
const PAD = { f: [0, 4], c: [0, 3, 4, 6, 7] };
Q.tocar = (dt) => {
  const m = S.m; if (!m || S.fim) return;
  if (D.modo === 'espera') { if (Som.ligado() && escutou(m.ev[S.i].pos)) { $('#ouvido')?.classList.add('ok'); avanca(); } return; }
  const pulso = 60 / 72 / 4, dur = (i) => m.m?.dur?.[i] || pulso * 8;
  if (S.on) {
    S.t = (S.t || 0) + dt * D.vel; S.p = (S.p || 0) + dt * D.vel / pulso;
    if (S.t >= dur(S.i)) { S.t -= dur(S.i); S.fantasma = false; if (S.i + 1 >= m.ev.length) return acaba(); S.i++; pinta(); }
    const n = m.ev[S.i + 1], falta = (dur(S.i) - S.t) / D.vel;
    if (n && n.pos.id !== m.ev[S.i].pos.id) { if (falta < 2.5 && !S.fantasma) { S.fantasma = true; pinta(); } poe('#conta', falta < 3 ? 'Troca em ' + Math.ceil(falta) : 'Segure'); }
    const k = Math.floor(S.p); if (k !== S.k) { S.k = k; const b = k % 8; if (b === 0) Som.surdo(false); if (b === 4) Som.surdo(true); if (PAD[D.cheia ? 'c' : 'f'].includes(b)) Som.acorde(m.ev[S.i].pos, b % 2, 0.1, 0.01); }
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
const mexe = (f) => { const m = D.musicas.find((x) => x.id === rota[1]); f(m); salva(); pinta(); };
const A = {
  flip() { D.flip = !D.flip; salva(); pinta(); },
  feito(k, h) { feito(k); vai(h); },
  async mic() { if (await ligaMic()) pinta(); },
  pos(i) { S.k = +i; S.i = 0; S.ok = null; pinta(); },
  passo(n) { S.i = Math.max(0, S.i + +n); S.ok = null; pinta(); },
  corda(i) { Som.nota(S.p.midi[i]); },
  ouvir() { Som.acorde(S.p, false, 0.25, 0.12); },
  proxpos() { feito('montar'); if (S.volta && S.k < S.lista.length - 1) A.pos(S.k + 1); else vai(S.volta ? 'trocar-' + S.volta : 'trocar'); },
  par(i) { S = { k: +i }; pinta(); },
  anda() { // move os dedos no desenho antes de repintar
    S.b = !S.b; const [a, b] = S.par, de = S.b ? a : b, para = S.b ? b : a, j = janela(a, b);
    Som.acorde(para); if (calmo()) return pinta();
    const c = $('.braco').parentElement; c.className = 'anda'; c.querySelectorAll('.vai').forEach((e) => (e.style.opacity = 0));
    const els = [...c.querySelectorAll('.dedo:not(.vai)')], livre = [1, 2, 3, 4].flatMap((n) => ondeEsta(para, n).map((o) => ({ n, o })));
    els.forEach((e) => { const n = +e.textContent, k = livre.findIndex((x) => x.n === n); if (k < 0) { e.style.opacity = 0; return; } const p = ponto(para, livre[k].o.i, j); e.style.left = p.x + '%'; e.style.top = 30 + 46 * p.y + 'px'; livre.splice(k, 1); });
    const r = S; setTimeout(() => { if (S === r) pinta(); }, 650);
  },
  async treino() { Som.abre(); if (!Som.ligado()) await ligaMic(); S.treino = { t0: performance.now(), n: 0 }; S.b = false; S.nota = ''; pinta(); },
  troquei() { S.treino.n++; S.b = !S.b; pinta(); },
  paratreino() { S.nota = `Você fez ${S.treino.n} trocas.`; S.treino = null; S.b = false; pinta(); },
  alvo(i) { i = +i; if (S.alvo === i) S.alvo = null; else { S.alvo = i; Som.nota(M.CORDAS[i]); } S.h = []; pinta(); },
  nova() { const id = 'm' + Date.now().toString(36); D.musicas.push({ id, titulo: '', artista: '', texto: '' }); salva(); vai('musica-' + id); },
  guarda() { const x = $('#fx').value, t = $('#ft').value.trim(); if (!M.lerCifra(x).length) return avisa('Não achei acordes nesse texto. Cole a cifra com os acordes em cima da letra.'); S.edita = false; mexe((m) => { if (m.texto !== x) { delete m.dur; delete m.tom; } m.texto = x; m.titulo = t || 'Sem nome'; m.artista = $('#fa').value.trim(); }); scrollTo(0, 0); },
  apaga() { if (!S.apaga) { S.apaga = true; $('[data-a=apaga]').textContent = 'Toque de novo para apagar'; return; } D.musicas = D.musicas.filter((m) => m.id !== rota[1]); salva(); vai(''); },
  edita() { S.edita = true; pinta(); scrollTo(0, 0); },
  vermini(i) { S = {}; proxS = { k: +i }; vai('montar-' + rota[1]); },
  tom(n) { const t = musica(rota[1]).tom + +n; mexe((m) => (m.tom = t > 6 ? t - 12 : t < -5 ? t + 12 : t)); },
  tomauto() { mexe((m) => delete m.tom); }, tomzero() { mexe((m) => (m.tom = 0)); },
  facil() { D.facil = !D.facil; salva(); pinta(); },
  marca() { const t = performance.now(); if (!S.t0) { S.t0 = S.ult = t; S.i = 0; S.dur = []; return pinta(); } S.dur.push((t - S.ult) / 1000); S.ult = t; if (S.i + 1 < S.m.ev.length) { S.i++; return pinta(); } const d = S.dur; const m = D.musicas.find((x) => x.id === rota[1]); m.dur = d; D.modo = 'ritmo'; salva(); vai('tocar-' + rota[1]); },
  toquei() { avanca(); },
  pausa() { Som.abre(); S.on = !S.on; pinta(); },
  modo() { D.modo = D.modo === 'espera' ? 'ritmo' : 'espera'; S.on = false; S.t = S.p = 0; S.desde = 0; if (D.modo === 'ritmo') Som.desliga(); salva(); pinta(); },
  vel() { D.vel = D.vel >= 1 ? 0.5 : D.vel + 0.25; salva(); pinta(); }, cheia() { D.cheia = !D.cheia; salva(); pinta(); },
  ouviracorde() { Som.acorde(S.m.ev[S.i].pos); }, volta1() { S.i = Math.max(0, S.i - 1); S.desde = 0; pinta(); },
  encerra() { S.fim = true; S.on = false; pinta(); }, denovo() { S = {}; pinta(); },
  treinapior(...k) { vai('trocar-' + rota[1] + '-' + k.join(':').replace('>', '~')); }
};
let proxS = null, trava;
function pinta() { const y = scrollY; app.innerHTML = (T[rota[0]] || T.inicio)(...rota.slice(1)); const c = $('.chips'), s = c && $('[aria-pressed=true]', c); if (s) c.scrollLeft = s.offsetLeft - 40; scrollTo(0, y); }
async function abre() {
  const h = decodeURIComponent(location.hash.slice(1)), p = h.split('-'); rota = h ? [p[0], p[1], p.slice(2).join('-').replace('~', '>')].filter(Boolean) : ['inicio'];
  S = proxS || {}; proxS = null; quadro = Q[rota[0]] || null; if (!quadro) Som.desliga();
  pinta(); scrollTo(0, 0);
  try { if (quadro && navigator.wakeLock) trava ??= await navigator.wakeLock.request('screen'); else if (!quadro) { trava?.release(); trava = null; } } catch {}
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; Som.abre(); const [n, ...a] = b.dataset.a.split(':'); A[n](...a); });
document.addEventListener('input', (e) => { if (e.target.id !== 'fx') return; const u = M.unicos(M.lerCifra(e.target.value)); poe('#achou', u.length ? 'Achei ' + u.length + ' acordes: ' + u.map(M.cifra).join(', ') : 'Ainda não achei acordes.'); });
addEventListener('hashchange', abre); addEventListener('som-parou', () => { trava = null; S.on = false; pinta(); });
let antes = performance.now();
(function gira(n) { const dt = Math.min(0.1, Math.max(0, (n - antes) / 1000)); antes = n; try { quadro?.(dt); } catch (e) { console.error(e); quadro = null; } requestAnimationFrame(gira); })(antes);
abre();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
}
