// O que a câmera viu das mãos. Entra uma lista de quadros { t, m: [mãos] }, cada mão com 21 pontos { x, y } em pixels da imagem; sai o movimento da mão da batida.
const Mao = (() => {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), palma = (p) => dist(p[0], p[9]) || 1, centro = (p) => ({ x: (p[0].x + p[9].x) / 2, y: (p[0].y + p[9].y) / 2 }), ponta = (p) => ({ x: (p[4].x + p[8].x) / 2, y: (p[4].y + p[8].y) / 2 }); // ponta: onde a palheta fica
  // separa as mãos em dois rastros, pela posição de um quadro para o outro
  function rastros(q) {
    const r = [];
    for (const { t, m } of q) { const livres = new Set(r); for (const p of m) { const c = centro(p), k = palma(p); let b = null, d = Infinity; for (const x of livres) { const y = dist(x.c, c); if (y < d && y < k * 2.5 + (t - x.t) * k * 4) { d = y; b = x; } } if (!b) { b = { v: [] }; r.push(b); } else livres.delete(b); b.c = c; b.t = t; b.v.push({ t, y: ponta(p).y, k }); } }
    return r.filter((x) => x.v.length > 5).sort((a, b) => b.v.length - a.v.length).slice(0, 2);
  }
  // idas e voltas maiores que um quarto da palma; o sentido é o da imagem: desce ou sobe
  function golpes(v) {
    if (v.length < 3) return []; const g = []; let topo = v[0], fundo = v[0], sentido = 0;
    for (const e of v) {
      const lim = e.k * 0.25;
      if (sentido >= 0) { if (e.y >= fundo.y) fundo = e; else if (fundo.y - e.y > lim) { if (fundo.y - topo.y > lim) g.push({ de: topo.t, ate: fundo.t, desce: true }); sentido = -1; topo = e; } }
      if (sentido <= 0) { if (e.y <= topo.y) topo = e; else if (e.y - topo.y > lim) { if (sentido && fundo.y - topo.y > lim) g.push({ de: fundo.t, ate: topo.t, desce: false }); sentido = 1; fundo = e; } }
    }
    if (sentido > 0 && fundo.y - topo.y > v[0].k * 0.25) g.push({ de: topo.t, ate: fundo.t, desce: true }); if (sentido < 0 && fundo.y - topo.y > v[0].k * 0.25) g.push({ de: fundo.t, ate: topo.t, desce: false });
    return g;
  }
  function parada(v) { let m = 0; for (let i = 0; i < v.length; i++) { let a = v[i].y, b = a, j = i; while (j + 1 < v.length && Math.max(b, v[j + 1].y) - Math.min(a, v[j + 1].y) < v[i].k * 0.25) { j++; a = Math.min(a, v[j].y); b = Math.max(b, v[j].y); } m = Math.max(m, v[j].t - v[i].t); if (j === v.length - 1) break; } return m; } // maior trecho com a mão quase parada
  function resume(q) {
    if (!q.length) return { duas: 0, uma: 0, qps: 0, golpes: [], desce: 0, sobe: 0, para: 0, v: [] };
    const seg = q.at(-1).t - q[0].t || 1, r = rastros(q).map((x) => ({ ...x, g: golpes(x.v) })).sort((a, b) => b.g.length - a.g.length), g = r[0]?.g || []; // a mão da batida é a que mais vai e volta
    const para = parada(r[0]?.v || []);
    return { duas: Math.round(q.filter((x) => x.m.length > 1).length / q.length * 100), uma: Math.round(q.filter((x) => x.m.length).length / q.length * 100), qps: +((q.length - 1) / seg).toFixed(1), golpes: g, desce: g.filter((x) => x.desce).length, sobe: g.filter((x) => !x.desce).length, para: +para.toFixed(2), v: r[0]?.v || [] };
  }
  return { rastros, golpes, resume };
})();
if (typeof module !== 'undefined') module.exports = Mao;
