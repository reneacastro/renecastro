const { test } = require('node:test'), A = require('node:assert'), B = require('../batida.js');
const L = [{ ini: 3, fim: 6.2, pos: { id: 'G' } }, { ini: 6.2, fim: 7.8, pos: { id: 'C' } }, { ini: 7.8, fim: 9.4, pos: { id: 'D' } }];
const monta = (p, u) => B.esperadas(p).map((k) => ({ k, t: k * u }));
test('a frase é o teleco-teco: nove toques em dezesseis', () => { const T = B.TODAS.teleco; A.equal(T.sil.join(''), 'tecotecotelecotecotecotecoteleco'); A.deepEqual(T.soa.map((x, i) => x ? i : -1).filter((i) => i >= 0), [0, 2, 4, 5, 7, 9, 11, 13, 14]); });
test('na resposta só conta a vez da pessoa; na música, o acorde muda na hora certa', () => {
  const p = B.plano(1, L, 0.2); A.ok(B.esperadas(p).every((k) => k % 16 >= 8)); A.equal(B.esperadas(p).length, 30);
  const m = B.plano(3, L, 0.2); A.equal(m.total, 64); A.equal(m.pos(32).id, 'G'); A.equal(m.prox(31).id, 'G'); A.equal(m.pos(15).id, 'G'); A.equal(m.pos(16).id, 'C'); A.equal(m.prox(0).id, 'C'); A.equal(m.prox(63), null);
});
test('nota: atraso do aparelho não pesa; faltar, sobrar e tocar fora pesam', () => {
  const u = 0.3, e = monta(B.plano(2, L, 0.2), u), t = (f) => e.map(f).filter(Boolean), ok = t((x) => ({ t: x.t + 0.13, n: 0.2 }));
  A.equal(B.julga(e, ok, u).p, 100); A.equal(B.julga(e, [], u).p, 0);
  A.ok(Math.abs(B.julga(e, ok.filter((_, i) => i % 2), u).p - 50) <= 3);
  A.ok(B.julga(e, [...ok, ...e.slice(0, 12).map((x) => ({ t: x.t + 0.13 + 0.15, n: 0.2 }))], u).p < 90);
  A.equal(B.julga(e, [...ok, { t: e[3].t + 0.28, n: 0.01 }], u).extras, 0);
  const co = []; for (let k = 0; k < 128; k++) if (k % 32 >= 16 && !B.TODAS.teleco.soa[k % 16]) co.push({ t: k * u + 0.13, n: 0.09 }); A.equal(B.julga(e, [...ok, ...co], u).p, 100); // roçar de leve no “co” não desconta
  const solto = t((x, i) => ({ t: x.t + 0.13 + ((i * 37) % 31 / 31 - 0.5) * 0.3, n: 0.2 })); A.ok(B.julga(e, solto, u).p < 70); // fora do tempo não passa
  const reto = []; for (let k = 0; k < 128; k += 4) if (k % 32 >= 16) reto.push({ t: k * u, n: 0.2 }); A.ok(B.julga(e, reto, u).p < 50); // só marcar o tempo não passa
  const tudo = []; for (let k = 0; k < 128; k++) if (k % 32 >= 16) tudo.push({ t: k * u, n: 0.2 }); A.ok(B.julga(e, tudo, u).p < 70); // tocar em tudo também não
  A.ok(B.julga(e, t((x, i) => ({ t: x.t - i * 0.004, n: 0.2 })), u).corre < -0.03);
});

const S_ = (b) => b.soa.map((x, i) => x ? i : -1).filter((i) => i >= 0);
test('partido-alto e samba-enredo como na pesquisa (Arêgo, figuras 10 e 12)', () => {
  const p = B.TODAS.partido, e = B.TODAS.enredo; A.deepEqual(S_(p), [1, 4, 6, 8, 10, 13, 15]); A.ok(S_(p).every(p.desce)); A.deepEqual(S_(p).filter(p.curto), [4, 6, 8, 13, 15]);
  A.deepEqual(S_(e), [0, 3, 5, 6, 8, 10, 12, 15]); A.deepEqual(S_(e).filter((k) => !e.desce(k)), [3, 5, 15]); for (const b of Object.values(B.TODAS)) { A.equal(b.sil.length, 16); A.equal(b.pedacos.length, 4); }
});
test('cada batida só passa com ela mesma', () => {
  const u = 0.3; for (const [n, b] of Object.entries(B.TODAS)) for (const parte of [1, 2]) { const p = B.plano(parte, L, 0.2, b), e = monta(p, u);
    A.equal(B.julga(e, e.map((x) => ({ t: x.t + 0.13, n: 0.2 })), u).p, 100, n);
    const reto = []; for (let k = 0; k < p.total; k += 4) if (!p.eu(k)) reto.push({ t: k * u + 0.13, n: 0.2 }); A.ok(B.julga(e, reto, u).p < 60, n + parte + ' reto ' + B.julga(e, reto, u).p);
    const tudo = []; for (let k = 0; k < p.total; k++) if (!p.eu(k)) tudo.push({ t: k * u + 0.13, n: 0.2 }); A.ok(B.julga(e, tudo, u).p < 70, n + parte + ' tudo ' + B.julga(e, tudo, u).p);
    for (const [m, c] of Object.entries(B.TODAS)) if (m !== n) { const x = monta(B.plano(parte, L, 0.2, c), u).map((y) => ({ t: y.t + 0.13, n: 0.2 })); A.ok(B.julga(e, x, u).p < 70, n + parte + ' com ' + m + ' ' + B.julga(e, x, u).p); } }
});
