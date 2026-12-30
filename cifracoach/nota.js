// Avaliador: junta o que o microfone ouviu em cada troca e diz a nota e onde melhorar. Sem tela, testável.
const Nota = (() => {
  const Mu = typeof Musica !== 'undefined' ? Musica : require('./musica.js');
  // trocas: [{ ini, fim, pos, i }] em segundos do relógio da música
  function novo(trocas) {
    const g = trocas.map((t) => ({ ...t, q: 0, tot: 0, atq: 0, c: new Float32Array(12), ok: 0, chegou: null })); let k = 0, pico = 0; const ult = [];
    return {
      g,
      quadro(t, nivel, limiar, notas) { // notas() só é chamada quando há som
        while (k < g.length - 1 && t >= g[k].fim) k++; while (k > 0 && t < g[k].ini) k--;
        const s = g[k]; if (!s || t < s.ini || t >= s.fim) return; s.tot++;
        const sobe = nivel > limiar && (nivel > pico * 1.35 || (ult.length > 2 && nivel > Math.min(...ult) * 2)); ult.push(nivel); if (ult.length > 7) ult.shift(); // subida de uma vez ou em alguns quadros
        if (sobe) { s.atq++; if (s.fim - t < 0.25 && g[k + 1]) g[k + 1].atq++; } // quem toca um tiquinho antes também está no tempo
        pico = Math.max(nivel, pico * 0.94);
        if (nivel < limiar) return;
        const c = notas(), max = Math.max(...c); if (!max) return;
        const ant = g[k - 1], alvo = new Set(s.pos.midi.map((m) => m % 12));
        if (ant && ant.pos.id !== s.pos.id && s.chegou === null) { // chegou quando soa mais como a nova do que como a anterior
          const da = new Set(ant.pos.midi.map((m) => m % 12)); let n = 0, v = 0; c.forEach((x, p) => { if (alvo.has(p) && !da.has(p)) n += x; if (da.has(p) && !alvo.has(p)) v += x; });
          s.ok = n > max * 0.12 && n > v * 1.3 ? s.ok + 1 : 0; if (s.ok >= 4) { s.chegou = t - s.ini; s.c.fill(0); s.q = 0; } // o que soou antes de chegar é atraso, não nota errada
        }
        if (t - s.ini > Math.min(0.3, (s.fim - s.ini) * 0.3)) { s.q++; c.forEach((x, p) => { s.c[p] += x / max; }); }
      },
      fim(ate = Infinity) {
        const feitas = g.filter((s) => s.tot > 3 && s.fim <= ate + 0.05), chegadas = feitas.map((s) => s.chegou).filter((x) => x !== null).sort((a, b) => a - b);
        // atraso igual em tudo é do fone e do microfone, não de quem toca
        const base = chegadas.length >= 4 ? Math.max(0, Math.min(0.35, chegadas[chegadas.length >> 2])) : 0.15;
        const l = feitas.map((s) => {
          const alvo = [...new Set(s.pos.midi.map((m) => m % 12))], max = Math.max(...s.c), r = { i: s.i, k: g.indexOf(s), pos: s.pos, ini: s.ini, tipo: 'certo', v: 1, falta: [], atraso: 0 };
          const tarde = s.chegou === null ? 0 : Math.max(0, s.chegou - base), passou = tarde > Math.max(0.3, Math.min(0.6, (s.fim - s.ini) * 0.25));
          if (passou && s.q < 6) return { ...r, tipo: 'atraso', v: 0.7, atraso: tarde };
          if (!s.atq || s.q < 6 || s.q < Math.min(10, s.tot * 0.08)) return { ...r, tipo: 'mudo', v: 0 };
          const fora = [...s.c].map((x, p) => [x / max, p]).filter(([, p]) => !alvo.includes(p)).sort((a, b) => b[0] - a[0])[0]; r.falta = alvo.filter((p) => s.c[p] < max * 0.09);
          if (fora[0] > 0.42) return { ...r, tipo: 'errado', v: r.falta.length ? 0 : 0.3, extra: fora[1] };
          if (r.falta.length) return { ...r, tipo: 'falta', v: 0.5 };
          return passou ? { ...r, tipo: 'atraso', v: 0.7, atraso: tarde } : r;
        });
        return resumo(l);
      }
    };
  }
  const corda = (pos, p) => pos.midi.map((m, i) => m % 12 === p ? 4 - i : 0).filter(Boolean);
  function resumo(l) {
    const nota = l.length ? Math.round(l.reduce((s, x) => s + x.v, 0) / l.length * 100) / 10 : null, conta = (t) => l.filter((x) => x.tipo === t).length, grupos = {};
    l.forEach((x, j) => {
      if (x.tipo === 'certo') return;
      const ant = l[j - 1], par = ant && ant.pos.id !== x.pos.id ? ant.pos.id + '>' + x.pos.id : null;
      const k = x.tipo === 'atraso' ? 'a' + par : x.tipo + x.pos.id; const o = (grupos[k] ??= { tipo: x.tipo, pos: x.pos, de: x.tipo === 'atraso' ? ant?.pos : null, par, n: 0, perda: 0, atraso: 0, falta: {}, ini: x.ini });
      o.n++; o.perda += 1 - x.v; o.atraso += x.atraso; o.par ||= par; x.falta.forEach((p) => { o.falta[p] = (o.falta[p] || 0) + 1; });
    });
    const erros = Object.values(grupos).sort((a, b) => b.perda - a.perda).map((o) => {
      const vezes = l.filter((x) => x.pos.id === o.pos.id).length, f = Object.entries(o.falta).sort((a, b) => b[1] - a[1])[0], cs = f && corda(o.pos, +f[0]);
      const em = vezes > 1 ? ' em ' + o.n + ' de ' + vezes + ' vezes' : '';
      const [t, d] = o.tipo === 'atraso' ? [(o.de ? o.de.nome + ' → ' : '') + o.pos.nome, 'Chegou tarde, em média ' + (o.atraso / o.n).toFixed(1).replace('.', ',') + ' s' + (em && ',') + em + '. Prepare os dedos antes.']
        : o.tipo === 'falta' ? [o.pos.nome, 'A corda ' + cs.join(' ou ') + ' não soou' + em + '. Aperte mais perto do traste ou levante o dedo vizinho.']
        : o.tipo === 'errado' ? [o.pos.nome, 'Soou outra nota junto' + em + '. Confira a casa de cada dedo.'] : o.tipo === 'pulou' ? [o.pos.nome, 'Você passou pelo botão' + em + '. Troca que eu não ouço fica sem ponto.']
        : [o.pos.nome, 'Não ouvi você' + (em || ' tocar esta posição') + '.'];
      return { ...o, titulo: t, texto: d };
    });
    return { nota, n: l.length, certos: conta('certo') + conta('atraso'), noTempo: l.length ? l.filter((x) => x.tipo === 'certo').length : 0, tipos: { certo: conta('certo'), atraso: conta('atraso'), falta: conta('falta'), errado: conta('errado'), mudo: conta('mudo'), pulou: conta('pulou') }, l, erros };
  }
  return { novo, resumo };
})();
if (typeof module !== 'undefined') module.exports = Nota;
