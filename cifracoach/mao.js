// O que a câmera viu das mãos. Entra uma lista de quadros { t, m: [mãos] }, cada mão com 21 pontos { x, y } em pixels da imagem; sai o movimento da mão da batida.
const Mao = (() => {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), palma = (p) => dist(p[0], p[9]) || 1, centro = (p) => ({ x: (p[0].x + p[9].x) / 2, y: (p[0].y + p[9].y) / 2 }), ponta = (p) => ({ x: (p[4].x + p[8].x) / 2, y: (p[4].y + p[8].y) / 2 }); // ponta: onde a palheta fica
  // segue cada mão pela posição de um quadro para o outro. x.h traz o palpite do modelo, 'R' ou 'L', de cada mão
  function rastros(q) {
    const r = [];
    for (const { t, m, h } of q) { const livres = new Set(r); m.forEach((p, i) => { const c = centro(p), k = palma(p); let b = null, d = Infinity; for (const x of livres) { const y = dist(x.c, c); if (y < d && y < k * 2.5 + (t - x.t) * k * 4) { d = y; b = x; } } if (!b) { b = { v: [], voto: 0 }; r.push(b); } else livres.delete(b); b.c = c; b.t = t; b.voto += h ? (h[i]?.[0] === 'R' ? 1 : -1) : 0; b.v.push({ t, y: ponta(p).y, k }); }); }
    return r.filter((x) => x.v.length > 5).sort((a, b) => b.v.length - a.v.length);
  }
  // junta os pedaços da mesma mão. O palpite do modelo erra num quadro, mas acerta no voto do vídeo inteiro
  const junta = (l) => { const s = []; for (const x of l) if (!s.some((y) => x.v[0].t < y.v.at(-1).t && x.v.at(-1).t > y.v[0].t)) s.push(x); return s.flatMap((x) => x.v).sort((a, b) => a.t - b.t); };
  // quantas idas e voltas por segundo, mesmo faltando quadros. força: 0 a 1, quanto o movimento é regular
  function ritmo(v) {
    if (v.length < 20) return { hz: 0, forca: 0 }; const n = v.map((e) => { let s = 0, c = 0; for (const x of v) if (Math.abs(x.t - e.t) < 0.6) { s += x.y; c++; } return { t: e.t, y: (e.y - s / c) / e.k }; }), tot = n.reduce((a, e) => a + e.y * e.y, 0); let hz = 0, m = 0;
    for (let f = 0.8; f <= 7; f += 0.02) { let a = 0, b = 0; for (const e of n) { a += e.y * Math.cos(6.2832 * f * e.t); b += e.y * Math.sin(6.2832 * f * e.t); } const p = a * a + b * b; if (p > m) { m = p; hz = f; } }
    // o punho também marca o tempo, mais devagar: se há movimento forte no dobro ou no quádruplo, a batida é a mais rápida
    const pot = (f) => { let q = 0; for (let g = f - 0.06; g <= f + 0.06; g += 0.02) { let a = 0, b = 0; for (const e of n) { a += e.y * Math.cos(6.2832 * g * e.t); b += e.y * Math.sin(6.2832 * g * e.t); } q = Math.max(q, a * a + b * b); } return q; };
    for (const x of [4, 2]) if (hz < 3 && hz * x <= 7 && pot(hz * x) > m * 0.3) { hz *= x; break; }
    return { hz: +hz.toFixed(2), forca: tot ? +Math.min(1, 2 * m / n.length / tot).toFixed(2) : 0 };
  }
  // idas e voltas maiores que um quinto da palma; o sentido é o da imagem: desce ou sobe
  function golpes(v) {
    if (v.length < 3) return []; const g = []; let topo = v[0], fundo = v[0], sentido = 0;
    for (const e of v) {
      const lim = e.k * 0.2;
      if (sentido >= 0) { if (e.y >= fundo.y) fundo = e; else if (fundo.y - e.y > lim) { if (fundo.y - topo.y > lim) g.push({ de: topo.t, ate: fundo.t, desce: true }); sentido = -1; topo = e; } }
      if (sentido <= 0) { if (e.y <= topo.y) topo = e; else if (e.y - topo.y > lim) { if (sentido && fundo.y - topo.y > lim) g.push({ de: fundo.t, ate: topo.t, desce: false }); sentido = 1; fundo = e; } }
    }
    if (sentido > 0 && fundo.y - topo.y > v[0].k * 0.2) g.push({ de: topo.t, ate: fundo.t, desce: true }); if (sentido < 0 && fundo.y - topo.y > v[0].k * 0.2) g.push({ de: fundo.t, ate: topo.t, desce: false });
    return g;
  }
  function parada(v) { let m = 0; for (let i = 0; i < v.length; i++) { let a = v[i].y, b = a, j = i; while (j + 1 < v.length && v[j + 1].t - v[j].t < 0.3 && Math.max(b, v[j + 1].y) - Math.min(a, v[j + 1].y) < v[i].k * 0.25) { j++; a = Math.min(a, v[j].y); b = Math.max(b, v[j].y); } m = Math.max(m, v[j].t - v[i].t); if (j === v.length - 1) break; } return m; } // maior trecho com a mão quase parada
  function resume(q, canhoto = false) {
    const nada = { duas: 0, uma: 0, vista: 0, braco: 0, qps: 0, golpes: [], desce: 0, sobe: 0, para: 0, hz: 0, forca: 0, v: [] }; if (!q.length) return nada;
    const seg = q.at(-1).t - q[0].t || 1, r = rastros(q), sabe = q.some((x) => x.h), lado = canhoto ? -1 : 1, pc = (n) => Math.round(n / q.length * 100);
    const v = sabe ? junta(r.filter((x) => x.voto * lado > 0)) : [...r.slice(0, 2)].sort((a, b) => golpes(b.v).length - golpes(a.v).length)[0]?.v || [], g = golpes(v);
    return { duas: pc(q.filter((x) => x.m.length > 1).length), uma: pc(q.filter((x) => x.m.length).length), vista: pc(v.length), braco: sabe ? pc(junta(r.filter((x) => x.voto * lado < 0)).length) : 0, qps: +((q.length - 1) / seg).toFixed(1), golpes: g, desce: g.filter((x) => x.desce).length, sobe: g.filter((x) => !x.desce).length, para: +parada(v).toFixed(2), ...ritmo(v), v };
  }
  return { rastros, golpes, ritmo, resume };
})();
if (typeof module !== 'undefined') module.exports = Mao;
