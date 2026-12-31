// Afinador: acha a nota com precisão de centésimos de semitom e firma a leitura. Contas sem tela, com teste.
const Afina = (() => {
  const M = typeof Musica !== 'undefined' ? Musica : require('./musica.js'), N = 4096, H = 2048, janela = new Float32Array(N).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
  const DENTRO = 3, FORA = 6, SEGURA = 450, LARGA = 400; // centésimos: entra no verde com 3, só sai com 6 (não fica piscando); 0,45 s no ponto, somando dedilhadas, porque corda de banjo apaga rápido; perde o verde só depois de 0,4 s longe
  const parte = (x, de, f, sr) => { let a = 0, b = 0; const w = 2 * Math.PI * f / sr, cw = Math.cos(w), sw = Math.sin(w); let c = 1, s = 0; for (let i = 0; i < N; i++) { const v = x[de + i] * janela[i]; a += v * c; b -= v * s; const k = c * cw - s * sw; s = s * cw + c * sw; c = k; } return [a, b]; };
  const forca = (x, f, sr) => Math.hypot(...parte(x, x.length - N, f, sr));
  // compara a fase da mesma nota em dois momentos: o quanto ela andou diz a frequência exata
  function fina(x, sr, f0) {
    const de = x.length - N, ps = [1, 2, 3].map((h) => { const f = h * f0, [a, b] = parte(x, de - H, f, sr), [c, d] = parte(x, de, f, sr); let g = Math.atan2(d, c) - Math.atan2(b, a) - 2 * Math.PI * f * H / sr; g -= 2 * Math.PI * Math.round(g / (2 * Math.PI)); return { f: (f + g * sr / (2 * Math.PI * H)) / h, v: Math.hypot(c, d) }; });
    const max = Math.max(...ps.map((p) => p.v)); return ps.find((p) => p.v > 0.12 * max).f; // a nota fundamental manda; harmônicos de corda são um pouco mais agudos
  }
  function mede(x, sr) {
    let f = M.altura(x.subarray(x.length - N), sr); if (!f) return null;
    if (f > 400 && f / 2 > 200) { const v = forca(x, f, sr); if (forca(x, f / 2, sr) + forca(x, f * 1.5, sr) > 0.55 * v) f /= 2; } // ré grave com o harmônico forte não vira ré agudo
    const p = [1, 2, 3].map((h) => forca(x, h * f, sr)), h = p[1] > p[2] ? 2 : 3; if (p[0] + p[2] < 0.55 * p[1]) f *= 2; else if (p[0] < 0.06 * p[h - 1]) f *= h; // duas cordas juntas parecem uma nota grave que não existe: fica a mais forte
    const g = fina(x, sr, f); return Math.abs(1200 * Math.log2(g / f)) < 60 ? g : f;
  }
  function novo() {
    let hs = [], ult = 0, i = null, c = null, dentro = false, certo = 0, longe = 0, atq = -1e9, ant = 0, tAnt = 0, estr = 0, eq = null, pal = null, dona = null;
    const zera = () => { hs = []; c = null; i = null; dentro = false; longe = 0; estr = 0; };
    // t em ms; x = últimos 8192 pontos do som; alvo = corda escolhida (ou nada, para descobrir sozinho)
    return { zera, passo(t, x, sr, alvo) {
      let e = 0; for (let k = x.length - 1024; k < x.length; k++) e += x[k] * x[k]; const nv = Math.sqrt(e / 1024), toque = nv > 0.0008 && nv > ant * 1.8; ant = Math.max(nv, ant * Math.exp(-(t - tAnt) / 120)); const dt = Math.min(100, t - tAnt || 16); tAnt = t;
      if (toque) { atq = t; pal = null; }
      if (pal == null && t - atq > 55 && t - atq < 200) { const p = M.altura(x.subarray(x.length - 2600), sr); if (p) pal = M.cordaPerto(p); } // logo depois do toque já dá para saber qual corda balança
      const f = t - atq > 130 ? mede(x, sr) : null; // no estalo da palheta a corda ainda não tem nota certa
      if (f) {
        const fora = hs.length && Math.abs(1200 * Math.log2(f / hs[hs.length - 1][1])) > 70;
        if (fora) { if (eq && Math.abs(1200 * Math.log2(f / eq)) < 40) estr++; else estr = 1; eq = f; if (estr > 3) { hs = []; c = null; dentro = false; longe = 0; } } else estr = 0; // salto que se repete = outra corda; um só = ruído
        if (!fora || !hs.length) { hs.push([t, f]); ult = t; while (hs.length > 3 && t - hs[0][0] > 350) hs.shift(); }
      } else if (t - ult > 1300) zera();
      if (hs.length > 3 && f) {
        const med = hs.map((h) => h[1]).sort((a, b) => a - b)[hs.length >> 1], j = alvo ?? M.cordaPerto(med), v = M.cents(med, M.CORDAS[j]); if (j !== i) { i = j; c = null; dentro = false; longe = 0; } if (j !== dona) { dona = j; certo = 0; }
        if (c == null) c = v; else c += (v - c) * (1 - Math.exp(-dt / (Math.abs(v - c) > 8 ? 60 : 160))); // longe: corre; perto: calmo
        const a = Math.abs(c); dentro = a <= (dentro ? FORA : DENTRO); if (a <= DENTRO + 1) certo += dt; else if (a > FORA) certo = 0; longe = a > 12 ? longe + dt : 0;
      }
      const vivo = t - ult < 250;
      return { i: c == null ? null : i, c, dentro: c != null && dentro, firme: c != null && dentro && certo > SEGURA, saiu: longe > LARGA, vivo, toque, nivel: nv, palpite: alvo ?? (vivo && t - atq > 200 ? i : t - atq < 700 ? pal : null) };
    } };
  }
  return { novo, mede, fina, DENTRO, FORA };
})();
if (typeof module !== 'undefined') module.exports = Afina;
