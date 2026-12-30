const { test } = require('node:test'), A = require('node:assert'), E = require('../escuta.js');
// corda soando (cai devagar) com um "tec" agudo em cada toque; 60 quadros por segundo
const roda = (toques, vol = 1, chiado = 0) => { let r = 7; const ac = () => (r = (r * 16807) % 2147483647) / 2147483647, e = E.novo(), o = []; for (let i = 0; i < 360; i++) { const t = i / 60, m = new Float32Array(512); for (let j = 0; j < 512; j++) { let a = 1e-5 + chiado * ac(); for (const x of toques) if (t >= x) a += 0.004 * Math.exp(-(t - x) / 0.5) / (1 + j / 40) + 0.004 * Math.exp(-(t - x) / 0.03); m[j] = a * vol * (0.9 + 0.2 * ac()); } if (e.quadro(t, m, 46.9, 0.1, 0.001)) o.push(t); } return o; };
const T = [0.5, 0.82, 1.14, 1.3, 1.62, 1.94, 2.26, 2.58, 2.74, 3.06, 3.38, 3.7];
test('acha cada toque mesmo com as cordas ainda soando, alto ou baixinho', () => { for (const v of [1, 0.05]) { const o = roda(T, v); A.equal(o.length, T.length, String(o)); o.forEach((x, i) => A.ok(x - T[i] < 0.05 && x >= T[i] - 0.001)); } });
test('chiado sozinho não vira toque', () => A.ok(roda([], 1, 0.001).length <= 1));
