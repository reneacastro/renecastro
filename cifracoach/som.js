// Som: banjo sintético, base de samba e microfone.
const Som = (() => {
  let ctx, saida, fluxo, fonte, an, mag, onda, pre = {}, caladoAte = 0;
  function abre() {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); saida = ctx.createDynamicsCompressor(); saida.connect(ctx.destination); }
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  }
  function corda(midi) { // Karplus-Strong com decaimento curto, de banjo
    if (pre[midi]) return pre[midi];
    const sr = ctx.sampleRate, n = Math.floor(sr * 1.4), b = ctx.createBuffer(1, n, sr), y = b.getChannelData(0);
    const T = sr / Musica.hz(midi) - 0.5, L = Math.floor(T), f = T - L;
    for (let i = 0; i < n; i++) {
      const x = i < L ? (Math.random() * 2 - 1) * (i / L < 0.5 ? 1 : 0.6) : 0;
      const a = y[i - L] || 0, c = y[i - L - 1] || 0, d = y[i - L - 2] || 0;
      y[i] = x + 0.4965 * ((1 - f) * a + c + f * d);
    }
    for (let i = n - 2000; i < n; i++) y[i] *= (n - i) / 2000;
    return (pre[midi] = b);
  }
  function nota(midi, em = 0, vol = 0.35) {
    abre();
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = corda(midi); g.gain.value = vol; s.connect(g).connect(saida); s.start(ctx.currentTime + em);
    caladoAte = Math.max(caladoAte, performance.now() + em * 1000 + 1400);
  }
  const acorde = (pos, sobe, vol = 0.22, passo = 0.018) => (sobe ? [...pos.midi].reverse() : pos.midi).forEach((m, i) => nota(m, i * passo, vol));
  function surdo(forte) {
    abre();
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.frequency.setValueAtTime(forte ? 88 : 110, t); o.frequency.exponentialRampToValueAtTime(forte ? 58 : 80, t + 0.12);
    g.gain.setValueAtTime(forte ? 0.7 : 0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + (forte ? 0.4 : 0.18));
    o.connect(g).connect(saida); o.start(t); o.stop(t + 0.45);
  }
  // com fone sem fio, o aparelho costuma trocar para o microfone do fone, que abafa o banjo: volta para o do próprio aparelho
  async function melhorMic(f) {
    try {
      if (!/airpods|buds|bluetooth|headset|hands-?free|fone/i.test(f.getAudioTracks()[0].label)) return f;
      const d = (await navigator.mediaDevices.enumerateDevices()).find((x) => x.kind === 'audioinput' && /iphone|ipad|built-?in|integrad|internal|intern|embutid|microfone do/i.test(x.label) && !/airpods|buds/i.test(x.label)); if (!d) return f;
      const n = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: d.deviceId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      f.getTracks().forEach((t) => t.stop()); return n;
    } catch { return f; }
  }
  async function liga() {
    abre();
    if (an) return true;
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotFoundError' });
    fluxo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    fluxo = await melhorMic(fluxo);
    fonte = ctx.createMediaStreamSource(fluxo);
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 180;
    an = ctx.createAnalyser(); an.fftSize = 8192; an.smoothingTimeConstant = 0;
    fonte.connect(f).connect(an);
    mag = new Float32Array(an.frequencyBinCount); onda = new Float32Array(an.fftSize);
    return true;
  }
  function desliga() { fluxo?.getTracks().forEach((t) => t.stop()); fonte?.disconnect(); an = fluxo = fonte = null; }
  function nivel() { if (!an) return 0; an.getFloatTimeDomainData(onda); let e = 0; for (let i = 6144; i < 8192; i++) e += onda[i] * onda[i]; return Math.sqrt(e / 2048); }
  function notas() { an.getFloatFrequencyData(mag); for (let i = 0; i < mag.length; i++) mag[i] = 10 ** (mag[i] / 20); return Musica.notas(mag, ctx.sampleRate, an.fftSize); }
  const altura = () => { an.getFloatTimeDomainData(onda); return Musica.altura(onda.subarray(8192 - 4096), ctx.sampleRate); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { desliga(); ctx?.suspend(); dispatchEvent(new Event('som-parou')); } });
  return { abre, nota, acorde, surdo, liga, desliga, nivel, notas, altura, ligado: () => !!an, calado: () => performance.now() < caladoAte };
})();
