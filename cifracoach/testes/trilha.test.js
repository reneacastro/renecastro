const test = require('node:test'), A = require('node:assert'), T = require('../trilha.js');
const L = (s) => s.split(' ').map((id, i) => ({ ini: i * 2, fim: i * 2 + 2, pos: { id } }));
test('cada acorde é ensinado uma vez, até três por fase, e troca só usa acorde já visto', () => {
  const f = T.fases(L('G C D G C D E A B F G C D G C D E A B F G C D G')), ens = [], vistos = new Set();
  for (const x of f) { if (x.tipo === 'acordes') { A.ok(x.pos.length <= 3); x.pos.forEach((p) => { ens.push(p.id); vistos.add(p.id); }); } if (x.tipo === 'trocas') x.pares.flat().forEach((p) => A.ok(vistos.has(p.id))); }
  A.deepEqual([...ens].sort(), ['A', 'B', 'C', 'D', 'E', 'F', 'G']); A.equal(new Set(f.map((x) => x.k)).size, f.length); A.equal(f.at(-1).k, 'e');
});
test('trechos ficam dentro da música e não se repetem', () => { const l = L('G C G C G C G C G C G C G C G C D E D E D E D E'), f = T.fases(l).filter((x) => x.num); A.equal(f.length, 2); f.forEach((x) => A.ok(x.ate <= l.length)); });
test('música curta não quebra', () => A.ok(T.fases(L('G D G')).length >= 1));
test('percentual', () => { A.equal(T.vale({}), 1); A.equal(T.vale({ erros: 1 }), 0.6); A.equal(T.vale({ dica: true }), 0.5); A.equal(T.vale({ seg: 5 }), 0.8); A.equal(T.media([1, 0.5]), 75); A.equal(T.media([]), null); A.deepEqual([69, 70, 85, 95].map(T.estrelas), [0, 1, 2, 3]); });
test('perguntas não repetem o acorde em seguida', () => { const f = T.fases(L('G C D G C D G C D'))[0]; for (let i = 0; i < 200; i++) { const q = T.perguntas(f); A.equal(q.length, 12); q.forEach((x, j) => j && A.notEqual(x.pos.id, q[j - 1].pos.id)); } });
