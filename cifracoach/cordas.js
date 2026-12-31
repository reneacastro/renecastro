// Desenho do afinador: as quatro cordas na mão do banjo (balançam com o som que entra) e o visor.
const Cordas = (() => {
  // medidas na foto cabeca2.webp (752 x 1002), que não tem corda desenhada: a única corda é esta aqui
  const W = 752, H = 1002, FIOS = [[265, 604, 262.2, 261.6, 259.7], [267, 290, 317, 318.1, 316.5], [482, 290, 433, 432.8, 434.2], [486, 604, 488.8, 489.3, 490.9]], GROSSO = [4.2, 3.6, 3.2, 2.8], PEST = 850, SOB = 887;
  const LIMA = '#C8F169', SOL = '#FFC94D', ROSA = '#FF7BAC', cor = (c, dentro) => dentro ? LIMA : Math.abs(c) < 20 ? SOL : ROSA;
  const calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  function tela(el) { const r = Math.min(3, devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight; if (!w) return null; if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) { el.width = Math.round(w * r); el.height = Math.round(h * r); } const x = el.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); return [x, w, h]; }
  // o desenho de uma corda dedilhada: a onda principal e duas menores, que somem antes
  const onda = (u, f, a) => Math.sin(Math.PI * u) * Math.cos(f) + a * 0.4 * Math.sin(2 * Math.PI * u) * Math.cos(2 * f + 0.6) + a * a * 0.22 * Math.sin(3 * Math.PI * u) * Math.cos(3 * f + 1.4);
  function caminho(x, i, amp, f, a) {
    const [x0, y0, xp, xs, xb] = FIOS[i]; x.beginPath(); x.moveTo(x0, y0);
    for (let k = 1; k <= 26; k++) { const u = k / 26; x.lineTo(x0 + (xp - x0) * u + amp * onda(u, f, a), y0 + (PEST - y0) * u); }
    x.lineTo(xs, SOB); for (let k = 1; k <= 8; k++) { const u = k / 8; x.lineTo(xs + (xb - xs) * u + amp * onda(u * 0.4, f, a), SOB + (H - SOB) * u); }
  }
  // e: { amp[4] de 0 a 1, fase[4], cor[4] ou nada, brilho[4] }
  function mao(el, e, espelho) {
    const t = tela(el); if (!t) return; const [x, w] = t, k = w / W; if (espelho) { x.translate(w, 0); x.scale(-1, 1); } x.scale(k, k); x.lineCap = x.lineJoin = 'round'; const quieto = calmo();
    for (let i = 0; i < 4; i++) {
      const a = e.amp[i], amp = quieto ? 0 : 32 * a, f = e.fase[i], c = e.cor[i], g = GROSSO[i], linha = (cor, larg, alfa, fase = f, am = amp) => { x.strokeStyle = cor; x.lineWidth = larg; x.globalAlpha = alfa; caminho(x, i, am, fase, a); x.stroke(); };
      x.save(); x.translate(espelho ? -5 : 5, 5); linha('#000', g + 1, 0.35); x.restore();
      if (c) { linha(c, g + 22, 0.1 + 0.16 * e.brilho[i]); linha(c, g + 10, 0.16 + 0.24 * e.brilho[i]); }
      if (amp > 1) for (let q = 5; q; q--) linha(c || '#F4F1EA', g * 0.8, 0.45 * (1 - q / 6), f - q * 0.42); // rastro do movimento
      linha(c || '#B9B4AD', g, 1); linha(c ? '#FFFDF2' : '#F6F3EE', g * 0.36, c ? 0.85 : 0.9);
    }
    x.globalAlpha = 1;
  }
  // visor: perto do meio a régua é aumentada, para ver o último ajuste
  const lugar = (v) => Math.sign(v) * Math.min(1, Math.abs(v) / 50) ** 0.6;
  function visor(el, { c, dentro, vivo, t, tr, nivel, festa }) {
    const q = tela(el); if (!q) return; const [x, w, h] = q, m = w / 2, X = (v) => m + lugar(v) * (m - 34), y0 = 44, F = Afina.DENTRO, VE = 4000, Y = (z) => y0 + (t - z) / VE * (h - y0);
    for (const v of [5, 10, 20, 30, 40, 50]) for (const s of [-1, 1]) { x.fillStyle = v % 10 ? '#24282C' : '#30353A'; x.fillRect(X(v * s) - 0.75, 0, 1.5, h); }
    const larg = X(F) - X(-F), b = x.createLinearGradient(0, 0, 0, h); b.addColorStop(0, dentro ? '#C8F16977' : '#C8F1692E'); b.addColorStop(1, dentro ? '#C8F16922' : '#C8F16910'); x.fillStyle = b; x.fillRect(X(-F), 0, larg, h);
    x.fillStyle = LIMA; x.globalAlpha = 0.8; for (let y = 6; y < h; y += 12) x.fillRect(m - 1, y, 2, 6); x.globalAlpha = 1;
    while (tr.length && t - tr[0][0] > VE) tr.shift();
    x.lineCap = x.lineJoin = 'round';
    for (const [lw, al] of [[13, 0.16], [4.5, 1]]) for (let k = 1; k < tr.length; k++) { const [a, u] = tr[k - 1], [z, v, d] = tr[k]; if (u == null || v == null || z - a > 150) continue; x.globalAlpha = al * Math.max(0, 1 - (t - z) / (VE + 200)); x.strokeStyle = cor(v, d); x.lineWidth = lw; x.beginPath(); x.moveTo(X(u), Y(a)); x.lineTo(X(v), Y(z)); x.stroke(); }
    x.globalAlpha = 1; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 14px Archivo, system-ui, sans-serif'; x.fillStyle = '#C9CDD1'; x.fillText('grave', 36, h - 14); x.fillText('aguda', w - 36, h - 14);
    const cx = c == null ? m : X(c), k = c == null ? '#59616A' : cor(c, dentro), quieto = calmo();
    if (festa != null && festa < 900 && !quieto) for (const at of [0, 160, 320]) { const u = (festa - at) / 580; if (u <= 0 || u >= 1) continue; x.globalAlpha = 1 - u; x.strokeStyle = LIMA; x.lineWidth = 4 * (1 - u) + 1; x.beginPath(); x.arc(m, y0, 28 + 90 * u, 0, 7); x.stroke(); }
    x.globalAlpha = vivo ? 0.2 : 0; x.fillStyle = k; x.beginPath(); x.arc(cx, y0, 30 + (quieto ? 3 : 12 * nivel), 0, 7); x.fill();
    x.globalAlpha = c == null || vivo ? 1 : 0.55; x.beginPath(); x.arc(cx, y0, 28, 0, 7); x.fill(); x.fillStyle = c == null ? '#FFF8EC' : '#16181A'; x.font = '900 21px Archivo, system-ui, sans-serif'; x.fillText(c == null ? '♪' : dentro ? '✓' : (c > 0 ? '+' : '−') + Math.min(99, Math.max(1, Math.round(Math.abs(c)))), cx, y0 + 1); x.globalAlpha = 1;
  }
  return { mao, visor, cor };
})();
