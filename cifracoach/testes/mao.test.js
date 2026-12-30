const { test } = require('node:test'), A = require('node:assert'), M = require('../mao.js');
const mao = (x, y, k = 100) => Array.from({ length: 21 }, (_, i) => ({ x: x + (i ? 5 * i : 0), y: y - (i === 9 ? k : i ? k * 0.8 : 0) })), onda = (hz, amp, f = 25, s = 8, troca = false) => Array.from({ length: f * s }, (_, i) => { const t = i / f, a = mao(200, 600 + amp * Math.sin(2 * Math.PI * hz * t)), b = mao(520, 500 + 4 * Math.sin(t)); return { t, m: troca && i % 2 ? [b, a] : [a, b] }; });
test('conta descidas e subidas da mão que bate, mesmo com a ordem das mãos trocando', () => { const r = M.resume(onda(3, 40, 25, 8, true)); A.ok(Math.abs(r.desce - 24) <= 1, r.desce); A.ok(Math.abs(r.sobe - 24) <= 1, r.sobe); A.equal(r.duas, 100); A.ok(Math.abs(r.qps - 25) < 0.2); });
test('mão parada ou tremor pequeno não vira batida', () => A.equal(M.resume(onda(5, 8)).golpes.length, 0));
test('desce e sobe se alternam e a pausa aparece', () => { const q = onda(3, 40).map((x) => ({ ...x, m: x.t > 3 && x.t < 5 ? [mao(200, 600), x.m[1]] : x.m })), r = M.resume(q); r.golpes.forEach((g, i, l) => i && A.notEqual(g.desce, l[i - 1].desce)); A.ok(r.para > 1.5, r.para); });
test('sem mãos não quebra', () => { A.equal(M.resume([]).duas, 0); A.equal(M.resume([{ t: 0, m: [] }, { t: 1, m: [] }]).uma, 0); });
test('o voto do vídeo separa a mão da batida da mão do braço, mesmo com palpite errado em alguns quadros', () => {
  const q = onda(4.9, 40, 30).map((x, i) => ({ ...x, h: i % 4 ? ['R', 'L'] : ['L', 'L'] })), r = M.resume(q); A.ok(Math.abs(r.hz - 4.9) < 0.1, r.hz); A.ok(r.forca > 0.9); A.equal(r.vista, 100); A.ok(M.resume(q, true).golpes.length < 3);
  const so = q.map((x) => ({ t: x.t, m: [x.m[1]], h: ['L'] })), s = M.resume(so); A.equal(s.vista, 0); A.equal(s.desce, 0); A.equal(s.braco, 100); // só a mão do braço na imagem: não inventa batida
});
test('faltando um terço dos quadros, o ritmo da mão continua certo', () => { const q = onda(4.9, 40, 30).map((x, i) => (i * 7) % 3 ? { ...x, h: ['R', 'L'] } : { t: x.t, m: [], h: [] }); A.ok(Math.abs(M.resume(q).hz - 4.9) < 0.1); });
