// Trilha de cada música: fases em ordem (acordes, trocas, trechos devagar, ensaio) e a conta do percentual. Sem tela, testável.
const Trilha = (() => {
  const PASSA = 70;
  // linha: [{ ini, fim, pos }], as trocas da música na ordem em que são tocadas
  function fases(linha) {
    const dur = new Map(), par = new Map(), pos = new Map();
    linha.forEach((e, i) => {
      pos.set(e.pos.id, e.pos); dur.set(e.pos.id, (dur.get(e.pos.id) || 0) + e.fim - e.ini);
      const a = linha[i - 1]?.pos.id, b = e.pos.id; if (a && a !== b) { const k = [a, b].sort().join('>'), o = par.get(k) || { a, b, n: 0 }; o.n++; par.set(k, o); }
    });
    const peso = ([k, d]) => d / (1 + 0.4 * (pos.get(k).d || []).filter(Boolean).length), ids = [...dur].sort((a, b) => peso(b) - peso(a)).map(([k]) => k), g = Math.ceil(ids.length / 3), sabe = new Set(), l = []; let de = 0;
    for (let i = 0; i < g; i++) { // os acordes que mais soam e pedem menos dedos vêm primeiro, no máximo três novos por fase
      const n = Math.ceil((ids.length - de) / (g - i)), novos = ids.slice(de, de + n); de += n; novos.forEach((x) => sabe.add(x));
      l.push({ k: 'a' + [...novos].sort().join(','), tipo: 'acordes', pos: novos.map((x) => pos.get(x)) });
      const ps = [...par.values()].filter((p) => sabe.has(p.a) && sabe.has(p.b) && (novos.includes(p.a) || novos.includes(p.b))).sort((a, b) => b.n - a.n).slice(0, 3);
      if (ps.length) l.push({ k: 't' + ps.map((p) => [p.a, p.b].sort().join('>')).sort().join(','), tipo: 'trocas', pares: ps.map((p) => [pos.get(p.a), pos.get(p.b)]) });
    }
    const jan = new Map(); // trechos de oito trocas: ficam os que mais se repetem na música
    for (let i = 0; i + 8 <= linha.length; i += 8) { const x = linha.slice(i, i + 8).map((e) => e.pos.id); if (new Set(x).size < 2) continue; const k = x.join(' '), o = jan.get(k) || { de: i, ate: i + 8, n: 0 }; o.n++; jan.set(k, o); }
    const tr = [...jan.values()].sort((a, b) => b.n - a.n || a.de - b.de).slice(0, 3).sort((a, b) => a.de - b.de);
    tr.forEach((x, i) => l.push({ k: 'p' + x.de, tipo: 'trecho', num: i + 1, de: x.de, ate: x.ate, vel: 0.6 }));
    if (linha.length > 3) l.push({ k: 'e', tipo: 'trecho', num: 0, de: 0, ate: Math.min(24, linha.length), vel: 0.8 });
    return l;
  }
  // de 0 a 1: errar antes de acertar, pedir o desenho e demorar tiram ponto
  const vale = ({ erros = 0, dica = false, seg = 0 }) => Math.min(erros > 1 ? 0.3 : erros ? 0.6 : 1, dica ? 0.5 : 1, seg > 6 ? 0.6 : seg > 3.5 ? 0.8 : 1);
  const media = (l) => l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length * 100) : null;
  const estrelas = (p) => p >= 95 ? 3 : p >= 85 ? 2 : p >= PASSA ? 1 : 0;
  // embaralha sem repetir o mesmo acorde em seguida, quando há mais de um
  function mistura(l, ant, sorte = Math.random) { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(sorte() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } if (r.length > 1 && ant && r[0].id === ant.id) r.push(r.shift()); return r; }
  function perguntas(f, sorte) {
    if (f.tipo === 'trocas') return f.pares.flatMap(([a, b]) => [0, 1, 2, 3, 4, 5, 6].map((i) => ({ pos: i % 2 ? b : a, prox: i % 2 ? a : b, modo: i ? 'troca' : 'arma', chave: [a.id, b.id].sort().join('>') })));
    const q = f.pos.map((pos) => ({ pos, modo: 'novo', chave: pos.id })); for (const modo of ['guia', 'memoria', 'memoria']) q.push(...mistura(f.pos, q[q.length - 1].pos, sorte).map((pos) => ({ pos, modo, chave: pos.id }))); return q;
  }
  return { PASSA, fases, vale, media, estrelas, perguntas };
})();
if (typeof module !== 'undefined') module.exports = Trilha;
