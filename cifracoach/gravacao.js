// Gravação original: o arquivo de música do próprio usuário. Fica guardado só neste aparelho (IndexedDB) e nunca sai dele.
const Gravacao = (() => {
  let el, url, base = null, bruto = -1;
  const banco = () => new Promise((ok, erro) => { const r = indexedDB.open('cifracoach', 1); r.onupgradeneeded = () => r.result.createObjectStore('som'); r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); });
  const pede = async (modo, f) => { const b = await banco(); return new Promise((ok, erro) => { const t = b.transaction('som', modo), r = f(t.objectStore('som')); t.oncomplete = () => { b.close(); ok(r.result); }; t.onerror = t.onabort = () => { b.close(); erro(t.error); }; }); };
  // guarda os bytes, e não o arquivo: o Safari às vezes perde arquivos guardados direto
  const guarda = (id, x) => pede('readwrite', (s) => s.put(x, id)), pega = (id) => pede('readonly', (s) => s.get(id)), apaga = (id) => pede('readwrite', (s) => s.delete(id));
  async function monta(id) { // devolve false se o arquivo não está mais aqui
    fecha(); const x = await pega(id); if (!x) return false;
    url = URL.createObjectURL(new Blob([x.b], { type: x.t || 'audio/mpeg' })); el = new Audio(url); el.preload = 'auto'; el.preservesPitch = el.webkitPreservesPitch = true;
    ['play', 'pause', 'seeked', 'ratechange', 'playing', 'waiting'].forEach((e) => el.addEventListener(e, () => { base = null; bruto = -1; })); el.load(); return true;
  }
  function fecha() { if (el) { el.pause(); el.removeAttribute('src'); el.load(); } if (url) URL.revokeObjectURL(url); el = url = null; base = null; bruto = -1; }
  function tempo(agora = performance.now()) { // o tempo do aparelho anda aos saltos: alisa
    if (!el) return 0; const t = el.currentTime, v = el.playbackRate; if (el.paused || el.readyState < 3) return t;
    if (t !== bruto) { const b = t - agora / 1000 * v; bruto = t; base = base === null || Math.abs(b - base) > 0.25 ? b : base + (b - base) * 0.12; }
    return Math.max(0, base + agora / 1000 * v);
  }
  return { guarda, pega, apaga, monta, fecha, tempo, toca: () => el?.play(), pausa: () => el?.pause(), vai: (s) => { if (el) { el.currentTime = Math.max(0, s); base = null; bruto = -1; } }, velocidade: (v) => { if (el) el.playbackRate = v; }, tocando: () => !!el && !el.paused && !el.ended, rodando: () => !!el && !el.paused && !el.ended, pronto: () => !!el };
})();
