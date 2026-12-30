const { test } = require('node:test'), A = require('node:assert'), D = require('../dicas.js'), B = require('../batida.js');
const u = 0.28, mao = (n, at = 0) => Array.from({ length: n }, (_, k) => ({ de: (k - 0.5) * u + at, ate: (k + 0.5) * u + at, desce: k % 2 === 0 })); // desce nas pares, toque no meio
const toques = (b, n, tremor = 0) => Array.from({ length: n }, (_, k) => k).filter((k) => b.soa[k % 16]).map((k, i) => ({ t: k * u + ((i * 7) % 5 - 2) * tremor, desce: b.desce(k % 16) }));
test('o lado da mão: certo dá alto, trocado dá baixo, mesmo com atraso entre câmera e som', () => {
  for (const at of [-0.08, 0, 0.08]) for (const b of [B.TODAS.teleco, B.TODAS.enredo]) { const l = toques(b, 64, 0.01), c = D.direcao(mao(66, at), l, u); A.ok(c.p >= 95, 'certo ' + c.p); const t = D.direcao(mao(66, at), l.map((x) => ({ ...x, desce: !x.desce })), u); A.ok(t.p <= 5, 'trocado ' + t.p); }
});
test('sem dado que baste, não dá palpite sobre o lado', () => { A.equal(D.direcao([], toques(B.TODAS.teleco, 64), u).p, null); A.equal(D.direcao(mao(12), toques(B.TODAS.teleco, 64), u).p, null); A.equal(D.direcao(mao(20), toques(B.TODAS.teleco, 16), u).p, null); });
test('dicas: no máximo duas, e nada de elogio à mão que não foi vista', () => {
  const n = { p: 40, n: 20, extras: 20, corre: -0.1, l: Array(40) }, r = { vista: 20, braco: 0, para: 3 }, f = D.fala({ r, n, lado: 30, pior: 'teleco te' }); A.equal(f.muda.length, 2); A.equal(f.bem.length, 0);
  const o = D.fala({ r: { vista: 95, braco: 80, para: 0.2 }, n: { p: 95, n: 40, extras: 0, corre: 0, l: Array(40) }, lado: null, pior: 'x' }); A.equal(o.muda.length, 0); A.ok(o.bem.length);
});
test('sem o desenho das mãos, só fala do que ouviu', () => { const f = D.fala({ r: null, n: { p: 60, n: 30, extras: 0, corre: 0, l: Array(40) }, lado: null, pior: 'teleco te' }); A.equal(f.bem.length, 0); A.deepEqual(f.muda.length, 1); A.ok(!/mão/.test(f.muda.join())); });
