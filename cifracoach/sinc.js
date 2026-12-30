// Sincronia: ouve a gravação uma vez e descobre a hora de cada acorde da cifra. Sem tela, testável no node.
// quadros: [segundo, notas agudas (12), notas graves (12)]; ev: trocas na ordem da cifra, com { ac, p } (p = parte)
const Sinc = (() => {
  const Mu = typeof Musica !== 'undefined' ? Musica : require('./musica.js');
  const PASSO = 0.2; // a música vira fatias de 0,2 s
  const norma = (v) => { const s = Math.hypot(...v) || 1; return v.map((x) => x / s); };
  function fatias(quadros) {
    const o = []; for (const [t, a, g] of quadros) { const k = Math.floor(t / PASSO), f = (o[k] ??= { n: 0, a: Array(12).fill(0), g: Array(12).fill(0) }); f.n++; const ma = Math.max(...a) || 1, mg = Math.max(...g) || 1; for (let i = 0; i < 12; i++) { f.a[i] += a[i] / ma; f.g[i] += g[i] / mg; } f.forca = Math.max(f.forca || 0, Math.max(...a)); }
    const top = Math.max(...o.filter(Boolean).map((f) => f.forca)); let ant = null;
    const r = Array.from(o, (f) => { if (!f || f.forca < top * 0.03) return f ? { mudo: true } : ant || { mudo: true }; const s = f.a.reduce((x, y) => x + y, 0) / 12, sg = f.g.reduce((x, y) => x + y, 0) / 12; return (ant = { a: norma(f.a.map((x) => x - s)), g: norma(f.g.map((x) => x - sg)) }); });
    return r;
  }
  const PESO = [1, 0.8, 0.8]; // tônica, terça, quinta
  const cacheM = {};
  function molde(ac) {
    const k = ac.raiz + ac.q; if (cacheM[k]) return cacheM[k];
    const tons = Mu.Q[ac.q][0], a = Array(12).fill(0), g = Array(12).fill(0);
    tons.forEach((t, i) => { a[(ac.raiz + t) % 12] = PESO[i] ?? 0.55; }); g[ac.raiz] = 1; g[(ac.raiz + tons[2]) % 12] = Math.max(0.35, g[(ac.raiz + tons[2]) % 12]);
    const m = (v) => { const s = v.reduce((x, y) => x + y, 0) / 12; return norma(v.map((x) => x - s)); }; return (cacheM[k] = { a: m(a), g: m(g) });
  }
  const casa = (f, m) => { if (f.mudo) return 0; let a = 0, g = 0; for (let i = 0; i < 12; i++) { a += f.a[i] * m.a[i]; g += f.g[i] * m.g[i]; } return a * 0.75 + g * 0.35; };
  // caminho mais provável: segue a ordem da cifra; pode voltar ao começo de uma parte (repetição) ou pular para outra
  function caminho(fs, ev, tom, { minimo = 3, troca = 0.5, salto = 4, solto = 0.12 } = {}) {
    const N = ev.length, T = fs.length, W = minimo, moldes = ev.map((e) => molde(Mu.transpoe(e.ac, tom))), chave = ev.map((e) => (e.ac.raiz + tom + 12) % 12 + e.ac.q);
    const E = N * W, FORA = E, FIM = E + 1, tot = E + 2; // cada troca dura pelo menos W fatias; antes de começar e depois de acabar há estados soltos
    let s = new Float64Array(tot).fill(-1e9), n; s[FORA] = 0; s[0] = 0; const volta = [];
    const entra = ev.map((e, i) => i === 0 || ev[i - 1].p !== e.p);
    for (let t = 0; t < T; t++) {
      n = new Float64Array(tot).fill(-1e9); const b = new Int32Array(tot).fill(-1), memo = {}; const em = (i) => memo[chave[i]] ??= casa(fs[t], moldes[i]);
      let bs = -1e9, bi = -1; for (let i = 0; i < N; i++) { const v = s[i * W + W - 1]; if (v > bs) { bs = v; bi = i * W + W - 1; } }
      for (let i = 0; i < N; i++) {
        const e = em(i), k = i * W;
        let v = i ? s[k - 1] - troca : s[FORA], de = i ? k - 1 : FORA;
        if (entra[i] && bs - salto > v) { v = bs - salto; de = bi; }
        if (i && s[FORA] - salto * 0.75 > v && entra[i]) { v = s[FORA] - salto * 0.75; de = FORA; }
        n[k] = v + e; b[k] = de;
        for (let w = 1; w < W; w++) { n[k + w] = s[k + w - 1] + e; b[k + w] = k + w - 1; }
        const f = k + W - 1; if (s[f] + e > n[f]) { n[f] = s[f] + e; b[f] = f; }
      }
      n[FORA] = s[FORA] + solto; b[FORA] = FORA; n[FIM] = Math.max(s[FIM], bs - 1) + solto; b[FIM] = s[FIM] >= bs - 1 ? FIM : bi; volta.push(b); s = n;
    }
    let e = s[FIM] > Math.max(...s.subarray(0, E)) ? FIM : 0; if (e !== FIM) for (let i = 0; i < E; i++) if (s[i] > s[e]) e = i;
    const pontos = s[e], cam = new Int32Array(T); for (let t = T - 1; t >= 0; t--) { cam[t] = e >= E ? (e === FIM ? -2 : -1) : Math.floor(e / W); const x = volta[t][e]; if (x < 0) break; e = x; }
    return { pontos, cam, moldes };
  }
  // segunda passada: agora com o compasso. Cada acorde dura perto de meio, um, dois… compassos
  function compasso(cam, ev) {
    const d = []; let a = 0; for (let k = 1; k <= cam.length; k++) if (cam[k] !== cam[a]) { if (cam[a] >= 0) d.push((k - a) * PASSO / (ev[cam[a]].bar || 1)); a = k; }
    if (d.length < 4) return null; let m = null; // o tamanho que mais explica as durações, contando metades e dobros
    for (let T = 1; T <= 4; T += 0.02) { let c = 0; for (const x of d) { const r = x / T, v = r < 0.75 ? 0.5 : Math.max(1, Math.round(r)); c += Math.max(0, 1 - Math.abs(x - v * T) / 0.35) * (v === 1 ? 1 : v === 2 ? 0.75 : 0.5); } if (!m || c > m.c) m = { T, c }; }
    return m.T;
  }
  function segmentos(fs, ev, tom, T, { salto = 3.2, livre = 5.5, solto = 0.12, rigor = 5 } = {}) {
    const N = ev.length, L = fs.length, chave = ev.map((e) => (e.ac.raiz + tom + 12) % 12 + e.ac.q), soma = {};
    ev.forEach((e, i) => { if (soma[chave[i]]) return; const m = molde(Mu.transpoe(e.ac, tom)), v = new Float64Array(L + 1); for (let t = 0; t < L; t++) v[t + 1] = v[t] + casa(fs[t], m); soma[chave[i]] = v; });
    const dmax = Math.min(L, Math.ceil(T * 4.4 / PASSO)), dmin = Math.max(2, Math.floor(T * 0.4 / PASSO)), custos = {}, custo = (bar) => custos[bar] ??= Array.from({ length: dmax + 1 }, (_, d) => { let m = 99; for (const [v, p] of [[bar, 0], [bar / 2, 0.7], [bar * 2, 0.6], [bar * 3, 1.2], [bar * 4, 1.2]]) { const x = Math.log(Math.max(0.1, d * PASSO) / (v * T)); m = Math.min(m, p + rigor * x * x * 4); } return m; });
    const v = Array.from({ length: N }, () => new Float64Array(L + 1).fill(-1e9)), de = Array.from({ length: N }, () => new Int32Array(L + 1)), dd = Array.from({ length: N }, () => new Int16Array(L + 1));
    const top = new Float64Array(L + 1).fill(-1e9), ti = new Int32Array(L + 1).fill(-1), entra = ev.map((e, i) => i === 0 || ev[i - 1].p !== e.p);
    for (let t = 0; t <= L; t++) {
      for (let i = 0; i < N; i++) {
        const c = custo(ev[i].bar || 1), so = soma[chave[i]]; let b = -1e9, bf = -1, bd = 0;
        for (let d = dmin; d <= Math.min(dmax, t); d++) {
          const a = t - d; let x = a * solto - (i ? entra[i] ? salto * 0.6 : livre : 0), f = -1; // começo: silêncio, fala ou introdução
          if (i && v[i - 1][a] > x) { x = v[i - 1][a]; f = i - 1; }
          if (ti[a] >= 0) { const y = top[a] - (entra[i] ? salto : livre); if (y > x) { x = y; f = ti[a]; } }
          x += so[t] - so[a] - c[d]; if (x > b) { b = x; bf = f; bd = d; }
        }
        v[i][t] = b; de[i][t] = bf; dd[i][t] = bd; if (b > top[t]) { top[t] = b; ti[t] = i; }
      }
    }
    let t = L, melhor = top[L]; for (let k = 0; k < L; k++) { const x = top[k] + (L - k) * solto - 1; if (x > melhor) { melhor = x; t = k; } }
    let i = ti[t]; const o = [], fim = t; while (i >= 0 && t > 0) { const a = t - dd[i][t], f = de[i][t]; o.push([a, i]); t = a; i = f; } o.reverse();
    return { o, fim, pontos: melhor };
  }
  // acerta cada troca na hora exata, com os quadros originais (mais finos que as fatias)
  function afia(t, quadros, ev, tom) {
    const q = quadros.map(([s, a, g]) => { const n = (v) => { const m = v.reduce((x, y) => x + y, 0) / 12; return norma([...v].map((x) => x - m)); }; return [s, { a: n(a), g: n(g) }]; });
    let p = 0; return t.map(([s, i], k) => {
      if (!k || t[k - 1][1] === i) return [s, i]; const A = molde(Mu.transpoe(ev[t[k - 1][1]].ac, tom)), B = molde(Mu.transpoe(ev[i].ac, tom)), j = 0.7;
      while (q[p] && q[p][0] < s - j) p++; const w = []; for (let x = p; q[x] && q[x][0] <= s + j; x++) w.push([q[x][0], casa(q[x][1], B) - casa(q[x][1], A)]); if (w.length < 6) return [s, i];
      let tot = w.reduce((x, y) => x + y[1], 0), m = -1e9, at = s; for (const [ts, d] of w) { const x = tot - Math.abs(ts - s) * 0.4; if (x > m) { m = x; at = ts; } tot -= 2 * d; } return [+at.toFixed(2), i];
    });
  }
  function alinha(quadros, ev, op = {}) {
    const fs = fatias(quadros), sons = op.tom != null ? [op.tom] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    const r = sons.map((tom) => ({ tom, ...caminho(fs, ev, tom, op) })).sort((a, b) => b.pontos - a.pontos), m = r[0], T = compasso(m.cam, ev);
    let t = [], fim = 0;
    if (T) { const s = [T, T / 2, T * 2].filter((x) => x > 0.9 && x < 4.2).map((x) => ({ x, ...segmentos(fs, ev, m.tom, x, op) })).sort((a, b) => b.pontos * (b.x === T ? 1.03 : 1) - a.pontos * (a.x === T ? 1.03 : 1))[0]; t = s.o.map(([a, i]) => [+(a * PASSO).toFixed(2), i]); fim = s.fim * PASSO; m.T = s.x; }
    else m.cam.forEach((i, k) => { if (i >= 0) { const u = t[t.length - 1]; if (!u || u[1] !== i) t.push([+(k * PASSO).toFixed(2), i]); fim = (k + 1) * PASSO; } });
    t = afia(t, quadros, ev, m.tom); let c = 0, q = 0, x = 0; // confiança: quanto cada fatia combina com o acorde escolhido
    fs.forEach((f, k) => { const s = (k + 0.5) * PASSO; while (t[x + 1] && t[x + 1][0] <= s) x++; if (t[x] && s >= t[x][0] && s < fim && !f.mudo) { c += casa(f, molde(Mu.transpoe(ev[t[x][1]].ac, m.tom))); q++; } });
    const saltos = t.filter(([, i], k) => k && i !== t[k - 1][1] + 1).length;
    return { tom: m.tom > 6 ? m.tom - 12 : m.tom, t, fim: +fim.toFixed(2), T: m.T || null, casa: q ? c / q : 0, folga: r[1] ? (m.pontos - r[1].pontos) / fs.length : 1, saltos };
  }
  // do som para os quadros: transformada de 4096 pontos a cada 0,09 s, com o som em 22 kHz
  function fft(re, im) {
    const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let L = 2; L <= n; L <<= 1) { const h = L >> 1, st = n / L; for (let i = 0; i < n; i += L) for (let k = 0; k < h; k++) { const c = COS[k * st], d = SEN[k * st], p = i + k, q = p + h, x = re[q] * c - im[q] * d, y = re[q] * d + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } }
  }
  const NF = 4096, COS = Float64Array.from({ length: NF / 2 }, (_, i) => Math.cos(-2 * Math.PI * i / NF)), SEN = Float64Array.from({ length: NF / 2 }, (_, i) => Math.sin(-2 * Math.PI * i / NF)), JAN = Float64Array.from({ length: NF }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / NF));
  async function ouve(canais, sr, avisa) { // canais: Float32Array por canal; devolve quadros
    const R = Math.max(1, Math.round(sr / 22050)), s2 = sr / R, n = Math.floor(canais[0].length / R), x = new Float32Array(n);
    for (let i = 0; i < n; i++) { let v = 0; for (const c of canais) for (let k = 0; k < R; k++) v += c[i * R + k]; x[i] = v / R / canais.length; }
    const faixa = []; for (let i = 1; i < NF / 2; i++) { const f = i * s2 / NF; if (f < 50 || f > 2000) continue; const m = 12 * Math.log2(f / 440) + 69; faixa.push([i, m, f < 260]); }
    const pos = [], res = [], som = []; let sx = 0, sy = 0; const passo = Math.round(s2 * 0.09), re = new Float64Array(NF), im = new Float64Array(NF);
    for (let a = 0; a + NF <= n; a += passo) {
      let e = 0; for (let i = 0; i < NF; i++) { re[i] = x[a + i] * JAN[i]; im[i] = 0; } for (let i = 0; i < NF; i += 4) e += x[a + i] ** 2; fft(re, im);
      const mag = faixa.map(([i]) => Math.sqrt(re[i] * re[i] + im[i] * im[i])); som.push(mag); pos.push((a + NF / 2) / s2);
      for (let k = 1; k < mag.length - 1; k++) if (!faixa[k][2] && mag[k] > mag[k - 1] && mag[k] > mag[k + 1]) { sx += mag[k] * Math.cos(2 * Math.PI * faixa[k][1]); sy += mag[k] * Math.sin(2 * Math.PI * faixa[k][1]); }
      if (avisa && som.length % 200 === 0) { avisa(a / n); await new Promise((r) => setTimeout(r)); }
    }
    const des = Math.atan2(sy, sx) / (2 * Math.PI); // gravação um pouco fora do lá 440
    const cai = faixa.map(([, m, g]) => { const k = Math.round(m - des); return [((k % 12) + 12) % 12, Math.exp(-((m - des - k) ** 2) / 0.08), g]; });
    som.forEach((mag, j) => { const a = Array(12).fill(0), g = Array(12).fill(0); mag.forEach((v, k) => { const [p, w, b] = cai[k]; (b ? g : a)[p] += Math.sqrt(v) * w; }); res.push([pos[j], a, g]); });
    res.desvio = des; return res;
  }
  // pista já pronta: poucos segundos de som dizem o tom e quantos segundos a gravação está à frente ou atrás
  function afina(quadros, linha, { soTom, centro = 0, raio = 1.6 } = {}) { // linha = [{ ini, fim, ac }]; hora real = ini + of
    const fs = fatias(quadros), ks = []; fs.forEach((f, k) => { if (!f.mudo) ks.push(k); }); const r = [], chaves = linha.map((e) => e.ac.raiz + e.ac.q);
    for (let tom = 0; tom < 12; tom++) {
      if (soTom != null && tom !== (soTom + 12) % 12) continue; const m = {}, no = {}; linha.forEach((e, j) => { if (no[chaves[j]]) return; m[chaves[j]] = molde(Mu.transpoe(e.ac, tom)); no[chaves[j]] = fs.map((f) => casa(f, m[chaves[j]])); });
      for (let of = centro - raio; of <= centro + raio + 0.01; of += 0.05) { let s = 0, n = 0, j = 0; for (const k of ks) { const x = (k + 0.5) * PASSO - of; while (linha[j + 1] && linha[j + 1].ini <= x) j++; if (x < linha[j].ini || x >= linha[j].fim) continue; s += no[chaves[j]][k]; n++; } if (n > 25) r.push({ tom, of: +of.toFixed(2), v: s / n - Math.abs(of - centro) * 0.004, n }); }
    }
    if (!r.length) return { ok: false }; r.sort((a, b) => b.v - a.v); const b = r[0], ot = r.find((x) => x.tom !== b.tom), lo = r.find((x) => x.tom === b.tom && Math.abs(x.of - b.of) >= 0.9), trocas = linha.filter((e, j) => j && e.ini < fs.length * PASSO && chaves[j] !== chaves[j - 1]).length;
    const perto = r.filter((x) => x.tom === b.tom && b.v - x.v < 0.006).map((x) => x.of), of = (Math.min(...perto) + Math.max(...perto)) / 2; // topo largo: fica no meio
    return { tom: b.tom > 6 ? b.tom - 12 : b.tom, of: +of.toFixed(2), v: b.v, dt: b.v - (ot?.v ?? 0), dl: b.v - (lo?.v ?? 0), ok: trocas >= 3 && b.v > 0.24 && (!ot || b.v - ot.v > (b.tom ? 0.08 : 0.045)) && b.v - (lo?.v ?? (soTom != null ? b.v - 1 : 0)) > 0.03 && Math.abs(b.of - centro) < raio - 0.05 && Math.max(...perto) - Math.min(...perto) < 0.7 };
  }
  return { ouve, afina, fatias, molde, casa, caminho, segmentos, alinha, PASSO };
})();
if (typeof module !== 'undefined') module.exports = Sinc;
