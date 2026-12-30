const { test } = require('node:test'), as = require('node:assert'), L = require('../letra.js');
test('letra: cada palavra tem sua hora, em ordem, dentro do verso', () => {
  const l = L.le('[00:10.00] la la laia\n[00:12.00] \n[00:20.00] ole ola\n[00:22.00] la laia'); as.equal(l.length, 3); as.equal(l[0].p.length, 3); as.equal(l[0].p[0].a, 10); as.ok(l[0].fim <= 12);
  for (const v of l) v.p.forEach((p, i) => { as.ok(p.b > p.a); if (i) as.ok(Math.abs(p.a - v.p[i - 1].b) < 1e-9); }); as.equal(L.onde(l, 5), -1); as.equal(L.onde(l, 21), 1);
});
