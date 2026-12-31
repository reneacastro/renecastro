const test = require('node:test'), as = require('node:assert'), M = require('../musica.js'), A = require('../afinador.js'), SR = 48000;
let sd = 5; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647) * 2 - 1;
// corda de mentira: harmônicos um pouco agudos, queda rápida, chiado e, se pedir, a corda vizinha soando junto
function som(m, c, { chiado = 0.004, viz, fraca = 1 } = {}) {
  const n = SR * 1.4, y = new Float32Array(n + 8192), poe = (f0, g, fr) => { for (let h = 1; h <= 8; h++) { const f = f0 * h * Math.sqrt((1 + 1e-4 * h * h) / 1.0001), a = g * (h === 1 ? fr : 1) / h ** 0.8, p = rnd() * 3; for (let i = 0; i < n; i++) y[8192 + i] += a * Math.exp(-(2.2 + h) * i / SR) * Math.sin(2 * Math.PI * f * i / SR + p); } };
  poe(M.hz(m) * 2 ** (c / 1200), 0.15, fraca); if (viz) poe(M.hz(viz[0]) * 2 ** (viz[1] / 1200), 0.03, 1); for (let i = 0; i < y.length; i++) y[i] += chiado * rnd(); return y;
}
const roda = (y, f) => { const a = A.novo(); let r; for (let i = 0; i * 800 + 8192 < y.length; i++) { r = a.passo(1000 + i * 1000 / 60, y.subarray(i * 800, i * 800 + 8192), SR); f?.(r, i * 1000 / 60); } return r; };
test('afinador erra menos de 1 centésimo, com chiado e com a corda vizinha soando', () => {
  for (const o of [{}, { chiado: 0.02 }, { fraca: 0.25 }, { viz: [74, 15] }, { viz: [62, 10] }, { viz: [67, -20] }]) for (const m of M.CORDAS) { if (o.viz?.[0] === m) continue; for (const c of [-40, -4, 0, 18]) { let n = 0; roda(som(m, c, o), (r, t) => { if (t > 450 && t < 1100 && r.vivo) { n++; as.equal(r.i, M.CORDAS.indexOf(m), `corda ${m} ${c} ${JSON.stringify(o)}`); as.ok(Math.abs(r.c - c) < 1, `${m} ${c}: leu ${r.c}`); } }); as.ok(n > 25, `${m} ${c} leu pouco: ${n}`); } }
});
test('só fica verde quem está no ponto', () => { const firmou = (c) => { let f = false; roda(som(67, c), (r) => (f ||= r.firme)); return f; }; as.ok(firmou(0)); as.ok(firmou(2)); as.ok(!firmou(6)); as.ok(!firmou(-8)); });
test('silêncio não vira nota e a corda certa balança logo', () => {
  const s = new Float32Array(SR * 2).map(() => 0.0002 * rnd()); roda(s, (r) => as.equal(r.c, null));
  for (const m of M.CORDAS) { let q = null; roda(som(m, 10), (r, t) => { if (q == null && r.palpite != null) q = [t, r.palpite]; }); as.equal(q[1], M.CORDAS.indexOf(m)); as.ok(q[0] < 130, 'demorou ' + q[0]); }
});
