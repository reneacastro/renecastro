// Pista: as notas descem pelas quatro cordas e caem no braço, que fica logo abaixo da linha.
// linha: [{ ini, fim, pos }] em segundos da música; marcas: [{ t, sobe }] = batidas entre as trocas.
const Pista = (() => {
  const COR = { 0: '#FFF8EC', 1: '#FFC94D', 2: '#FF8A65', 3: '#8AB8FF', 4: '#FFFFFF' };
  const FONTE = (n, p = 800) => `${p} ${n}px Archivo, system-ui, sans-serif`;
  const quando = (linha, t) => { let a = 0, b = linha.length - 1, k = -1; while (a <= b) { const m = (a + b) >> 1; if (linha[m].ini <= t) { k = m; a = m + 1; } else b = m - 1; } return k; };
  function desenha(c, o) {
    const { w, h, t, linha, marcas = [], olha = 4, canhoto, acertos = {}, calmo } = o, k = quando(linha, t), at = linha[k], px = linha[k + 1];
    c.clearRect(0, 0, w, h); if (!linha.length) return k;
    const usa = [at, px].filter(Boolean).map((e) => e.pos), casas = usa.flatMap((p) => p.f.filter(Boolean)), max = Math.max(4, ...casas), base = max <= 4 ? 0 : Math.max(0, Math.min(...casas) - 1), n = Math.max(4, max - base);
    const hb = Math.max(118, Math.min(230, h * 0.4)), yl = h - hb, meio = w / 2, larg = Math.min(w - 52, 400), passo = larg / 3.84, R = Math.min(25, passo * 0.27, hb / n * 0.46);
    const cx = (i) => meio + (canhoto ? 1.5 - i : i - 1.5) * passo; // corda 4 à esquerda, corda 1 à direita, como o banjo em pé
    const FUGA = 1.15, topo = 1 / (1 + FUGA), lugar = (d) => { const z = d / olha, s = 1 / (1 + Math.max(-0.12, z) * FUGA); return { s, y: yl - (1 - s) / (1 - topo) * (yl - 4) }; };
    const X = (i, s) => meio + (cx(i) - meio) * s;
    // fundo da pista
    c.fillStyle = '#16181A'; c.beginPath(); c.moveTo(X(0, 1) - passo * 0.5 * (canhoto ? -1 : 1), yl); c.lineTo(X(3, 1) + passo * 0.5 * (canhoto ? -1 : 1), yl); c.lineTo(meio + (X(3, topo) - meio) * 1.33, 0); c.lineTo(meio + (X(0, topo) - meio) * 1.33, 0); c.fill();
    c.strokeStyle = '#4A5057'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(X(i, 1), yl); c.lineTo(X(i, topo), 0); c.stroke(); }
    // batidas entre as trocas
    // acordes, do mais longe para o mais perto
    let fim = Math.max(0, k); while (linha[fim + 1] && linha[fim + 1].ini - t < olha) fim++;
    for (let q = fim; q >= Math.max(0, k); q--) { // rastro: segure até a próxima troca
      const e = linha[q], d1 = Math.min(olha, e.fim - t); if (d1 <= 0) continue; const a = lugar(Math.max(0, e.ini - t)), b = lugar(d1), l = R * 0.42;
      for (let i = 0; i < 4; i++) { c.globalAlpha = q === k ? 0.4 : 0.2; c.fillStyle = q === k && acertos[q] ? '#C8F169' : COR[e.pos.d[i]]; c.beginPath(); c.moveTo(X(i, a.s) - l * a.s, a.y); c.lineTo(X(i, a.s) + l * a.s, a.y); c.lineTo(X(i, b.s) + l * b.s, b.y); c.lineTo(X(i, b.s) - l * b.s, b.y); c.fill(); }
    }
    for (let q = marcas.length - 1; q >= 0; q--) { // batidas: a mesma posição, de novo
      const d = marcas[q].t - t, e = linha[quando(linha, marcas[q].t)]; if (d < 0 || d > olha || !e) continue; const { s, y } = lugar(d); c.globalAlpha = Math.min(1, (olha - d) / 0.5);
      c.strokeStyle = '#8B9299'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(X(0, s), y); c.lineTo(X(3, s), y); c.stroke(); for (let i = 0; i < 4; i++) { c.fillStyle = COR[e.pos.d[i]]; c.beginPath(); c.arc(X(i, s), y, R * 0.42 * s, 0, 7); c.fill(); }
    }
    for (let q = fim; q >= Math.max(0, k); q--) {
      const e = linha[q], d0 = e.ini - t; if (d0 < 0) continue; const { s, y } = lugar(d0), r = R * s; c.globalAlpha = Math.min(1, (olha - d0) / 0.5);
      c.strokeStyle = '#FFF8EC'; c.lineWidth = 5 * s; c.beginPath(); c.moveTo(X(0, s), y); c.lineTo(X(3, s), y); c.stroke();
      for (let i = 0; i < 4; i++) bola(c, X(i, s), y, r, e.pos.d[i]);
      const ant = linha[q - 1]; if (!ant || ant.pos.id !== e.pos.id) { c.font = FONTE(Math.max(15, 23 * s)); const tw = c.measureText(e.pos.nome).width + 24 * s, th = Math.max(22, 32 * s), ty = y - r - th - 3; if (ty > -th) { c.fillStyle = '#FF7BAC'; c.beginPath(); c.roundRect(meio - tw / 2, ty, tw, th, th / 2); c.fill(); c.fillStyle = '#16181A'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e.pos.nome, meio, ty + th / 2 + 1); } }
    }
    c.globalAlpha = 1;
    // braço: a pista cai aqui
    const bx = cx(canhoto ? 3 : 0) - passo * 0.42, bw = passo * 3.84, hc = (hb - 10) / n; const mad = c.createLinearGradient(bx, 0, bx + bw, 0); mad.addColorStop(0, '#35190F'); mad.addColorStop(0.45, '#5A3020'); mad.addColorStop(1, '#2E150C'); c.fillStyle = mad; c.beginPath(); c.roundRect(bx, yl, bw, hb - 6, [0, 0, 14, 14]); c.fill();
    c.fillStyle = '#C9B79A'; for (let q = 1; q < n; q++) c.fillRect(bx, yl + hc * q - 1.5, bw, 3);
    c.fillStyle = '#C9CDD1'; c.font = FONTE(13, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; for (let q = 0; q < n; q++) c.fillText(base + q + 1, canhoto ? bx + bw + 13 : bx - 13, yl + hc * (q + 0.5));
    for (let i = 0; i < 4; i++) { c.strokeStyle = '#E9E3D6'; c.lineWidth = 3.4 - i * 0.5; c.beginPath(); c.moveTo(cx(i), yl); c.lineTo(cx(i), h - 6); c.stroke(); }
    const poe = (p, vai) => { if (!p) return; if (p.pestana && !vai) { const l = p.d.map((d, i) => d === 1 ? cx(i) : null).filter((x) => x !== null), y = yl + hc * (p.f[p.d.indexOf(1)] - base - 0.45); c.strokeStyle = COR[1]; c.lineWidth = R * 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(Math.min(...l), y); c.lineTo(Math.max(...l), y); c.stroke(); c.lineCap = 'butt'; }
      p.d.forEach((d, i) => { if (!d) return; const x = cx(i), y = yl + hc * (p.f[i] - base - 0.45); if (vai) { if (at && at.pos.d[i] === d && at.pos.f[i] === p.f[i]) return; c.setLineDash([5, 4]); c.strokeStyle = COR[d]; c.lineWidth = 3; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = COR[d]; c.font = FONTE(R); c.fillText(d, x, y + 1); } else bola(c, x, y, R, d); }); };
    const falta = px ? px.ini - t : 9; if (px && px.pos.id !== at?.pos.id && falta < 1.6 || k < 0) poe(px?.pos, true); poe(at?.pos);
    // linha de tocar, com brilho na hora certa
    const desde = at ? t - at.ini : 9, brilho = calmo ? 0 : Math.max(0, 1 - desde / 0.35); c.strokeStyle = acertos[k] ? '#C8F169' : '#FF7BAC'; c.lineWidth = 6 + brilho * 6; c.beginPath(); c.moveTo(bx, yl); c.lineTo(bx + bw, yl); c.stroke();
    if (brilho) for (let i = 0; i < 4; i++) { c.globalAlpha = brilho; c.strokeStyle = acertos[k] ? '#C8F169' : '#FFF8EC'; c.lineWidth = 4; c.beginPath(); c.arc(cx(i), yl, R * (1 + (1 - brilho) * 0.9), 0, 7); c.stroke(); c.globalAlpha = 1; }
    return k;
  }
  function bola(c, x, y, r, d) { // dedo com cor e número; corda solta é um anel
    c.beginPath(); c.arc(x, y, r, 0, 7); if (!d) { c.fillStyle = '#16181A'; c.fill(); c.strokeStyle = COR[0]; c.lineWidth = Math.max(2, r * 0.2); c.stroke(); return; }
    c.fillStyle = COR[d]; c.fill(); c.fillStyle = '#16181A'; c.font = FONTE(r * 1.15); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(d, x, y + r * 0.06);
  }
  return { desenha, quando };
})();
if (typeof module !== 'undefined') module.exports = Pista;
