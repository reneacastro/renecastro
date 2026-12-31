// Gravar tocando: mãos seguidas no aparelho, desenho por cima, acordes e batida da música, nota e dicas. Sem música escolhida, vira a página de teste, com os números para copiar.
const $ = (s) => document.querySelector(s), cam = $('#cam'), tela = $('#tela'), cx = tela.getContext('2d', { alpha: false }), W = tela.width, H = tela.height, SEG = 15;
const OSSOS = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 13, 17], [9, 10, 11, 12], [13, 14, 15, 16], [0, 17, 18, 19, 20]];
let usaMaos = true, modelo = null, motor = '', fluxo = null, espelho = false, rodando = false, ultimo = -1, rec = null, blob = null, url = '', dados = null, somOn = false, texto = '';
try { const c = JSON.parse(localStorage.getItem('cifracoach')).conta; if (!c || c.fora) throw 0; } catch { document.body.hidden = true; location.replace('./'); } // sem conta, volta para a entrada
let mus = null; try { mus = JSON.parse(sessionStorage.getItem('cifracoach-gravar')); } catch {} if (mus && mus.id !== decodeURIComponent(location.hash.slice(1))) mus = null;
$('#volta').innerHTML = Icones.icone('volta'); $('#topo').innerHTML = Icones.selo('video', 'videos', 'peq');
let capa = ''; // miniatura para Meus vídeos
let toma = null, qual = mus?.batida || 'teleco', calmo = true; // toma: a gravação em curso da música
const mostra = (q) => { for (const x of ['a', 'g', 'r']) $('#' + x).hidden = x !== q; scrollTo(0, 0); }, ve = (t, sim) => { const e = $('#ve'); if (e.textContent !== t) e.textContent = t; e.classList.toggle('sim', !!sim); };

