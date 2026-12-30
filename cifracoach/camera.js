// Página de teste da câmera: mãos seguidas no aparelho, desenho por cima, gravação e números para decidir se vira função do app.
import { HandLandmarker } from './maos/vision_bundle.mjs';
const $ = (s) => document.querySelector(s), cam = $('#cam'), tela = $('#tela'), cx = tela.getContext('2d', { alpha: false }), W = tela.width, H = tela.height, SEG = 15;
const OSSOS = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 13, 17], [9, 10, 11, 12], [13, 14, 15, 16], [0, 17, 18, 19, 20]];
let modelo = null, motor = '', fluxo = null, espelho = false, rodando = false, ultimo = -1, rec = null, blob = null, url = '', dados = null, som = null, texto = '';
const mostra = (q) => { for (const x of ['a', 'g', 'r']) $('#' + x).hidden = x !== q; scrollTo(0, 0); }, ve = (t, sim) => { const e = $('#ve'); if (e.textContent !== t) e.textContent = t; e.classList.toggle('sim', !!sim); };

async function baixa(nome, tam, tipo, conta) { // com andamento, porque são 22 MB
  const r = await fetch('maos/' + nome); if (!r.ok) throw Error('baixar ' + nome); const l = r.body.getReader(), p = []; for (;;) { const { done, value } = await l.read(); if (done) break; p.push(value); conta(value.length); } return new Blob(p, { type: tipo });
}
async function prepara() {
  if (modelo) return; let n = 0; const T = 7819105 + 13793926, conta = (x) => { n += x; ve(`Preparando: ${Math.min(99, Math.round(n / T * 100))}%`); };
  const [w, m] = await Promise.all([baixa('vision_wasm_internal.wasm', 0, 'application/wasm', conta), baixa('hand_landmarker.task', 0, 'application/octet-stream', conta)]);
  ve('Quase lá…'); const bin = URL.createObjectURL(w), buf = new Uint8Array(await m.arrayBuffer());
  const faz = (delegate) => HandLandmarker.createFromOptions({ wasmLoaderPath: new URL('maos/vision_wasm_internal.js', location.href).href, wasmBinaryPath: bin }, { baseOptions: { modelAssetBuffer: buf.slice(), delegate }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.2, minTrackingConfidence: 0.2, minHandPresenceConfidence: 0.2 });
  try { modelo = await faz('GPU'); motor = 'GPU'; } catch (e) { console.warn('GPU', e); modelo = await faz('CPU'); motor = 'CPU'; }
}
function desenha(maos, h) {
  const vw = cam.videoWidth, vh = cam.videoHeight, k = Math.max(W / vw, H / vh), dx = (W - vw * k) / 2, dy = (H - vh * k) / 2, X = (x) => { const v = dx + x * vw * k; return espelho ? W - v : v; };
  cx.save(); if (espelho) { cx.translate(W, 0); cx.scale(-1, 1); } cx.drawImage(cam, dx, dy, vw * k, vh * k); cx.restore();
  const l = maos.map((m) => m.map((p) => ({ x: X(p.x), y: dy + p.y * vh * k })));
  cx.lineCap = cx.lineJoin = 'round';
  l.forEach((p, n) => { const bate = daBatida(h[n]); for (const [cor, e] of [['#16181AB0', 13], [bate ? '#C8F169' : '#FF7BAC', 6]]) { cx.strokeStyle = cor; cx.lineWidth = e; for (const o of OSSOS) { cx.beginPath(); o.forEach((i, j) => j ? cx.lineTo(p[i].x, p[i].y) : cx.moveTo(p[i].x, p[i].y)); cx.stroke(); } } for (const q of p) { cx.beginPath(); cx.arc(q.x, q.y, 8, 0, 7); cx.fillStyle = '#FFF8EC'; cx.fill(); } });
  cx.font = '800 38px Archivo,Arial,sans-serif'; cx.fillStyle = '#FFF8EC'; cx.shadowColor = '#000'; cx.shadowBlur = 14; cx.fillText('Cifra Coach', 36, H - 44); cx.shadowBlur = 0;
  return l;
}
const quadros = 'requestVideoFrameCallback' in HTMLVideoElement.prototype; let novo = false; // cada imagem da câmera conta uma vez
const avisa = () => { novo = true; if (fluxo) cam.requestVideoFrameCallback(avisa); };
const daBatida = (h) => h === ($('#canhoto').checked ? 'L' : 'R');
let cor = []; // rótulo de cada mão, com voto dos últimos quadros para o desenho não piscar
function rotula(m, h) { const c = m.map((p) => ({ x: (p[0].x + p[9].x) / 2, y: (p[0].y + p[9].y) / 2 })), novo = c.map((o, i) => { const a = cor.filter((x) => Math.hypot(x.x - o.x, x.y - o.y) < 0.15).sort((x, y) => Math.hypot(x.x - o.x, x.y - o.y) - Math.hypot(y.x - o.x, y.y - o.y))[0]; return { ...o, v: Math.max(-12, Math.min(12, (a?.v || 0) + (h[i] === 'R' ? 1 : -1))) }; }); cor = novo; return novo.map((x) => x.v > 0 ? 'R' : 'L'); }
function dica(l, h) { // o que atrapalha agora, em uma frase
  if (!l.length) return ['Mostre as duas mãos']; const i = h.findIndex(daBatida); if (i < 0) return ['Não vejo a mão da batida'];
  const p = l[i], xs = p.map((o) => o.x), ys = p.map((o) => o.y); if (Math.min(...xs) < 8 || Math.max(...xs) > W - 8 || Math.min(...ys) < 8 || Math.max(...ys) > H - 8) return ['A mão da batida está saindo da imagem'];
  if (Math.hypot(p[0].x - p[9].x, p[0].y - p[9].y) < 28) return ['Chegue mais perto']; const outra = l.some((q, j) => j !== i && !daBatida(h[j]) && q[9].x > 0 && q[9].x < W && q[9].y > 0 && q[9].y < H); return outra ? ['Vejo as duas mãos', true] : ['Vejo a mão da batida. Mostre a outra também'];
}
let dita = '', desde = 0;
function gira() {
  if (!rodando) return; requestAnimationFrame(gira); escuta(); if (cam.readyState < 2 || !cam.videoWidth || !modelo || (quadros ? !novo : cam.currentTime === ultimo)) return; novo = false; ultimo = cam.currentTime;
  const t = performance.now(); let m = [], h = []; try { const x = modelo.detectForVideo(cam, t); m = x.landmarks; h = x.handedness.map((y) => y[0].categoryName[0]); } catch (e) { console.error(e); }
  const ms = performance.now() - t, g = rotula(m, h), l = desenha(m, g);
  if (dados) { dados.q.push({ t: (t - dados.t0) / 1000, m: l, h }); dados.ms.push(ms); const f = Math.ceil(SEG - (t - dados.t0) / 1000); ve(`Gravando: ${Math.max(0, f)}`, true); } else { const [f, sim] = dica(l, g); if (f !== dita) { if (!desde) desde = t; if (t - desde > 350 || !dita) { dita = f; desde = 0; ve(f, sim); } } else desde = 0; $('#grava').disabled = false; }
}
function escuta() { if (!som) return; const { novo: tocou } = som.ouve(performance.now() / 1000); if (dados && tocou) dados.toques.push((performance.now() - dados.t0) / 1000); }
function desliga() { rodando = false; fluxo?.getTracks().forEach((t) => t.stop()); fluxo = null; cam.srcObject = null; som?.c.close(); som = null; }
const PORQUE = { NotAllowedError: 'A câmera ou o microfone foi negado. Libere nos ajustes do navegador e tente de novo.', NotFoundError: 'Não achei câmera e microfone neste aparelho.', NotReadableError: 'Outro app está usando a câmera. Feche e tente de novo.' };
async function liga(frente) {
  $('#erro').textContent = ''; if (!navigator.mediaDevices?.getUserMedia) { $('#erro').textContent = 'Este navegador não abre a câmera. Tente pelo Safari ou pelo Chrome.'; return; }
  try {
    const C = window.AudioContext || window.webkitAudioContext, c = new C(); c.resume(); // dentro do toque, senão o iPhone não liga o som
    try { fluxo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: frente ? 'user' : { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { c.close(); throw e; }
    som = { c, ouve: Escuta.liga(c, c.createMediaStreamSource(new MediaStream(fluxo.getAudioTracks()))) };
    espelho = frente; cam.srcObject = fluxo; mostra('g'); $('#grava').disabled = true; $('#grava').textContent = 'Gravar 15 segundos'; await cam.play(); cor = []; dita = ''; desde = 0; ultimo = -1; await prepara(); if (!fluxo) return; rodando = true; if (quadros) { novo = false; cam.requestVideoFrameCallback(avisa); } gira();
  } catch (e) { console.error(e); desliga(); mostra('a'); $('#erro').textContent = PORQUE[e.name] || 'Não consegui preparar a câmera. Confira a internet e tente de novo. (' + (e.message || e.name) + ')'; }
}
const TIPOS = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
function grava() {
  $('#grava').disabled = true; $('#grava').textContent = 'Gravando…'; const tipo = typeof MediaRecorder === 'undefined' ? null : TIPOS.find((x) => MediaRecorder.isTypeSupported(x)), p = []; rec = null; let fim = false;
  dados = { t0: performance.now(), q: [], ms: [], toques: [], tipo: tipo || 'sem gravador', erro: '' };
  const acaba = () => { if (fim) return; fim = true; blob = p.length ? new Blob(p, { type: (rec?.mimeType || tipo || 'video/mp4').split(';')[0] }) : null; const d = dados; dados = null; desliga(); fecha(d); };
  try { if (tipo) { const s = tela.captureStream(30); fluxo.getAudioTracks().forEach((t) => s.addTrack(t)); rec = new MediaRecorder(s, { mimeType: tipo, videoBitsPerSecond: 5e6 }); rec.ondataavailable = (e) => { if (e.data?.size) p.push(e.data); }; rec.onstop = acaba; rec.onerror = (e) => { dados && (dados.erro = String(e.error || 'gravador')); }; rec.start(1000); } } catch (e) { dados.erro = String(e); rec = null; }
  setTimeout(() => { if (fim) return; try { rec && rec.state !== 'inactive' ? rec.stop() : acaba(); } catch { acaba(); } setTimeout(acaba, 2500); }, SEG * 1000); // há iPhone em que o aviso de fim não chega
}
async function prova() { // o vídeo gravado abre e tem imagem?
  if (!blob) return 'não gravou'; const v = $('#fita'); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); v.src = url;
  const ok = await new Promise((r) => { v.onloadeddata = () => r(true); v.onerror = () => r(false); setTimeout(() => r(v.readyState >= 2), 4000); v.load(); }); if (!ok) return 'gravou, mas não abriu'; if (!v.videoWidth) return 'só o som';
  try {
    const c = document.createElement('canvas'); c.width = 36; c.height = 64; const x = c.getContext('2d', { willReadFrequently: true });
    for (let k = 1; k < 7; k++) { v.currentTime = k * 0.5; await new Promise((r) => { v.onseeked = r; setTimeout(r, 1200); }); await new Promise((r) => setTimeout(r, 150)); x.drawImage(v, 0, 0, 36, 64); const d = x.getImageData(0, 0, 36, 64).data; let a = 255, b = 0; for (let i = 0; i < d.length; i += 4) { a = Math.min(a, d[i + 1]); b = Math.max(b, d[i + 1]); } if (b - a > 12) { v.currentTime = 0; return 'ok'; } }
    return 'imagem vazia';
  } catch { return 'ok, sem conferir a imagem'; }
}
async function fecha(d) {
  const r = Mao.resume(d.q, $('#canhoto').checked), o = [...d.ms].sort((a, b) => a - b), ms = Math.round(o[o.length >> 1] || 0), bom = r.vista >= 80 && r.qps >= 15; mostra('r'); const v = await prova();
  $('#titulo').textContent = bom && v.startsWith('ok') ? 'Deu certo neste aparelho' : r.uma < 30 ? 'Quase não vi as mãos' : 'Funcionou em parte';
  $('#conselho').textContent = r.vista < 50 ? 'Perdi a mão da batida boa parte do tempo. Procure mais luz, deixe a mão longe da borda e tire o que estiver na frente dela.' : r.qps < 15 ? 'Este aparelho vê poucas imagens por segundo. Para batida rápida, a contagem perde toques.' : r.para > 1 ? 'A mão da batida parou no meio. No samba ela continua andando, mesmo quando não acerta as cordas.' : r.braco < 50 ? 'Vi bem a mão da batida. Vire um pouco o banjo para a outra mão aparecer.' : 'Vi bem as duas mãos.';
  $('#res').innerHTML = [['Mão da batida na imagem', r.vista + '% do tempo'], ['Mão do braço na imagem', r.braco + '% do tempo'], ['Batida', `${r.desce} descidas, ${r.sobe} subidas`], ...(r.forca > 0.25 && r.vista >= 50 ? [['Vai e volta', r.hz.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' vezes por segundo']] : []), ['Maior parada da mão', r.para.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' s'], ['Toques que ouvi', d.toques.length], ['Velocidade', `${String(r.qps).replace('.', ',')} imagens por segundo`], ['Vídeo', v.startsWith('ok') ? 'gravado' : v]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join(''); $('#manda').hidden = !blob;
  texto = 'Teste da câmera Cifra Coach\n' + JSON.stringify({ vista: r.vista, braco: r.braco, hz: r.hz, forca: r.forca, canhoto: $('#canhoto').checked, duas: r.duas, uma: r.uma, qps: r.qps, ms, pior: Math.round(o.at(-1) || 0), motor, espelho, desce: r.desce, sobe: r.sobe, para: r.para, video: v, tipo: blob?.type || d.tipo, mb: blob ? +(blob.size / 1e6).toFixed(1) : 0, erro: d.erro, nav: navigator.userAgent, palma: Math.round(r.v[0]?.k || 0), toques: d.toques.map((x) => +x.toFixed(2)), mao: r.v.map((e) => [+e.t.toFixed(2), Math.round(e.y)]) });
}
$('#frente').onclick = () => liga(true); $('#tras').onclick = () => liga(false); $('#grava').onclick = grava; $('#sai').onclick = () => { if (dados) return; desliga(); mostra('a'); }; $('#denovo').onclick = () => { $('#fita').pause(); liga(espelho); };
$('#copia').onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(texto); } catch { ok = false; } $('#copia').textContent = ok ? 'Copiado. Cole na conversa' : 'Não consegui copiar. Mande um print desta tela'; setTimeout(() => ($('#copia').textContent = 'Copiar o resultado'), 4000); };
$('#manda').onclick = async () => { const f = new File([blob], 'cifra-coach.' + (blob.type.includes('mp4') ? 'mp4' : 'webm'), { type: blob.type }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } } const a = document.createElement('a'); a.href = url; a.download = f.name; a.click(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && rodando && !dados) { desliga(); mostra('a'); } });
window.__cam = () => ({ texto, blob }); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
