const test = require('node:test'), assert = require('node:assert'), M = require('../musica.js'), N = require('../nota.js');
const P = (s) => M.posicao(M.lerAcorde(s)), comp = 2;
// cada quadro recebe o perfil de notas pronto; a batida cai a cada meio segundo
function toca(prog, faz) {
  const av = N.novo(prog.map((a, i) => ({ ini: i * comp, fim: (i + 1) * comp, pos: P(a), i })));
  for (let t = 0; t < prog.length * comp; t += 1 / 30) {
    const i = Math.floor(t / comp), midi = faz(i, t - i * comp), nivel = midi ? 0.2 * Math.exp(-(t % 0.5) * 5) : 0.0001, c = new Float32Array(12); (midi || []).forEach((m) => { c[m % 12] = 1; });
    av.quadro(t, nivel, 0.005, () => c);
  }
  return av.fim();
}
const pr = ['G', 'D7', 'G', 'C', 'D7', 'G'], certo = (i) => P(pr[i]).midi;
test('tudo certo vale 10', () => assert.equal(toca(pr, certo).nota, 10));
test('silêncio vale 0', () => assert.equal(toca(pr, () => null).nota, 0));
test('corda abafada é apontada pelo número', () => { const r = toca(pr, (i) => pr[i] === 'D7' ? certo(i).filter((_, k) => k !== 2) : certo(i)); assert.equal(r.tipos.falta, 2); assert.match(r.erros[0].texto, /corda 2/); });
test('atraso não vira nota errada', () => { const r = toca(pr, (i, t) => pr[i] === 'C' && t < 1 ? certo(i - 1) : certo(i)); assert.equal(r.tipos.atraso, 1); assert.equal(r.tipos.errado, 0); });
test('acorde trocado não passa', () => { const r = toca(pr, () => P('G').midi); assert.equal(r.tipos.certo, 3); });
