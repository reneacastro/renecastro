// Player oficial do YouTube e um relógio suave (o player só informa o tempo de vez em quando).
const Video = (() => {
  let pl, pronto = false, estado = -1, taxa = 1, bruto = -1, base = null, api;
  const lerLink = (s) => { s = String(s || '').trim(); if (/^[\w-]{11}$/.test(s)) return s; return /(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([\w-]{11})(?![\w-])/.exec(s)?.[1] || null; };
  const carrega = () => api ??= new Promise((ok, erro) => {
    if (window.YT?.Player) return ok();
    window.onYouTubeIframeAPIReady = ok;
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { api = null; s.remove(); erro(new Error('rede')); }; document.head.append(s);
  });
  const ERROS = { 2: 'Esse link não é de um vídeo válido.', 5: 'O YouTube não conseguiu tocar esse vídeo aqui.', 100: 'Esse vídeo foi removido ou é privado.', 101: 'Este vídeo não toca aqui: ou ele não existe mais, ou o dono só deixa tocar no YouTube.', 153: 'O YouTube não reconheceu o app. Recarregue a página.' }; ERROS[150] = ERROS[101];
  async function monta(alvo, id, quando) {
    fecha(); try { await carrega(); } catch { return quando('erro', 'Sem conexão com o YouTube. Confira a internet.'); }
    if (!alvo.isConnected) return;
    const d = document.createElement('div'); alvo.replaceChildren(d);
    const este = pl = new YT.Player(d, { width: '100%', height: '100%', videoId: id, host: 'https://www.youtube-nocookie.com', playerVars: { playsinline: 1, rel: 0, origin: location.origin }, events: {
      onReady: () => { if (este === pl) { pronto = true; quando('pronto'); } },
      onStateChange: (e) => { if (este !== pl) return; estado = e.data; base = null; bruto = -1; quando('estado', e.data); },
      onPlaybackRateChange: (e) => { if (este !== pl) return; taxa = e.data; base = null; bruto = -1; quando('taxa', e.data); },
      onError: (e) => { if (este === pl) quando('erro', ERROS[e.data] || 'O YouTube não conseguiu tocar esse vídeo.'); } } });
  }
  function fecha() { try { pl?.destroy?.(); } catch {} pl = null; pronto = false; estado = -1; base = null; bruto = -1; taxa = 1; }
  function tempo(agora = performance.now()) {
    if (!pronto) return 0;
    const t = pl.getCurrentTime() || 0; if (estado !== 1) return t;
    if (t !== bruto) { // leitura atrasada nunca adianta o relógio: confia mais na mais nova
      const b = t - agora / 1000 * taxa; bruto = t;
      base = base === null || Math.abs(b - base) > 0.4 ? b : base + (b - base) * (b > base ? 0.6 : 0.08);
    }
    return Math.max(0, base + agora / 1000 * taxa);
  }
  return { lerLink, monta, fecha, tempo, toca: () => pronto && pl.playVideo(), pausa: () => pronto && pl.pauseVideo(), vai: (s) => { if (pronto) { pl.seekTo(Math.max(0, s), true); base = null; bruto = -1; } }, velocidade: (v) => pronto && pl.setPlaybackRate(v), dura: () => pronto && pl.getDuration?.() || 0, tocando: () => estado === 1, rodando: () => estado === 1 || estado === 3, pronto: () => pronto };
})();
if (typeof module !== 'undefined') module.exports = Video;
