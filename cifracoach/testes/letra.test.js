const { test } = require('node:test'), as = require('node:assert'), L = require('../letra.js');
test('letra: cada palavra tem sua hora, em ordem, dentro do verso', () => {
  const l = L.le('[00:10.00] la la laia\n[00:12.00] \n[00:20.00] ole ola\n[00:22.00] la laia'); as.equal(l.length, 3); as.equal(l[0].p.length, 3); as.equal(l[0].p[0].a, 10); as.ok(l[0].fim <= 12);
  for (const v of l) v.p.forEach((p, i) => { as.ok(p.b > p.a); if (i) as.ok(Math.abs(p.a - v.p[i - 1].b) < 1e-9); }); as.equal(L.onde(l, 5), -1); as.equal(L.onde(l, 21), 1);
});
test('letra: usa a hora medida na voz e encaixa o verso sem medida', () => {
  const l = L.le('[00:10.00] la la laia\n[00:12.00] ole ola\n[00:14.00] la laia\n[00:18.00] '), h = { l: 1, d: 0.5, v: [[10.6, 11, 11.4, 11.6, 12, 12.9], 0, [14.1, 14.5, 14.5, 16]] }, r = L.noCanto(l, h);
  as.equal(r[0].p[1].a, 11.4); as.equal(r[0].p[1].x, 'la'); as.ok(r[1].t >= 12.9 && r[1].fim <= 14.1 + 1e-9); as.equal(r[2].t, 14.1);
  as.equal(L.noCanto(l, { ...h, v: h.v.slice(1) }), l); as.equal(L.noCanto(l, { ...h, v: [[1, 2], 0, 0] }), l); as.equal(L.noCanto(l), l);
});