async function baixa(nome, tam, tipo, conta) { // com andamento: uns 10 MB comprimidos, 22 depois de abertos
  const r = await fetch('maos/' + nome); if (!r.ok) throw Error('baixar ' + nome); const l = r.body.getReader(), p = []; for (;;) { const { done, value } = await l.read(); if (done) break; p.push(value); conta(value.length); } return new Blob(p, { type: tipo });
}
async function prepara() {
  if (modelo) return; const { HandLandmarker } = await import('./maos/vision_bundle.mjs'); let n = 0; /* só baixa se a pessoa quis */ const T = 7819105 + 13793926, conta = (x) => { n += x; ve(`Preparando: ${Math.min(99, Math.round(n / T * 100))}%`); };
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
  if (toma) letreiro(); escreve('Cifra Coach', 36, H - 44, 38);
  return l;
}
function escreve(t, x, y, tam, cor = '#FFF8EC', meio = false, larg = W - 72) { cx.font = `900 ${tam}px Archivo,Arial,sans-serif`; cx.textAlign = meio ? 'center' : 'left'; cx.fillStyle = cor; cx.shadowColor = '#000'; cx.shadowBlur = 14; cx.fillText(t, x, y, larg); cx.shadowBlur = 0; cx.textAlign = 'left'; }
function caixa(x, y, w, h, r, cor) { cx.fillStyle = cor; cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.fill(); }
function letreiro() { // o que fica gravado por cima da imagem: música, acorde de agora, o próximo e a batida andando
  const m = toma, k = m.k, bat = m.p.bat; escreve(mus.t, 36, 84, 52); if (mus.a) escreve(mus.a, 36, 128, 32, '#D8D4CA');
  if (m.fim) { caixa(110, 500, 500, 300, 36, '#16181AE0'); if (m.n.p >= 70) { escreve(m.n.p + '%', W / 2, 670, 150, '#C8F169', true, 440); escreve(bat.nome, W / 2, 745, 44, '#FFF8EC', true, 440); } else { escreve('Treino do dia', W / 2, 640, 62, '#C8F169', true, 440); escreve(bat.nome, W / 2, 715, 44, '#FFF8EC', true, 440); } return; }
  if (k < 0) { caixa(W / 2 - 110, 540, 220, 200, 36, '#16181AE0'); escreve(String(Math.ceil(-k / 4)), W / 2, 690, 150, '#C8F169', true); }
  const a = m.p.pos(k), x = m.p.prox(k); escreve(a.nome, 36, 1010, 84, '#FFF8EC', false, 400); if (x) { cx.textAlign = 'right'; cx.font = '800 40px Archivo,Arial,sans-serif'; cx.fillStyle = '#D8D4CA'; cx.shadowColor = '#000'; cx.shadowBlur = 14; cx.fillText('depois ' + x.nome, W - 36, 1006, 250); cx.shadowBlur = 0; cx.textAlign = 'left'; }
  const c = ((k % 16) + 16) % 16, ini = c < 8 ? 0 : 8, L = (W - 72 - 7 * 8) / 8;
  for (let i = 0; i < 8; i++) {
    const n = ini + i, soa = bat.soa[n], aqui = k >= 0 && n === c, bom = m.bom.has(k - c + n), px = 36 + i * (L + 8); caixa(px, 1040, L, 112, 16, bom ? '#C8F169' : aqui && soa ? '#FF7BAC' : aqui ? '#6A7178' : soa ? '#3A4046E6' : '#1F2225B0'); if (bat.sil[n] === '.') continue;
    const cor = bom || aqui && soa ? '#1F2225' : soa ? '#FFC94D' : '#8B9299', d = bat.desce(n) ? 1 : -1, mx = px + L / 2, my = 1080; cx.strokeStyle = cor; cx.lineWidth = soa ? 7 : 4; cx.beginPath(); cx.moveTo(mx, my - 20 * d); cx.lineTo(mx, my + 20 * d); cx.moveTo(mx - 13, my + 7 * d); cx.lineTo(mx, my + 20 * d); cx.lineTo(mx + 13, my + 7 * d); cx.stroke();
    cx.font = `${soa ? 900 : 600} 28px Archivo,Arial,sans-serif`; cx.textAlign = 'center'; cx.fillStyle = bom || aqui && soa ? '#1F2225' : soa ? '#FFF8EC' : '#8B9299'; cx.fillText(bat.sil[n], mx, 1138); cx.textAlign = 'left';
  }
}
const quadros = 'requestVideoFrameCallback' in HTMLVideoElement.prototype; let novo = false; // cada imagem da câmera conta uma vez
const avisa = () => { novo = true; if (fluxo) cam.requestVideoFrameCallback(avisa); };
const daBatida = (h) => h === ($('#canhoto').checked ? 'L' : 'R');
let cor = []; // rótulo de cada mão, com voto dos últimos quadros para o desenho não piscar
function rotula(m, h) { const c = m.map((p) => ({ x: (p[0].x + p[9].x) / 2, y: (p[0].y + p[9].y) / 2 })), novo = c.map((o, i) => { const a = cor.filter((x) => Math.hypot(x.x - o.x, x.y - o.y) < 0.15).sort((x, y) => Math.hypot(x.x - o.x, x.y - o.y) - Math.hypot(y.x - o.x, y.y - o.y))[0]; return { ...o, v: Math.max(-12, Math.min(12, (a?.v || 0) + (h[i] === 'R' ? 1 : -1))) }; }); cor = novo; return novo.map((x) => x.v > 0 ? 'R' : 'L'); }
function dica(l, h) { // o que atrapalha agora, em uma frase
  if (!usaMaos) return ['Enquadre você e o banjo', true];   if (!l.length) return ['Mostre as duas mãos']; const i = h.findIndex(daBatida); if (i < 0) return ['Não vejo a mão da batida'];
  const p = l[i], xs = p.map((o) => o.x), ys = p.map((o) => o.y); if (Math.min(...xs) < 8 || Math.max(...xs) > W - 8 || Math.min(...ys) < 8 || Math.max(...ys) > H - 8) return ['A mão da batida está saindo da imagem'];
  if (mus && (p[0].y + p[9].y) / 2 > 960) return ['Aponte o celular mais para baixo'];
  if (Math.hypot(p[0].x - p[9].x, p[0].y - p[9].y) < 28) return ['Chegue mais perto']; const outra = l.some((q, j) => j !== i && !daBatida(h[j]) && q[9].x > 0 && q[9].x < W && q[9].y > 0 && q[9].y < H); return outra ? ['Vejo as duas mãos', true] : ['Vejo a mão da batida. Mostre a outra também'];
}
let dita = '', desde = 0;
function gira() {
  if (!rodando) return; requestAnimationFrame(gira); escuta(); if (toma) anda(); if (cam.readyState < 2 || !cam.videoWidth || (quadros ? !novo : cam.currentTime === ultimo)) return; novo = false; ultimo = cam.currentTime;
  const t = performance.now(); let m = [], h = []; if (usaMaos) try { const x = modelo.detectForVideo(cam, t); m = x.landmarks; h = x.handedness.map((y) => y[0].categoryName[0]); } catch (e) { console.error(e); }
  const ms = performance.now() - t, g = rotula(m, h), l = desenha(m, g);
  if (toma) { const s = Som.banda.tempo(); if (dados && s >= 0 && !toma.fim) { dados.q.push({ t: s, m: l, h }); dados.ms.push(ms); } } else if (dados) { dados.q.push({ t: (t - dados.t0) / 1000, m: l, h }); dados.ms.push(ms); const f = Math.ceil(SEG - (t - dados.t0) / 1000); ve(`Gravando: ${Math.max(0, f)}`, true); } else { const [f, sim] = dica(l, g); if (f !== dita) { if (!desde) desde = t; if (t - desde > 350 || !dita) { dita = f; desde = 0; ve(f, sim); } } else desde = 0; $('#grava').disabled = false; }
}
function escuta() {
  if (!somOn) return; const { novo: tocou, forca } = Som.toque(); if (!toma) { if (dados && tocou) dados.toques.push((performance.now() - dados.t0) / 1000); return; }
  if (toma.fim) return; const t = Som.banda.tempo(), u = toma.toq.at(-1); if (!tocou) { if (u && t - u.t < 0.06) u.n = Math.max(u.n, forca); return; } if (t < -0.1) return;
  toma.toq.push({ t, n: forca }); const j = toma.esp.reduce((m, e) => Math.abs(t - 0.06 - e.t) < Math.abs(t - 0.06 - m.t) ? e : m, toma.esp[0]); if (Math.abs(t - 0.06 - j.t) < Math.min(0.15, toma.u * 0.45)) toma.bom.add(j.k);
}
function anda() { // relógio da gravação da música: contagem, frase e cartão final
  const m = toma, B = Som.banda; if (m.fim) { if (performance.now() - m.fim > 2600 && !m.parou) { m.parou = true; para(); } return; } B.gira(); const t = B.tempo(); m.k = Math.floor(t / m.u + 1e-6);
  if (!dados && t > -m.u * 8) grava(); if (t > m.p.total * m.u + 0.25) { B.pausa(); m.n = Batida.julga(m.esp, m.toq, m.u); m.fim = performance.now(); }
}
const pulsoDe = () => calmo ? Math.max(mus.pulso, Math.min(mus.pulso / 0.7, 0.28)) : mus.pulso; // devagar: o mesmo andamento da aula
function comeca() {
  const u = pulsoDe(), L = []; for (const e of mus.L) { if (L.length && (L.at(-1).fim - L[0].ini) / mus.pulso * u > 18) break; L.push({ ...e, pos: mus.pos[e.id] }); }
  const p = Batida.plano(3, L, mus.pulso, Batida.TODAS[qual]); toma = { p, u, k: -99, toq: [], bom: new Set(), esp: Batida.esperadas(p).map((k) => ({ k, t: k * u })), espelho }; espelho = false; // no vídeo a imagem sai do lado certo
  const B = Som.banda, conta = Math.ceil(Math.max(5, u * 16) / (u * 8)) * 8; B.velocidade(1); B.monta(u, -u * conta, () => null); B.so = B.metro = false; B.faz = (em, k) => { if (k < p.total) Som.marca(em, k); }; toma.k = -conta; $('#ve').hidden = true; $('#grava').hidden = true; $('#sai').textContent = 'Parar'; B.toca();
}
function desliga() { rodando = false; Som.banda.fecha(); fluxo?.getTracks().forEach((t) => t.stop()); Som.desliga(); somOn = false; if (toma) espelho = toma.espelho; $('#ve').hidden = $('#grava').hidden = false; $('#sai').textContent = 'Desligar a câmera'; fluxo?.getTracks().forEach((t) => t.stop()); fluxo = null; cam.srcObject = null; }
function cancela(porque = '') { if (rec) { rec.onstop = null; try { rec.stop(); } catch {} } largou++; dados = null; desliga(); toma = null; mostra('a'); $('#erro').textContent = porque; }
const PORQUE = { NotAllowedError: 'A câmera ou o microfone foi negado. Libere nos ajustes do navegador e tente de novo.', NotFoundError: 'Não achei câmera e microfone neste aparelho.', NotReadableError: 'Outro app está usando a câmera. Feche e tente de novo.' };
async function liga(frente) {
  $('#erro').textContent = ''; if (!navigator.mediaDevices?.getUserMedia) { $('#erro').textContent = 'Este navegador não abre a câmera. Tente pelo Safari ou pelo Chrome.'; return; }
  try {
    Som.vaiOuvir(true); Som.abre(); toma = null; // dentro do toque, senão o iPhone não liga o som
    fluxo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: frente ? 'user' : { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    await Som.liga(new MediaStream(fluxo.getAudioTracks())); somOn = true;
    espelho = frente; cam.srcObject = fluxo; mostra('g'); $('#grava').disabled = true; $('#grava').textContent = mus ? 'Gravar' : 'Gravar 15 segundos'; await cam.play(); cor = []; dita = ''; desde = 0; ultimo = -1; usaMaos = !mus || $('#maos').checked; ve('Preparando…'); if (usaMaos) try { await prepara(); } catch (e) { if (!mus) throw e; console.warn('mãos', e); usaMaos = false; } if (!fluxo) return; /* sem internet para o desenho, grava assim mesmo */ rodando = true; if (quadros) { novo = false; cam.requestVideoFrameCallback(avisa); } gira();
  } catch (e) { console.error(e); desliga(); mostra('a'); $('#erro').textContent = PORQUE[e.name] || 'Não consegui abrir a câmera. Feche o app, abra de novo e tente outra vez. (' + (e.message || e.name) + ')'; }
}
const TIPOS = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
let para = () => {}, largou = 0;
function grava() {
  const vez = ++largou;   $('#grava').disabled = true; $('#grava').textContent = 'Gravando…'; const tipo = typeof MediaRecorder === 'undefined' ? null : TIPOS.find((x) => MediaRecorder.isTypeSupported(x)), p = []; rec = null; let fim = false;
  dados = { t0: performance.now(), q: [], ms: [], toques: [], tipo: tipo || 'sem gravador', erro: '' };
  const acaba = () => { if (fim || vez !== largou) return; fim = true; blob = p.length ? new Blob(p, { type: (rec?.mimeType || tipo || 'video/mp4').split(';')[0] }) : null; const d = dados; dados = null; const m = toma; desliga(); toma = null; m ? mostraNota(d, m) : fecha(d); };
  try { if (tipo) { const s = tela.captureStream(30); fluxo.getAudioTracks().forEach((t) => s.addTrack(t)); rec = new MediaRecorder(s, { mimeType: tipo, videoBitsPerSecond: 5e6 }); rec.ondataavailable = (e) => { if (e.data?.size) p.push(e.data); }; rec.onstop = acaba; rec.onerror = (e) => { dados && (dados.erro = String(e.error || 'gravador')); }; rec.start(1000); } } catch (e) { dados.erro = String(e); rec = null; }
  para = () => { if (fim || vez !== largou) return; try { rec && rec.state !== 'inactive' ? rec.stop() : acaba(); } catch { acaba(); } setTimeout(acaba, 2500); }; if (!toma) setTimeout(para, SEG * 1000); // há iPhone em que o aviso de fim não chega
}
async function prova() { // o vídeo gravado abre e tem imagem?
  capa = ''; if (!blob) return 'não gravou'; const v = $('#fita'); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); v.src = url;
  const ok = await new Promise((r) => { v.onloadeddata = () => r(true); v.onerror = () => r(false); setTimeout(() => r(v.readyState >= 2), 4000); v.load(); }); if (!ok) return 'gravou, mas não abriu'; if (!v.videoWidth) return 'só o som';
  try {
    const c = document.createElement('canvas'); c.width = 36; c.height = 64; const x = c.getContext('2d', { willReadFrequently: true });
    for (let k = 1; k < 7; k++) { v.currentTime = k * 0.5; await new Promise((r) => { v.onseeked = r; setTimeout(r, 1200); }); await new Promise((r) => setTimeout(r, 150)); x.drawImage(v, 0, 0, 36, 64); const d = x.getImageData(0, 0, 36, 64).data; let a = 255, b = 0; for (let i = 0; i < d.length; i += 4) { a = Math.min(a, d[i + 1]); b = Math.max(b, d[i + 1]); } if (b - a > 12) { await new Promise((r) => { v.onseeked = r; setTimeout(r, 1500); v.currentTime = Number.isFinite(v.duration) ? v.duration * 0.6 : 10; }); await new Promise((r) => setTimeout(r, 150)); /* já tocando, depois da contagem */ c.width = 270; c.height = 480; x.drawImage(v, 0, 0, 270, 480); capa = c.toDataURL('image/jpeg', 0.72); v.currentTime = 0; return 'ok'; } }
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
async function mostraNota(d, m) {
  const com = usaMaos, r = Mao.resume(d.q, $('#canhoto').checked), n = m.n, tam = 16, bat = m.p.bat, g = bat.pedacos.map((nome, i) => { const l = n.l.filter((x) => Math.floor(x.k % tam / 4) === i); return { nome, p: l.length ? l.reduce((a, x) => a + x.v, 0) / l.length : 1 }; }).sort((a, b) => a.p - b.p)[0];
  const lado = r.vista >= 85 /* abaixo disso, medido em vídeo real, o lado erra demais */ ? Dicas.direcao(r.golpes, n.l.filter((x) => x.d !== null).map((x) => ({ t: m.toq[x.i].t, desce: bat.desce(x.k % 16) })), m.u) : { p: null }, f = Dicas.fala({ r: com ? r : null, n, lado: lado.p, pior: g.p < 0.85 ? g.nome : '', partido: qual === 'partido' });
  mostra('r'); $('#manda').hidden = true; const v = await prova(), ok = !!blob && !['só o som', 'imagem vazia', 'gravou, mas não abriu'].includes(v); $('#fita').hidden = !ok; $('#manda').hidden = !ok;
  $('#titulo').textContent = n.n ? n.p + '% no ' + bat.nome.toLowerCase() : 'Não ouvi o banjo'; $('#conselho').textContent = ok ? n.p >= 70 ? 'Vídeo pronto, com a sua nota no final.' : 'Vídeo pronto. A nota não aparece nele: só entra a partir de 70%.' : 'Desta vez o vídeo não gravou neste aparelho, mas a análise saiu.';
  $('#falas').innerHTML = [['O que foi bem', f.bem], ['Para a próxima', f.muda]].filter((x) => x[1].length).map(([t, l]) => `<h2>${t}</h2><ul class="lista">${l.map((x) => `<li>${x}</li>`).join('')}</ul>`).join('') + (com ? '' : '<p>Quer dicas sobre o movimento da mão? Na próxima, ligue “Desenhar minhas mãos”.</p>');
  let guardou = false; $('#meus').hidden = true; $('#sobre').textContent = ''; if (ok) { try { await Fitas.guarda({ m: mus.id, t: mus.t, a: mus.a, p: n.n ? n.p : null, bat: bat.nome.toLowerCase(), capa }, blob); guardou = true; } catch (e) { console.warn('guardar', e); } $('#sobre').textContent = guardou ? 'Guardado em Meus vídeos, só neste aparelho.' : 'Não consegui guardar neste aparelho. Compartilhe ou salve agora para não perder.'; $('#meus').hidden = !guardou; }
  if (mus) try { localStorage.setItem('cifracoach-gravou', mus.id); } catch {} /* o app soma o XP na volta */
  resultado = { maos: com, p: n.p, n: n.n, esp: n.l.length, extras: n.extras, lado: lado.p, vista: r.vista, braco: r.braco, qps: r.qps, para: r.para, hz: r.hz, video: v, tipo: blob?.type, seg: $('#fita').duration, golpes: r.golpes.length };
}
let resultado = null;
if (mus) { // pré-tela da música
  document.documentElement.classList.toggle('grande', !!mus.grande); $('#volta').href = './#' + (mus.de || 'aprender-' + encodeURIComponent(mus.id)); $('#canhoto').checked = mus.canhoto; $('#nomeia').textContent = 'Grave “' + mus.t + '”'; $('#explica').textContent = 'Eu marco o tempo, você toca. No fim sai um vídeo com a música, os acordes e a sua nota, pronto para postar.'; $('#dica4').textContent = 'Você ouve só a marcação do surdo, para o banjo aparecer limpo no vídeo.';
  $('#escolhas').hidden = false; $('#baixa').textContent = 'A imagem e o som ficam no aparelho.'; $('#comaos').hidden = false; $('#maos').onchange = () => { try { localStorage.setItem('cifracoach-maos', $('#maos').checked ? '1' : '0'); } catch {} };
  (async () => { let tem = false, quer = null; try { quer = localStorage.getItem('cifracoach-maos'); tem = !!(await caches.match('maos/hand_landmarker.task') && await caches.match('maos/vision_wasm_internal.wasm')); } catch {} if (tem) { $('#maos').checked = quer !== '0'; $('#peso').textContent = 'E dar dicas de movimento. Já está neste aparelho.'; } })();
  $('#copia').hidden = true; $('#res').hidden = true; $('#manda').className = 'b pri'; $('#manda').textContent = 'Compartilhar ou salvar o vídeo';
  const chip = (alvo, l, vale, faz) => { const pinta = () => { $(alvo).replaceChildren(...l.map(([k, nome]) => { const b = document.createElement('button'); b.textContent = nome; b.setAttribute('aria-pressed', k === vale()); b.onclick = () => { faz(k); pinta(); }; return b; })); }; pinta(); };
  chip('#cb', Object.entries(Batida.TODAS).map(([k, b]) => [k, b.nome]), () => qual, (k) => (qual = k)); if (pulsoDe() > mus.pulso * 1.05) chip('#cv', [[true, 'Devagar'], [false, 'No tempo da música']], () => calmo, (k) => { calmo = k; acordes(); }); else $('#cv0').hidden = true;
  function acordes() { const u = pulsoDe(), ids = []; let t0 = null; for (const e of mus.L) { t0 ??= e.ini; if (ids.length && (e.ini - t0) / mus.pulso * u > 18) break; if (!ids.includes(e.id)) ids.push(e.id); } $('#cp').innerHTML = ids.map((i) => { const d = document.createElement('b'); d.textContent = mus.pos[i].nome; return `<div class="mini">${d.outerHTML}${mus.pos[i].html}</div>`; }).join(''); } acordes();
}
$('#frente').onclick = () => liga(true); $('#tras').onclick = () => liga(false); $('#grava').onclick = () => mus ? comeca() : grava(); $('#sai').onclick = () => { if (dados && !toma) return; cancela(); }; $('#denovo').onclick = () => { $('#fita').pause(); liga(espelho); };
$('#copia').onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(texto); } catch { ok = false; } $('#copia').textContent = ok ? 'Copiado. Cole na conversa' : 'Não consegui copiar. Mande um print desta tela'; setTimeout(() => ($('#copia').textContent = 'Copiar o resultado'), 4000); };
$('#manda').onclick = () => Fitas.manda(blob, mus?.t);
document.addEventListener('visibilitychange', () => { if (document.hidden && fluxo) cancela(dados || toma ? 'A gravação parou porque o app saiu da tela.' : ''); });
window.__cam = () => ({ texto, blob, resultado, toma, mus }); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
