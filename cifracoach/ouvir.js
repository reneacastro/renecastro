// Bastidores: ouve o vídeo oficial pela própria aba (o Chrome pede licença), tira só a força das 12 notas e manda cifrado para o Mac do René.
// Só quem administra grava (regra do banco). O julgamento é no Mac: bin/cifracoach-ouvidas.mjs. A fila (ouvir-fila.json) não leva acorde nem letra.
const Ouvir = (() => {
  // cada quadro vira 28 bytes: tempo em centésimos desde o começo do trecho (2), força (2), 12 notas agudas e 12 graves
  function empacota(P) { const n = P.reduce((a, F) => a + 8 + F.length * 28, 1), b = new Uint8Array(n), d = new DataView(b.buffer); let p = 0; b[p++] = P.length; for (const F of P) { const t0 = F[0]?.[0] || 0; d.setUint32(p, Math.max(0, Math.round(t0 * 100))); d.setUint32(p + 4, F.length); p += 8; for (const [t, a, g] of F) { const ma = Math.max(...a, 1e-9), mg = Math.max(...g, 1e-9); d.setUint16(p, Math.max(0, Math.min(65535, Math.round((t - t0) * 100)))); d.setUint16(p + 2, Math.min(65535, Math.round(ma * 1000))); for (let i = 0; i < 12; i++) { b[p + 4 + i] = Math.round(a[i] / ma * 255); b[p + 16 + i] = Math.round(g[i] / mg * 255); } p += 28; } } return b; }
  function abre(b) { const d = new DataView(b.buffer, b.byteOffset, b.length), P = []; let p = 1; for (let k = 0; k < b[0]; k++) { const t0 = d.getUint32(p) / 100, n = d.getUint32(p + 4), F = []; p += 8; for (let j = 0; j < n; j++, p += 28) { const f = d.getUint16(p + 2) / 1000; F.push([t0 + d.getUint16(p) / 100, Array.from(b.subarray(p + 4, p + 16), (x) => x / 255 * f), Array.from(b.subarray(p + 16, p + 28), (x) => x / 255)]); } P.push(F); } return P; }
  const pontos = (x) => [0, 0.22, 0.45, 0.68, 0.88].map((f) => Math.max(0, Math.min(x.i - 1.5 + (x.z - x.i) * f, x.z - 26)));
  return { empacota, abre, pontos };
})();
if (typeof module !== 'undefined') module.exports = Ouvir; else (async () => {
  const $ = (s) => document.querySelector(s), W = (m) => new Promise((r) => setTimeout(r, m)), diz = (t) => { $('#p').textContent = t; }, botao = (t, f) => { const b = $('#b'); b.hidden = !t; b.disabled = false; b.textContent = t || ''; b.onclick = f; };
  let pl, ctx, an, est = -1, er = 0, fila = [];
  if (!navigator.mediaDevices?.getDisplayMedia || /Mobi|Android/.test(navigator.userAgent) || !window.chrome) return diz('Abra esta página no Chrome de um computador. No celular o navegador não deixa ouvir a própria aba.');
  const b64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  function quadro() { const m = new Float32Array(4096), a = Array(12).fill(0), g = Array(12).fill(0), p = ctx.sampleRate / 8192; an.getFloatFrequencyData(m); for (let i = Math.ceil(50 / p); i * p < 2000; i++) { const f = i * p, n = 12 * Math.log2(f / 440) + 69, k = Math.round(n); (f < 260 ? g : a)[k % 12] += 10 ** (m[i] / 40) * Math.exp(-((n - k) ** 2) / 0.08); } return [a, g]; }
  async function trecho(de, seg) { const F = []; pl.seekTo(de, true); pl.playVideo(); let t0 = performance.now(); while (est !== 1 && performance.now() - t0 < 9000 && !er) await W(80); if (est !== 1) return F; await W(400); t0 = performance.now(); let ult = -1, base = 0; while (performance.now() - t0 < seg * 1000 && !er) { const c = pl.getCurrentTime(), n = performance.now() / 1000; if (c !== ult) { const b = c - n; base = ult < 0 || Math.abs(b - base) > 0.4 ? b : base + (b - base) * 0.2; ult = c; } if (est === 1) F.push([base + n - 0.09, ...quadro()]); await W(85); } return F; }
  async function uma(x) { er = 0; est = -1; pl.loadVideoById(x.v); for (let i = 0; i < 60 && !er && !(pl.getVideoData()?.video_id === x.v && pl.getDuration() > 0); i++) await W(200); if (er) return { m: 'vídeo fora do ar' }; if (Math.abs(pl.getDuration() - x.d) > 3.5) return { m: 'outra gravação' }; const P = []; for (const de of Ouvir.pontos(x)) P.push(await trecho(de, 26)); return P.filter((F) => F.length > 150).length >= 4 ? { P } : { m: 'pouco som' }; }
  async function comeca() {
    let s; try { s = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: true }, preferCurrentTab: true, selfBrowserSurface: 'include' }); } catch { return diz('Para ouvir, o Chrome precisa da sua licença. Aperte de novo e escolha esta guia.'); }
    if (!s.getAudioTracks().length) { s.getTracks().forEach((t) => t.stop()); return diz('Faltou o som. Aperte de novo e ligue a opção de compartilhar o áudio da guia.'); }
    botao(''); $('#v').hidden = false; let fim = ''; s.getTracks()[0].onended = () => { fim ||= 'Você parou o compartilhamento. O que já foi ouvido está guardado. Para seguir, recarregue a página.'; };
    try {
      ctx = new AudioContext(); await ctx.resume(); an = ctx.createAnalyser(); an.fftSize = 8192; an.smoothingTimeConstant = 0; ctx.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(an); const trava = () => navigator.wakeLock?.request('screen').catch(() => {}); trava(); document.addEventListener('visibilitychange', () => { if (!document.hidden) trava(); });
      await new Promise((ok, no) => { window.onYouTubeIframeAPIReady = ok; const e = document.createElement('script'); e.src = 'https://www.youtube.com/iframe_api'; e.onerror = no; document.head.append(e); });
      await new Promise((ok) => (pl = new YT.Player('pl', { width: 640, height: 360, playerVars: { playsinline: 1, origin: location.origin }, host: 'https://www.youtube-nocookie.com', events: { onReady: ok, onStateChange: (e) => (est = e.data), onError: (e) => (er = e.data) } })));
      let ok = 0, seg = 0; while (fila.length && !fim) {
        const x = fila[0], h = Math.ceil(fila.length * 2.6); diz(`Ouvindo ${x.t}. ${fila.length === 1 ? 'É a última' : `Faltam ${fila.length}, cerca de ${h > 90 ? Math.round(h / 60) + ' horas' : h + ' minutos'}`}. Deixe esta janela aberta. Pode parar quando quiser: o que já foi ouvido fica guardado.`);
        const r = await uma(x); if (fim) break; const li = document.createElement('li'); li.className = r.P ? '' : 'nao'; li.textContent = x.t + (r.P ? ': ouvida' : ': ' + r.m); $('#l').prepend(li);
        if (r.P) { seg = 0; ok++; const c = await Avisos.cifra({ v: x.v, q: b64(Ouvir.empacota(r.P)) }); for (let k = 0; ; k++) { try { await Conta.pede('medidas/' + x.v, 'PUT', { c, em: { '.sv': 'timestamp' } }); break; } catch (e) { if (k > 20) throw Error('não consegui guardar. Confira a internet'); diz('Sem internet. Tentando guardar de novo…'); await W(15000); } } } else if (r.m === 'pouco som' && ++seg >= 3) fim = 'Parei: o YouTube não deixou ouvir as últimas três. O que já foi ouvido está guardado. Tente de novo mais tarde.';
        fila.shift();
      }
      pl.stopVideo(); s.getTracks().forEach((t) => t.stop()); diz(fim || `Pronto: ${ok} ${ok === 1 ? 'música ouvida' : 'músicas ouvidas'}. Pode fechar e avisar na conversa.`);
    } catch (e) { s.getTracks().forEach((t) => t.stop()); diz('Parou: ' + (e.message || 'algo falhou') + '. O que já foi ouvido está guardado. Recarregue a página para seguir.'); }
  }
  async function prepara() {
    if (!Conta.eu) { diz('Entre com a conta que cuida do app.'); return botao('Entrar com Google', async () => { try { await Conta.entra('google'); prepara(); } catch (e) { const t = Conta.erro(e); if (t) diz(t); } }); }
    botao(''); diz('Conferindo o que falta ouvir…'); if (!await Conta.pede('fichas', 'GET', null, '&shallow=true').then(() => 1, () => 0)) return diz('Esta página é só para quem cuida do app.');
    const [f, ja] = await Promise.all([fetch('ouvir-fila.json', { cache: 'no-store' }).then((r) => r.json()), Conta.pede('medidas', 'GET', null, '&shallow=true')]); fila = f.filter((x) => !ja?.[x.v]); if (!fila.length) return diz('Tudo ouvido. Pode avisar na conversa.');
    diz(`${fila.length} músicas para ouvir. O Chrome vai pedir para compartilhar esta guia: aceite e deixe o áudio da guia ligado. Depois é só deixar o computador aberto e ligado na tomada, sem som.`); botao('Começar', comeca);
  }
  try { await Conta.prepara(); await prepara(); } catch { diz('Sem conexão agora. Recarregue a página.'); }
})();
