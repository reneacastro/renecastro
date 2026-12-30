// Batida: o teleco-teco nas 16 divisões de dois compassos, do jeito que se fala. "te" e "le" soam; no "co" a mão passa no ar.
// Frase e divisões: J. C. S. Almeida, "Teleco teco: uma proposta prática…", Unesp, 2023 (figuras 5 e 9). Mão alternada: desce nas divisões pares, sobe nas ímpares.
const Batida = (() => {
  const SIL = 'te co te co te le co te co te co te co te le co'.split(' '), SOA = SIL.map((x) => x !== 'co'), desce = (k) => k % 2 === 0;
  // parte 1: a primeira metade; 2: a frase inteira (o app toca e a pessoa responde); 3: a frase em cima das trocas da música
  function plano(parte, linha, pulso) {
    const tam = parte === 1 ? 8 : 16, t0 = linha[0].ini;
    if (parte < 3) { const voltas = parte === 1 ? 6 : 4; return { tam, total: tam * 2 * voltas, eu: (k) => Math.floor(k / tam) % 2 === 0, pos: () => linha[0].pos, prox: () => null }; }
    const L = linha.map((e) => ({ k: Math.round((e.ini - t0) / pulso), pos: e.pos })), volta = Math.round((linha.at(-1).fim - t0) / pulso), total = volta * Math.max(1, Math.ceil(64 / volta)), em = (k) => { let i = 0; while (L[i + 1] && L[i + 1].k <= k % volta) i++; return i; }; // pedaço curto se repete
    return { tam, total, eu: () => false, pos: (k) => L[em(Math.max(0, k))].pos, prox: (k) => { const i = em(Math.max(0, k)); return [...L.slice(i + 1), ...(k + volta - k % volta < total ? L : [])].find((x) => x.pos.id !== L[i].pos.id)?.pos || null; } };
  }
  const esperadas = (p) => { const l = []; for (let k = 0; k < p.total; k++) if (SOA[k % p.tam] && !p.eu(k)) l.push(k); return l; };
  // esp: [{ k, t }] e toq: [{ t, n }] em segundos; n é a força. Toque leve entre os acentos faz parte do samba (Arêgo, Unirio; Cazes, UFRJ) e não desconta. O atraso fixo do aparelho é descontado; o que sobra é da pessoa
  function julga(esp, toq, pulso) {
    const jan = Math.min(0.15, pulso * 0.45), casa = (of) => { const usou = new Set(), l = esp.map((e) => { let m = -1, d = jan; toq.forEach((x, i) => { const y = Math.abs(x.t - of - e.t); if (!usou.has(i) && y <= d) { d = y; m = i; } }); if (m >= 0) usou.add(m); return { ...e, d: m < 0 ? null : toq[m].t - of - e.t }; }); return { l, usou }; };
    let of = 0, melhor = -1; for (let o = -0.04; o <= Math.min(0.24, pulso * 0.7); o += 0.02) { const { l } = casa(o), v = l.reduce((a, x) => a + (x.d === null ? 0 : 1 - Math.abs(x.d) / jan * 0.5), 0) - Math.max(0, o) * 0.5; if (v > melhor + 1e-6) { melhor = v; of = o; } }
    const { l, usou } = casa(of), forca = toq.filter((x, i) => usou.has(i)).map((x) => x.n).sort((a, b) => a - b), med = forca[forca.length >> 1] || 0, extras = toq.filter((x, i) => !usou.has(i) && x.n > med * 0.65).length;
    l.forEach((x) => { const bom = Math.min(0.055, pulso * 0.25); x.v = x.d === null ? 0 : Math.abs(x.d) <= bom ? 1 : Math.max(0.2, 1 - 0.8 * (Math.abs(x.d) - bom) / (jan - bom)); });
    const p = l.length ? Math.max(0, Math.round((l.reduce((a, x) => a + x.v, 0) - Math.max(0, extras - l.length * 0.1) * 0.7) / l.length * 100)) : 0, dif = l.filter((x) => x.d !== null).map((x) => x.d);
    let corre = 0; const n = dif.length; if (n > 7) { const m = n >> 1, md = (y) => y.reduce((a, b) => a + b, 0) / y.length; corre = md(dif.slice(m)) - md(dif.slice(0, m)); } // apressou (negativo) ou arrastou ao longo do treino
    return { p, l, extras, corre, n };
  }
  return { SIL, SOA, desce, plano, esperadas, julga };
})();
if (typeof module !== 'undefined') module.exports = Batida;
