// Parte musical do app: cifra, posições no banjo (ré-sol-si-ré), afinação e escuta. Sem tela, testável no node.
const Musica = (() => {
  const CORDAS = [62, 67, 71, 74]; // cordas 4, 3, 2, 1 em MIDI: ré4, sol4, si4, ré5
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const NOTAS = ['Dó', 'Dó♯', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'];
  const LETRAS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  // tons do acorde, tons obrigatórios, nome falado, sufixo de cifra
  const Q = {
    M: [[0, 4, 7], [0, 4, 7], '', ''], m: [[0, 3, 7], [0, 3, 7], ' menor', 'm'],
    7: [[0, 4, 7, 10], [4, 10], ' 7', '7'], m7: [[0, 3, 7, 10], [3, 10], ' menor 7', 'm7'],
    '7M': [[0, 4, 7, 11], [4, 11], ' 7M', '7M'], 6: [[0, 4, 7, 9], [4, 9], ' 6', '6'], m6: [[0, 3, 7, 9], [3, 9], ' menor 6', 'm6'],
    dim: [[0, 3, 6, 9], [0, 3, 6, 9], ' diminuto', 'º'], m7b5: [[0, 3, 6, 10], [3, 6, 10], ' meio diminuto', 'm7(b5)'],
    sus4: [[0, 5, 7], [0, 5, 7], ' 4', '4'], '7sus4': [[0, 5, 7, 10], [5, 10], ' 7 com 4', '7/4'], aug: [[0, 4, 8], [0, 4, 8], ' aumentado', '(#5)']
  };
  const SUF = /^(maj|min|dim|aug|sus|add|m|M|º|°|ø|\d|#|b|\+|-|\(|\)|,|\/|\*)*$/;

  function lerAcorde(txt) {
    const m = /^([A-G])(#|b)?(.*)$/.exec(txt);
    if (!m) return null;
    let s = m[3].replace(/\/[A-G][#b]?$/, '');
    if (!SUF.test(s)) return null;
    const raiz = (BASE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12;
    const menor = /^(m(?!aj)|-)/.test(s), maj7 = /7M|M7|maj7|7\+/.test(s), quinta = /b5|5-/.test(s);
    let r = s.replace(/^(min|m(?!aj)|-)/, '').replace(/[#b]\d+|\d+[+-]/g, (x) => /5/.test(x) ? '' : x);
    const sete = /7/.test(r) && !maj7, seis = /6/.test(r), quatro = /4|sus/.test(r) && !/14/.test(r);
    let q;
    if (/º|°|dim/.test(s)) q = 'dim';
    else if (/ø/.test(s) || (menor && quinta)) q = 'm7b5';
    else if (menor) q = sete || /9/.test(r) ? 'm7' : seis ? 'm6' : 'm';
    else if (/#5|5\+|aug|^\+$/.test(s) && !sete) q = 'aug';
    else if (maj7) q = '7M';
    else if (quatro) q = sete ? '7sus4' : 'sus4';
    else if (sete || /13|^\(?b?9|^\(?#9/.test(r) && !/add/.test(r)) q = '7';
    else q = seis ? '6' : 'M';
    return { raiz, q };
  }
  const SIMPLES = { m7: 'm', m6: 'm', '7M': 'M', 6: 'M', sus4: 'M', '7sus4': '7', aug: 'M' };
  const simplifica = (a) => ({ raiz: a.raiz, q: SIMPLES[a.q] || a.q });
  const transpoe = (a, n) => ({ raiz: (a.raiz + n + 120) % 12, q: a.q });
  const id = (a) => a.raiz + ':' + a.q;
  const nome = (a) => NOTAS[a.raiz] + Q[a.q][2];
  const cifra = (a) => LETRAS[a.raiz] + Q[a.q][3];

  // formas escolhidas à mão, da corda 4 para a 1: casas e dedos
  const FIXAS = {
    '7:M': [[0, 0, 0, 0], [0, 0, 0, 0]], '2:7': [[4, 2, 1, 0], [4, 2, 1, 0]], '0:M': [[2, 0, 1, 2], [2, 0, 1, 3]],
    '4:7': [[2, 1, 0, 0], [2, 1, 0, 0]], '9:m': [[2, 2, 1, 2], [2, 3, 1, 4]], '7:7': [[0, 0, 0, 3], [0, 0, 0, 3]],
    '4:m': [[2, 0, 0, 2], [1, 0, 0, 2]], '9:M': [[2, 2, 2, 2], [1, 1, 1, 1]]
  };
  function dedilha(f, folga) {
    const aperta = f.map((k, i) => ({ k, i })).filter((x) => x.k).sort((a, b) => a.k - b.k || a.i - b.i);
    const d = [0, 0, 0, 0];
    if (!aperta.length) return { d, pestana: false };
    const min = aperta[0].k, noMin = aperta.filter((x) => x.k === min);
    const pestana = noMin.length >= 3 && f.every((k) => k > 0);
    let ult = 0;
    for (const x of aperta) {
      if (pestana && x.k === min) { d[x.i] = 1; ult = 1; continue; }
      ult = folga ? ult + 1 : Math.max(ult + 1, x.k - min + 1);
      if (ult > 4) return null;
      d[x.i] = ult;
    }
    return { d, pestana };
  }
  const custoForma = (f, d, pestana) => {
    const ap = f.filter(Boolean);
    if (!ap.length) return 0;
    const max = Math.max(...ap), min = Math.min(...ap);
    return new Set(d.filter(Boolean)).size + (pestana ? 1.5 : 0) + (max - min) * 0.6 + max * 0.3 + (min > 4 ? 2 : 0) + (d.includes(4) ? 0.5 : 0);
  };
  // biblioteca: todas as formas do acorde que cabem na mão, da mais fácil para a mais difícil.
  // Tônica, terça e sétima (ou sexta) nunca faltam; a quinta pode faltar quando são quatro notas em quatro cordas
  const cache = {}, livro = {}; let gosto = {};
  const forma = (a, f, d, pestana, custo) => { const tem = new Set(f.map((n, i) => (CORDAS[i] + n) % 12)); return { f, d, pestana, custo, ac: a, id: id(a), forma: f.join('-'), falta: Q[a.q][0].map((t) => (a.raiz + t) % 12).filter((t) => !tem.has(t)).map((t) => NOTAS[t]), semTonica: !tem.has(a.raiz), nome: nome(a), cifra: cifra(a), midi: f.map((n, i) => CORDAS[i] + n) }; };
  function posicoes(a) {
    const k = id(a); if (livro[k]) return livro[k];
    const [tons, obrig] = Q[a.q], pcs = tons.map((t) => (a.raiz + t) % 12), ob = [0, ...obrig].map((t) => (a.raiz + t) % 12), l = [], leves = [], fx = FIXAS[k];
    const op = CORDAS.map((c) => { const o = []; for (let n = 0; n <= 12; n++) if (pcs.includes((c + n) % 12)) o.push(n); return o; });
    for (const w of op[0]) for (const x of op[1]) for (const y of op[2]) for (const z of op[3]) {
      const f = [w, x, y, z], ap = f.filter(Boolean);
      if (ap.length && Math.max(...ap) - Math.min(...ap) > 3) continue;
      if (ap.length < 4 && ap.length && Math.max(...ap) > 4) continue;
      const tem = f.map((n, i) => (CORDAS[i] + n) % 12); const leve = !ob.every((p) => tem.includes(p)); if (leve && !(tons.length === 4 && ob.every((p) => p === a.raiz || tem.includes(p)))) continue;
      if (fx && fx[0].join() === f.join()) { const pt = k === '9:M'; l.push(forma(a, fx[0], fx[1], pt, -1)); continue; }
      const justo = dedilha(f), dd = justo || dedilha(f, true); if (!dd) continue;
      (leve ? leves : l).push(forma(a, f, dd.d, dd.pestana, (justo ? 0 : 2) + custoForma(f, dd.d, dd.pestana) + (pcs.every((p) => tem.includes(p)) ? 0 : 1.2)));
    }
    return (livro[k] = l.sort((x, y) => x.custo - y.custo).map((p) => (p.custo < 0 ? { ...p, custo: custoForma(p.f, p.d, p.pestana) } : p)).slice(0, 8).concat(leves.sort((x, y) => x.custo - y.custo).slice(0, 2))); // no fim, duas formas leves, sem a tônica: a base toca essa nota
  }
  // a forma que o app usa: a escolhida pela pessoa ou a mais fácil
  function posicao(a) { const k = id(a); return cache[k] ??= (posicoes(a).find((p) => p.forma === gosto[k]) || posicoes(a)[0] || null); }
  function prefere(g) { gosto = g || {}; for (const k in cache) delete cache[k]; }

  // cifra em texto → linhas com letra e trocas
  const IGNORA = /^(\||\|\||%|\(|\)|-|x|\(?\d+x\)?|\/|\.{2,}|:)$/i;
  function lerCifra(texto) {
    const linhas = texto.replace(/\r/g, '').replace(/\t/g, '    ').split('\n'), ev = [];
    let pend = null, secao = '';
    const solta = () => { if (pend) pend.forEach((c) => ev.push({ ac: c.ac, linha: '', de: 0, ate: 0, secao: c.secao })); pend = null; };
    for (let l of linhas) {
      if (/^\s*[A-Ge]?[#b]?\s*\|.*--/.test(l)) continue; // tablatura
      const cab = /^\s*\[([^\]]{3,})\]/.exec(l);
      if (cab && !lerAcorde(cab[1].trim())) { solta(); secao = cab[1].trim(); l = l.replace(cab[0], ' '.repeat(cab[0].length)); }
      if (!l.trim()) continue;
      const pal = [...l.matchAll(/\S+/g)].map((m) => ({ t: m[0], i: m.index }));
      const ac = pal.map((p) => ({ ...p, ac: lerAcorde(p.t.replace(/^\((.*)\)$/, '$1').replace(/^\((?=[A-G])/, '')) }));
      const bons = ac.filter((p) => p.ac);
      if (bons.length && ac.every((p) => p.ac || IGNORA.test(p.t))) { solta(); pend = bons.map((b) => ({ ...b, secao })); continue; }
      const letra = l.replace(/\s+$/, '');
      if (pend) {
        pend.forEach((c, n) => ev.push({ ac: c.ac, linha: letra, de: n ? Math.min(c.i, letra.length) : 0, ate: n + 1 < pend.length ? Math.min(pend[n + 1].i, letra.length) : letra.length, secao: c.secao }));
        pend = null;
      } else if (ev.length && ev[ev.length - 1].linha) ev[ev.length - 1].segue = letra;
    }
    solta();
    return ev;
  }
  const unicos = (ev) => { const o = {}; ev.forEach((e) => (o[id(e.ac)] = e.ac)); return Object.values(o); };
  function tomFacil(ev, simples) {
    const u = unicos(ev);
    let m = { n: 0, c: Infinity };
    for (const n of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) {
      const ids = new Set(); let c = 0;
      for (const a of u) { const t = transpoe(simples ? simplifica(a) : a, n), p = posicao(t); if (!ids.has(id(t))) { ids.add(id(t)); c += p ? p.custo : 20; } }
      if (c < m.c - 0.01) m = { n, c };
    }
    return m.n;
  }

  // afinador: YIN
  function altura(x, sr) {
    const W = 2048, max = Math.min(Math.floor(sr / 180), x.length - W - 1), min = Math.floor(sr / 1100), d = new Float32Array(max + 1);
    let e = 0; for (let i = 0; i < W; i++) e += x[i] * x[i];
    if (Math.sqrt(e / W) < 0.0004) return null;
    let soma = 0; d[0] = 1;
    for (let t = 1; t <= max; t++) { let s = 0; for (let i = 0; i < W; i++) { const v = x[i] - x[i + t]; s += v * v; } soma += s; d[t] = soma ? (s * t) / soma : 1; }
    let m = 1; for (let t = min; t < max; t++) if (d[t] < m) m = d[t]; if (m > 0.4) return null; const corte = Math.max(0.15, m * 1.25); // corda de banjo é cheia de harmônicos: aceita som menos limpo
    for (let t = min; t < max; t++) if (d[t] < corte) {
      for (let k = t, fim = Math.min(max - 1, Math.ceil(t * 1.12)); k <= fim && d[k] < corte * 1.3; k++) if (d[k] < d[t]) t = k; // o fundo do vale inteiro: com chiado, a primeira subidinha não é o fundo
      const a = d[t - 1], b = d[t], c = d[t + 1], den = a - 2 * b + c;
      return sr / (t + (den ? (a - c) / (2 * den) : 0));
    }
    return null;
  }
  const cents = (f, m) => 1200 * Math.log2(f / hz(m));
  const cordaPerto = (f) => CORDAS.reduce((b, m, i) => Math.abs(cents(f, m)) < Math.abs(cents(f, CORDAS[b])) ? i : b, 0);

  // escuta: compara as notas que soaram com as da posição esperada. mag = módulo linear por faixa da FFT
  function notas(mag, sr, N) {
    const c = new Float32Array(12), a = Math.ceil(270 * N / sr), b = Math.floor(860 * N / sr);
    let top = 0, sx = 0, sy = 0; const picos = []; for (let i = a; i <= b; i++) top = Math.max(top, mag[i]);
    if (!top) return c;
    for (let i = a; i <= b; i++) {
      const v = mag[i];
      if (v < top * 0.02 || v < mag[i - 1] || v <= mag[i + 1]) continue;
      const la = Math.log(mag[i - 1] + 1e-12), lb = Math.log(v), lc = Math.log(mag[i + 1] + 1e-12), den = la - 2 * lb + lc;
      const f = (i + (den ? (la - lc) / (2 * den) : 0)) * sr / N;
      const m = 69 + 12 * Math.log2(f / 440); picos.push([m, Math.sqrt(v)]);
      sx += v * Math.cos(2 * Math.PI * m); sy += v * Math.sin(2 * Math.PI * m);
    }
    const des = Math.atan2(sy, sx) / (2 * Math.PI); // banjo inteiro um pouco alto ou baixo não atrapalha a conferência
    picos.forEach(([m, v]) => { c[((Math.round(m - des) % 12) + 12) % 12] += v; });
    c.desvio = des * 100;
    return c;
  }
  function confere(c, pos) {
    const alvo = new Set(pos.midi.map((m) => m % 12));
    let dentro = 0, tudo = 0, max = 0;
    c.forEach((v, i) => { tudo += v; max = Math.max(max, v); if (alvo.has(i)) dentro += v; });
    if (!tudo) return { ok: false, limpo: false, taxa: 0, faltam: [...alvo] };
    const faltam = [...alvo].filter((i) => c[i] < max * 0.1), taxa = dentro / tudo;
    const fora = c.reduce((m, v, i) => alvo.has(i) ? m : Math.max(m, v), 0);
    return { ok: fora <= max * 0.25 && !faltam.length, limpo: fora <= max * 0.25, taxa, faltam };
  }
  return { CORDAS, NOTAS, hz, lerAcorde, simplifica, transpoe, id, nome, cifra, posicao, posicoes, prefere, lerCifra, unicos, tomFacil, altura, cents, cordaPerto, notas, confere, Q };
})();
if (typeof module !== 'undefined') module.exports = Musica;
