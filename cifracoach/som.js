// Som: banjo sintético, base de samba e microfone.
const Som = (() => {
  let ctx, saida, fluxo, fonte, an, todo, mag, onda, pre = {}, caladoAte = 0;
  // no iPhone, som de página obedece à chave de silencioso; como "tocador", sai mesmo com ela ligada. Com microfone, a sessão muda
  let mic = false; // microfone aberto ou prestes a abrir: no iPhone, o modo 'playback' recusa a captura e derruba a que estiver aberta
  const vaiOuvir = (sim) => { mic = sim; sessao(sim ? 'play-and-record' : 'playback'); };
  const sessao = (tipo) => { try { if (navigator.audioSession && navigator.audioSession.type !== tipo) navigator.audioSession.type = tipo; } catch {} };
  // às vezes o iPhone diz que o áudio está ligado, mas o relógio dele não anda: troca por um novo, ainda dentro do toque da pessoa
  function vigia() {
    const c = ctx, t = c.currentTime; setTimeout(() => {
      if (c !== ctx || document.hidden || an || c.currentTime > t || !(metro.on || banda.on)) return;
      c.close().catch(() => {}); ctx = null; pre = {}; ruidoB = null; abre(); if (metro.on) metro.liga(false); if (banda.on) { banda.c0 = ctx.currentTime + 0.12; banda.k = Math.ceil(banda.p / banda.pulso - 0.001); }
    }, 900);
  }
  function abre() {
    if (!fluxo && !mic) sessao('playback');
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
  // ---------- base de samba: relógio próprio e som marcado com antecedência, sempre no tempo ----------
  let ruidoB;
  function chia(em, vol, corte, dura) { if (!ruidoB) { ruidoB = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate); const y = ruidoB.getChannelData(0); for (let i = 0; i < y.length; i++) y[i] = Math.random() * 2 - 1; } const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruidoB; f.type = 'highpass'; f.frequency.value = corte; g.gain.setValueAtTime(vol, em); g.gain.exponentialRampToValueAtTime(0.001, em + dura); s.connect(f).connect(g).connect(saida); s.start(em); s.stop(em + dura + 0.02); }
  function pele(em, de, ate, vol, dura) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(de, em); o.frequency.exponentialRampToValueAtTime(ate, em + 0.1); g.gain.setValueAtTime(vol, em); g.gain.exponentialRampToValueAtTime(0.001, em + dura); o.connect(g).connect(saida); o.start(em); o.stop(em + dura + 0.03); }
  function grave(em, midi, vol, dura) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = Musica.hz(midi); g.gain.setValueAtTime(0.001, em); g.gain.exponentialRampToValueAtTime(vol, em + 0.015); g.gain.exponentialRampToValueAtTime(0.001, em + dura); o.connect(g).connect(saida); o.start(em); o.stop(em + dura + 0.03); }
  function clique(em, forte) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = forte ? 1760 : 1175; g.gain.setValueAtTime(forte ? 0.75 : 0.5, em); g.gain.exponentialRampToValueAtTime(0.001, em + 0.07); o.connect(g).connect(saida); o.start(em); o.stop(em + 0.09); }
  const TAMB = [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0]; // teleco-teco
  function percussao(em, k, tamb = TAMB) { const b = ((k % 16) + 16) % 16, c = b % 8; if (c === 0) pele(em, 105, 80, 0.3, 0.16); if (c === 4) pele(em, 86, 56, 0.75, 0.42); chia(em, [0.13, 0.05, 0.06, 0.11, 0.12, 0.05, 0.07, 0.1][c], 6500, 0.05); if (tamb[b]) pele(em, 900, 820, 0.05, 0.05); } // surdo, pandeiro e tamborim
  // ---------- metrônomo do treino livre: som marcado com antecedência pelo relógio do áudio ----------
  const metro = {
    on: false, bpm: 72, tempos: 2, samba: false, fila: [],
    liga(olha = true) { abre(); if (olha) vigia(); metro.on = true; metro.k = 0; metro.em = ctx.currentTime + 0.12; metro.fila = []; }, para() { metro.on = false; metro.fila = []; },
    gira() { // devolve a batida que está soando
      if (!metro.on) return -1; if (metro.em < ctx.currentTime - 0.3) metro.em = ctx.currentTime + 0.05;
      while (metro.em < ctx.currentTime + 0.25) { const n = metro.k % 4; if (metro.samba) percussao(metro.em, metro.k); else if (!n) clique(metro.em, (metro.k / 4) % metro.tempos === 0); if (!n) metro.fila.push([metro.em, (metro.k / 4) % (metro.samba ? 2 : metro.tempos)]); metro.k++; metro.em += 15 / metro.bpm; }
      const t = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0); while (metro.fila[1] && metro.fila[1][0] <= t) metro.fila.shift(); return metro.fila[0]?.[0] <= t ? metro.fila[0][1] : -1;
    }
  };
  const banda = { // pulso = semicolcheia em segundos; posDe(t) diz a posição que soa naquele instante; so = só percussão
    p: 0, on: false, v: 1, k: 0, pulso: 0.2, posDe: null, faz: null, so: false, metro: false,
    monta(pulso, ini, posDe) { Object.assign(banda, { pulso, posDe, faz: null, p: ini, on: false, k: Math.ceil(ini / pulso - 0.001) }); },
    tempo() { return banda.on ? banda.p + (ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) - banda.c0) * banda.v : banda.p; },
    toca() { abre(); if (banda.on) return; vigia(); banda.c0 = ctx.currentTime + 0.12; banda.on = true; banda.k = Math.ceil(banda.p / banda.pulso - 0.001); },
    pausa() { if (banda.on) { banda.p = banda.tempo(); banda.on = false; } }, vai(t) { const on = banda.on; banda.on = false; banda.p = t; if (on) banda.toca(); },
    velocidade(v) { const on = banda.on; banda.pausa(); banda.v = v; if (on) banda.toca(); }, fecha() { banda.on = false; }, tocando: () => banda.on, rodando: () => banda.on, pronto: () => true,
    gira() {
      if (!banda.on) return; for (let em; (em = banda.c0 + (banda.k * banda.pulso - banda.p) / banda.v) < ctx.currentTime + 0.25; banda.k++) {
        if (em < ctx.currentTime - 0.02) continue; const k = banda.k, b = ((k % 16) + 16) % 16, c = b % 8, pos = k >= 0 && banda.posDe(k * banda.pulso + 0.001);
        if (k < 0) { if (c % 4 === 0) chia(em, 0.35, 2500, 0.05); continue; }
        if (banda.faz) { banda.faz(em, k); continue; }
        percussao(em, k); if (banda.metro && c % 4 === 0) clique(em, c === 0);
        if (!pos || banda.so) continue; const r = pos.ac.raiz, d = banda.pulso / banda.v;
        if (c === 0) grave(em, 36 + r + (r < 4 ? 12 : 0), 0.3, d * 3.4); if (c === 4) grave(em, 36 + (r + 7) % 12 + ((r + 7) % 12 < 4 ? 12 : 0), 0.24, d * 3);
        if ([0, 3, 4, 6, 7].includes(c)) (c % 2 ? [...pos.midi].reverse() : pos.midi).forEach((m, i) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = corda(m); g.gain.setValueAtTime(c === 0 || c === 4 ? 0.11 : 0.07, em); g.gain.setTargetAtTime(0, em + d * 1.6, 0.05); s.connect(g).connect(saida); s.start(em + i * 0.008); s.stop(em + d * 1.6 + 0.4); });
      }
    }
  };
  // para a aula de batida: uma palhetada marcada no relógio, a percussão inteira ou só a marcação grave, que o microfone quase não pega
  const palheta = (em, pos, desce, vol = 0.2, dura = 0.3) => (desce ? pos.midi : [...pos.midi].reverse()).forEach((m, i) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = corda(m); g.gain.setValueAtTime(vol, em); g.gain.setTargetAtTime(0, em + dura, 0.06); s.connect(g).connect(saida); s.start(em + i * 0.007); s.stop(em + dura + 0.4); });
  const marca = (em, k) => { if (k % 4 === 0) pele(em, k % 8 ? 86 : 105, k % 8 ? 56 : 80, k % 8 ? 0.75 : 0.45, 0.25); };
  // com fone sem fio, o aparelho costuma trocar para o microfone do fone, que abafa o banjo: volta para o do próprio aparelho
  async function melhorMic(f) {
    try {
      if (!/airpods|buds|bluetooth|headset|hands-?free|fone/i.test(f.getAudioTracks()[0].label)) return f;
      const d = (await navigator.mediaDevices.enumerateDevices()).find((x) => x.kind === 'audioinput' && /iphone|ipad|built-?in|integrad|internal|intern|embutid|microfone do/i.test(x.label) && !/airpods|buds/i.test(x.label)); if (!d) return f;
      const n = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: d.deviceId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      f.getTracks().forEach((t) => t.stop()); return n;
    } catch { return f; }
  }
  async function liga(dado) { // dado: som que já veio junto com a câmera
    vaiOuvir(true); abre();
    if (an && fluxo?.getAudioTracks()[0]?.readyState === 'live') return true; if (an) { desliga(); vaiOuvir(true); }
    if (!navigator.mediaDevices?.getUserMedia) { vaiOuvir(false); throw Object.assign(new Error(), { name: 'NotFoundError' }); }
    if (dado) fluxo = dado; else { try { fluxo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { vaiOuvir(false); throw e; }
    fluxo = await melhorMic(fluxo); }
    if (ctx.state !== 'running') { try { await Promise.race([ctx.resume(), new Promise((ok) => setTimeout(ok, 800))]); } catch {} } // o pedido de permissão do iPhone pausa o áudio
    fonte = ctx.createMediaStreamSource(fluxo);
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 180;
    an = ctx.createAnalyser(); an.fftSize = 8192; an.smoothingTimeConstant = 0;
    fonte.connect(f).connect(an);
    todo = ctx.createAnalyser(); todo.fftSize = 8192; todo.smoothingTimeConstant = 0; fonte.connect(todo); ouve = Escuta.liga(ctx, fonte);
    const mudo = ctx.createGain(); mudo.gain.value = 0; an.connect(mudo); todo.connect(mudo); mudo.connect(ctx.destination); // o Safari só processa o que chega à saída
    mag = new Float32Array(an.frequencyBinCount); onda = new Float32Array(an.fftSize);
    return true;
  }
  function desliga() { fluxo?.getTracks().forEach((t) => t.stop()); fonte?.disconnect(); if (fluxo || mic) vaiOuvir(false); an = todo = fluxo = fonte = null; }
  function quadro() { // notas agudas e graves do que está tocando, para a sincronia
    const m = new Float32Array(4096), a = Array(12).fill(0), g = Array(12).fill(0), p = ctx.sampleRate / 8192; todo.getFloatFrequencyData(m);
    for (let i = Math.ceil(50 / p); i * p < 2000; i++) { const f = i * p, n = 12 * Math.log2(f / 440) + 69, k = Math.round(n); (f < 260 ? g : a)[k % 12] += 10 ** (m[i] / 40) * Math.exp(-((n - k) ** 2) / 0.08); }
    return [a, g];
  }
  let ouve = null; const toque = () => an && ouve ? ouve() : { novo: false, n: 0, forca: 0 }; // toque novo mesmo com as cordas soando (batida)
  function nivel() { if (!an) return 0; an.getFloatTimeDomainData(onda); let e = 0; for (let i = 6144; i < 8192; i++) e += onda[i] * onda[i]; return Math.sqrt(e / 2048); }
  function notas() { an.getFloatFrequencyData(mag); for (let i = 0; i < mag.length; i++) mag[i] = 10 ** (mag[i] / 20); return Musica.notas(mag, ctx.sampleRate, an.fftSize); }
  const altura = () => { an.getFloatTimeDomainData(onda); return Musica.altura(onda.subarray(8192 - 4096), ctx.sampleRate); };
  const ouvida = () => { an.getFloatTimeDomainData(onda); return onda; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { desliga(); ctx?.suspend(); dispatchEvent(new Event('som-parou')); } });
  return { vaiOuvir, abre, banda, metro, palheta, percussao, marca, quadro, nota, acorde, surdo, liga, desliga, nivel, toque, notas, altura, onda: ouvida, taxa: () => ctx.sampleRate, ligado: () => !!an, acordado: () => ctx?.state === 'running', calado: () => performance.now() < caladoAte };
})();
