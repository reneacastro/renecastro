const test = require('node:test'), A = require('node:assert'), T = require('../trilha.js');
const L = (s) => s.split(' ').map((id, i) => ({ ini: i * 2, fim: i * 2 + 2, pos: { id } }));
test('os acordes entram na ordem da música, até três por aula, e a sequência só usa acorde já ensinado', () => {
  const l = L('G C D G C D E A B F G C D G C D E A B F G C D G'), f = T.fases(l), ens = [], vistos = new Set();
  for (const x of f) { if (x.tipo === 'acordes') { A.ok(x.pos.length <= 3); x.pos.forEach((p) => { ens.push(p.id); vistos.add(p.id); }); } if (x.tipo === 'sequencia') x.seq.forEach((y) => { A.ok(vistos.has(y.pos.id)); A.equal(l[y.i].pos.id, y.pos.id); }); }
  A.deepEqual(ens, ['G', 'C', 'D', 'E', 'A', 'B', 'F']); A.equal(new Set(f.map((x) => x.k)).size, f.length); A.equal(f.at(-1).k, 'e');
});
test('trechos ficam dentro da música e não se repetem', () => { const l = L('G C G C G C G C G C G C G C G C D E D E D E D E'), f = T.fases(l).filter((x) => x.num), t = f.map((x) => l.slice(x.de, x.ate).map((e) => e.pos.id).join('')); A.equal(new Set(t).size, f.length); f.forEach((x) => A.ok(x.ate <= l.length)); });
test('música curta não quebra', () => A.ok(T.fases(L('G D G')).length >= 1));
test('perguntas seguem a música, sem sorteio e sem repetir o acorde em seguida', () => {
  const l = L('G C D G C D G C D'), [a, s] = T.fases(l); A.deepEqual(T.perguntas(a), T.perguntas(a));
  for (const f of [a, s]) T.perguntas(f).forEach((x, j, q) => { A.equal(l[x.i].pos.id, x.pos.id); if (j) A.notEqual(x.pos.id, q[j - 1].pos.id); });
  A.deepEqual(T.perguntas(s).slice(0, 8).map((x) => x.pos.id), l.slice(0, 8).map((e) => e.pos.id));
});
test('percentual', () => { A.equal(T.vale({}), 1); A.equal(T.vale({ erros: 1 }), 0.6); A.equal(T.vale({ dica: true }), 0.5); A.equal(T.vale({ seg: 5 }), 0.8); A.equal(T.media([1, 0.5]), 75); A.equal(T.media([]), null); A.deepEqual([69, 70, 85, 95].map(T.estrelas), [0, 1, 2, 3]); });
