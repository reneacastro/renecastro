// Toque novo pelo "tec" da palheta: compara os agudos de agora com os de 30 ms atrás. Vale mesmo com as cordas ainda soando, e não depende do volume.
const Escuta = (() => {
  function novo({ k = 1.4, piso = 2.5, sobe = 1.35 } = {}) {
    const ant = [], hist = []; let forte = 0, ult = -1, tAnt = 0, base = 0, forca = 0;
    return {
      forca: () => forca, // quanto o último toque soou; cresce por uns 60 ms depois do aviso
      // t em segundos; mag: espectro (amplitude) de uma janela curta; hzCasa: largura de cada casa; nivel: volume; limiar: barulho do lugar
      quadro(t, mag, hzCasa, nivel, limiar) {
        const a = Math.round(900 / hzCasa), b = Math.min(mag.length, Math.round(9000 / hzCasa)); let p = 0; for (let i = a; i < b; i++) p = Math.max(p, mag[i]);
        forte = Math.max(p, forte * Math.exp(-(t - tAnt) / 1.5), 2e-5); tAnt = t; const m = new Float32Array(b - a); let g = 0; for (let i = a; i < b; i++) { m[i - a] = Math.log1p(30 * mag[i] / forte); g += mag[i]; }
        let r = null; for (const x of ant) if (t - x.t > 0.024) r = x; ant.push({ t, m, g }); while (ant.length > 8) ant.shift(); if (!r) return false; if (t - ult < 0.06) forca = Math.max(forca, g - base);
        let f = 0; for (let i = 0; i < m.length; i++) f += Math.max(0, m[i] - r.m[i]); f = f / m.length * 100;
        const o = [...hist].sort((x, y) => x - y), med = o.length > 9 ? o[o.length >> 1] : Infinity; hist.push(f); if (hist.length > 40) hist.shift();
        if (nivel > limiar && f > med * k + piso && g > r.g * sobe && t - ult > 0.07) { ult = t; base = r.g; forca = g - base; return true; } return false;
      },
    };
  }
  // ligado direto num microfone: devolve uma função que diz, a cada quadro da tela, se saiu um toque novo
  function liga(ctx, fonte) {
    const a = ctx.createAnalyser(); a.fftSize = 1024; a.smoothingTimeConstant = 0; fonte.connect(a); const m = new Float32Array(a.frequencyBinCount), o = new Float32Array(1024), e = novo(); let ruido = 0.004;
    return (t = ctx.currentTime) => { a.getFloatFrequencyData(m); a.getFloatTimeDomainData(o); let s = 0; for (const x of o) s += x * x; const n = Math.sqrt(s / 1024); ruido = n < ruido ? ruido + (n - ruido) * 0.2 : Math.min(0.01, ruido * 1.0008); for (let i = 0; i < m.length; i++) m[i] = 10 ** (Math.max(-200, m[i]) / 20); return { novo: e.quadro(t, m, ctx.sampleRate / 1024, n, Math.max(0.001, ruido * 1.3)), n, forca: e.forca() }; };
  }
  return { novo, liga };
})();
if (typeof module !== 'undefined') module.exports = Escuta;
