const test = require('node:test'), as = require('node:assert'), M = require('../musica.js');
const P = (s) => M.posicao(M.lerAcorde(s));
function pluck(f, sr, n, seed, g = 1) { // corda sintética (Karplus-Strong), com afinação fina
  const T = sr / f - 0.5, L = Math.floor(T), fr = T - L, b = new Float32Array(n); let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 1073741823.5 - 1);
  for (let i = 0; i < n; i++) { const x = i < L ? rnd() : 0, a = b[i - L] || 0, c = b[i - L - 1] || 0, e = b[i - L - 2] || 0; b[i] = x + 0.997 * 0.5 * ((1 - fr) * a + fr * c + (1 - fr) * c + fr * e); }
  return b.map((v) => v * g);
}
function fft(x) { const N = x.length, re = Float64Array.from(x, (v, i) => v * (0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N))), im = new Float64Array(N);
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) [re[i], re[j]] = [re[j], re[i]]; }
  for (let s = 2; s <= N; s <<= 1) for (let k = 0; k < s / 2; k++) { const c = Math.cos(-2 * Math.PI * k / s), d = Math.sin(-2 * Math.PI * k / s); for (let i = k; i < N; i += s) { const j = i + s / 2, a = re[j] * c - im[j] * d, b = re[j] * d + im[j] * c; re[j] = re[i] - a; im[j] = im[i] - b; re[i] += a; im[i] += b; } }
  return Float32Array.from({ length: N / 2 }, (_, i) => Math.hypot(re[i], im[i]) / N); }
function som(pos, seed, ruido = 0.01, desafina = 0) { const sr = 48000, N = 8192, y = new Float32Array(N + 4800);
  pos.midi.forEach((m, i) => pluck(M.hz(m) * 2 ** (desafina * (i % 2 ? 1 : -1) / 1200), sr, y.length, seed * 97 + i * 13 + 1).forEach((v, k) => (y[k] += v * 0.2)));
  let r = seed + 5; for (let k = 0; k < y.length; k++) { r = (r * 16807) % 2147483647; y[k] += (r / 1073741823.5 - 1) * ruido; }
  return M.notas(fft(y.slice(4800, 4800 + N)), sr, N); }
test('lê os sufixos comuns', () => {
  const q = { C: 'M', Am: 'm', D7: '7', Bm7: 'm7', 'F7M': '7M', 'C7+': '7M', 'G#º': 'dim', 'Bm7(b5)': 'm7b5', 'Bm7/5-': 'm7b5', 'A7/9': '7', 'E7(b9)': '7', 'A7(13)': '7', C6: '6', 'C6/9': '6', Am6: 'm6', 'D/F#': 'M', 'D7/F#': '7', D4: 'sus4', 'D7/4': '7sus4', 'E7(#5)': '7', 'Cadd9': 'M', 'Am7/9': 'm7', Bb: 'M', 'Cmaj7': '7M', A9: '7' };
  for (const k in q) as.equal(M.lerAcorde(k)?.q, q[k], k);
  for (const k of ['Deixe', 'Amor', 'Ela', 'De', 'Ando', 'Bem']) as.equal(M.lerAcorde(k), null, k);
});
test('toda posição existe, cabe na mão e soa certo', () => {
  for (let r = 0; r < 12; r++) for (const q in M.Q) { const p = M.posicao({ raiz: r, q }); as.ok(p, r + q);
    const ap = p.f.filter(Boolean); if (ap.length) as.ok(Math.max(...ap) - Math.min(...ap) <= 3);
    p.midi.forEach((m) => as.ok(M.Q[q][0].includes((m - r + 120) % 12), p.nome)); p.f.forEach((k, i) => as.equal(!!k, !!p.d[i], p.nome)); }
});
test('cifra com letra, intro e tablatura', () => {
  const e = M.lerCifra('[Intro] G  D7\n\n[Verso]\nG         D7\nEm casa de samba\nsem parar\nE|--0--1--|\nAm  (2x)\nfim');
  as.deepEqual(e.map((x) => M.cifra(x.ac)), ['G', 'D7', 'G', 'D7', 'Am']); as.equal(e[2].linha.slice(e[2].de, e[2].ate), 'Em casa de'); as.equal(e[3].segue, 'sem parar'); as.equal(e[0].secao, 'Intro');
});
test('tom fácil leva para Sol', () => { const e = M.lerCifra('Ab  Eb7  Db'); as.equal(M.cifra(M.transpoe(e[0].ac, M.tomFacil(e, true))), 'G'); });
test('afinador acerta a corda com folga menor que 2 cents', () => {
  for (const m of M.CORDAS) for (const c of [-40, 0, 25]) { const f = M.hz(m) * 2 ** (c / 1200), x = Float32Array.from({ length: 4096 }, (_, i) => 0.2 * Math.sin(2 * Math.PI * f * i / 48000) + 0.1 * Math.sin(4 * Math.PI * f * i / 48000)); as.ok(Math.abs(M.cents(M.altura(x, 48000), m) - c) < 2); }
});
test('escuta: aceita o certo e recusa o errado', () => {
  const ks = ['G', 'D7', 'C', 'E7', 'Am', 'Em', 'G7', 'D', 'A7', 'Bm', 'F']; let ok = 0, n = 0, fal = 0, fn = 0; const ruins = {};
  for (const a of ks) for (let s = 1; s <= 6; s++) { const c = som(P(a), s, 0.01, 8); for (const b of ks) { const r = M.confere(c, P(b)).ok; if (a === b) { n++; ok += r; if (!r) ruins[a + ' recusado'] = (ruins[a + ' recusado'] || 0) + 1; } else { fn++; fal += r; if (r) ruins[a + ' aceito como ' + b] = (ruins[a + ' aceito como ' + b] || 0) + 1; } } }
  console.log(`certos aceitos ${ok}/${n}; errados aceitos ${fal}/${fn}`, ruins); as.ok(ok / n > 0.9); as.ok(fal / fn < 0.03);
});
test('músicas prontas: todo acorde tem posição e os compassos fecham', () => {
  const Pr = require('../musicas.js');
  for (const k in Pr) for (const [n, seq] of Pr[k].partes) { let c = 0; for (const x of seq.split(' ')) { const [a, b] = x.split(':'), ac = M.lerAcorde(a); as.ok(ac, k + n + a); for (let t = -5; t <= 6; t++) as.ok(M.posicao(M.transpoe(ac, t))); c += +(b || 1); } as.equal(c % 1, 0, k + ' ' + n); }
});
test('biblioteca: vários jeitos por acorde, e o sugerido tem tônica, terça e sétima', () => {
  for (let r = 0; r < 12; r++) for (const q in M.Q) { const a = { raiz: r, q }, l = M.posicoes(a), n = M.Q[q][1]; as.ok(l.length >= 3, r + q); as.equal(new Set(l.map((p) => p.forma)).size, l.length);
    for (const t of [0, ...n]) as.ok(M.posicao(a).midi.some((m) => m % 12 === (r + t) % 12), M.nome(a) + ' sem ' + M.NOTAS[(r + t) % 12]);
    l.forEach((p) => { p.midi.forEach((m) => as.ok(M.Q[q][0].includes((m - r + 120) % 12), p.nome)); const ap = p.f.filter(Boolean); if (ap.length) as.ok(Math.max(...ap) - Math.min(...ap) <= 3); }); }
  const d7 = { raiz: 2, q: '7' }, f = M.posicoes(d7)[1].forma; M.prefere({ '2:7': f }); as.equal(M.posicao(d7).forma, f); M.prefere({}); as.equal(M.posicao(d7).forma, '4-2-1-0');
});
