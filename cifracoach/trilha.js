// Trilha de cada música: aulas na ordem em que ela pede os acordes (acordes, sequência, trecho devagar), ensaio e a conta do percentual. Sem tela, testável.
const Trilha = (() => {
  const PASSA = 70;
  // linha: [{ ini, fim, pos }], as trocas da música na ordem em que são tocadas.
  // Cada aula pega os próximos acordes que a música pede (até três), usa num pedaço dela e depois toca esse pedaço no ritmo.
  function fases(linha) {
    const prim = new Map(), pos = new Map(), l = [], usados = new Set(), txt = (de, ate) => linha.slice(de, ate).map((e) => e.pos.id).join(' ');
    linha.forEach((e, i) => { if (!prim.has(e.pos.id)) { prim.set(e.pos.id, i); pos.set(e.pos.id, e.pos); } });
    const ids = [...prim.keys()], g = Math.ceil(ids.length / 3); let de = 0, num = 0;
    for (let i = 0; i < g; i++) {
      const n = Math.ceil((ids.length - de) / (g - i)), novos = ids.slice(de, de + n); de += n;
      const [a, b] = pedaco(linha, novos, prim.get(ids[de]) ?? linha.length), ordem = [];
      for (let k = a; k < b; k++) if (novos.includes(linha[k].pos.id) && linha[k].pos.id !== ordem.at(-1)?.pos.id) ordem.push({ i: k, pos: linha[k].pos });
      for (const x of novos) if (!ordem.some((o) => o.pos.id === x)) ordem.push({ i: prim.get(x), pos: pos.get(x) });
      l.push({ k: 'a' + [...novos].sort().join(','), tipo: 'acordes', aula: i + 1, pos: novos.map((x) => pos.get(x)), prim: novos.map((x) => prim.get(x)), ordem });
      if (b - a < 2) continue;
      l.push({ k: 's' + a + '-' + b, tipo: 'sequencia', aula: i + 1, de: a, ate: b, seq: linha.slice(a, b).map((e, k) => ({ i: a + k, pos: e.pos })) });
      if (b - a > 3) { l.push({ k: 'p' + a + '-' + b, tipo: 'trecho', aula: i + 1, num: ++num, de: a, ate: b, vel: 0.6 }); usados.add(txt(a, b)); }
      if (!i) { let m = b; while (m > a + 2 && linha[m - 1].fim - linha[a].ini > 24) m--; l.push({ k: 'b1', tipo: 'batida', aula: 1, parte: 1, de: a, ate: a + 1, vel: 0.6 }, { k: 'b2', tipo: 'batida', aula: 1, parte: 2, de: a, ate: a + 1, vel: 0.6 }, { k: 'b' + a + '-' + m, tipo: 'batida', aula: 1, parte: 3, de: a, ate: m, vel: 0.7 }); } // a mão direita entra logo, com os primeiros acordes da música
    }
    const jan = new Map(); // se sobrou música, entram os pedaços que mais se repetem
    for (let i = 0; i + 8 <= linha.length; i += 8) { const k = txt(i, i + 8); if (new Set(k.split(' ')).size < 2 || usados.has(k)) continue; const o = jan.get(k) || { de: i, ate: i + 8, n: 0 }; o.n++; jan.set(k, o); }
    [...jan.values()].sort((a, b) => b.n - a.n || a.de - b.de).slice(0, Math.max(0, 3 - num)).sort((a, b) => a.de - b.de).forEach((x) => l.push({ k: 'p' + x.de + '-' + x.ate, tipo: 'trecho', num: ++num, de: x.de, ate: x.ate, vel: 0.6 }));
    if (linha.length > 3) l.push({ k: 'e', tipo: 'trecho', num: 0, de: 0, ate: Math.min(24, linha.length), vel: 0.8 });
    return l;
  }
  // o primeiro pedaço da música, antes de aparecer acorde não ensinado, que mais usa os acordes novos
  function pedaco(linha, novos, fim) {
    let r = [0, Math.min(8, fim)], melhor = -1;
    for (const n of [8, 12, 16]) for (let i = 0; i + Math.min(n, fim) <= fim; i++) { const t = Math.min(n, fim), v = new Set(linha.slice(i, i + t).map((e) => e.pos.id).filter((x) => novos.includes(x))).size; if (v > melhor) { melhor = v; r = [i, i + t]; } if (melhor === novos.length) return r; }
    return r;
  }
  // de 0 a 1: errar antes de acertar, pedir o desenho e demorar tiram ponto
  const vale = ({ erros = 0, dica = false, seg = 0 }) => Math.min(erros > 1 ? 0.3 : erros ? 0.6 : 1, dica ? 0.5 : 1, seg > 6 ? 0.6 : seg > 3.5 ? 0.8 : 1);
  const media = (l) => l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length * 100) : null;
  const estrelas = (p) => p >= 95 ? 3 : p >= 85 ? 2 : p >= PASSA ? 1 : 0;
  // nada sorteado: as perguntas seguem a ordem da música, primeiro com o desenho e depois de memória
  function perguntas(f) {
    if (f.tipo === 'sequencia') {
      const s = f.seq.filter((x, i) => !i || x.pos.id !== f.seq[i - 1].pos.id), q = [];
      for (const mem of s.length > 10 ? [false] : [false, true]) s.forEach((x, i) => q.push({ pos: x.pos, i: x.i, ant: s[i - 1]?.pos, prox: s[i + 1]?.pos, mem, modo: i ? 'troca' : 'arma', chave: i ? [s[i - 1].pos.id, x.pos.id].sort().join('>') : x.pos.id }));
      return q;
    }
    const q = f.pos.map((pos, k) => ({ pos, i: f.prim[k], modo: 'novo', chave: pos.id })), o = f.ordem, n = Math.max(o.length, f.pos.length * 2);
    f.pos.forEach((pos, k) => q.push({ pos, i: f.prim[k], modo: 'guia', chave: pos.id }));
    for (let k = 0; k < n; k++) { const x = o[k % o.length]; if (f.pos.length > 1 && x.pos.id === q.at(-1).pos.id) continue; q.push({ pos: x.pos, i: x.i, mem: true, modo: 'memoria', chave: x.pos.id }); }
    return q;
  }
  return { PASSA, fases, vale, media, estrelas, perguntas };
})();
if (typeof module !== 'undefined') module.exports = Trilha;
