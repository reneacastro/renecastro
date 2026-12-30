// Meus vídeos: as gravações da pessoa, guardadas só neste aparelho (IndexedDB). A câmera grava aqui; o app lista, toca, compartilha e apaga.
// Duas gavetas: fichas (nome, nota, miniatura) e fitas (o vídeo em si), para a lista abrir sem carregar os vídeos.
const Fitas = (() => {
  let banco = null;
  const abre = () => banco ??= new Promise((ok, mal) => { const p = indexedDB.open('cifracoach-videos', 1); p.onupgradeneeded = () => { p.result.createObjectStore('fichas', { keyPath: 'id' }); p.result.createObjectStore('fitas'); }; p.onsuccess = () => { p.result.onversionchange = () => { p.result.close(); banco = null; }; ok(p.result); }; p.onerror = p.onblocked = () => mal(p.error || Error('banco ocupado')); }).catch((e) => { banco = null; throw e; });
  const usa = async (modo, faz) => { const b = await abre(); return new Promise((ok, mal) => { const t = b.transaction(['fichas', 'fitas'], modo), r = faz(t.objectStore('fichas'), t.objectStore('fitas')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => mal(t.error || Error('não guardou')); }); };
  async function guarda(f, blob) { // tudo ou nada; os bytes vão soltos porque há Safari que perde o Blob guardado
    const bytes = await blob.arrayBuffer(), id = Date.now(); await usa('readwrite', (a, b) => { a.put({ ...f, id, tam: blob.size, tipo: blob.type }); b.put(bytes, id); }); navigator.storage?.persist?.().catch(() => {}); return id;
  }
  const lista = async () => (await usa('readonly', (a) => a.getAll())).sort((x, y) => y.id - x.id);
  const pega = async (id) => { const f = await usa('readonly', (a) => a.get(+id)), b = f && await usa('readonly', (a, x) => x.get(+id)); return b ? { ...f, blob: new Blob([b], { type: f.tipo }) } : null; };
  const apaga = (id) => usa('readwrite', (a, b) => { a.delete(+id); b.delete(+id); });
  // ---------- contas sem tela ----------
  const nome = (t, tipo) => ((t || '').normalize('NFD').replace(/[^a-zA-Z0-9 ]/g, '').trim().replace(/ +/g, '-').toLowerCase() + '-cifra-coach').replace(/^-/, '') + (/mp4/.test(tipo) ? '.mp4' : '.webm');
  const quando = (id, hoje = new Date()) => { const d = new Date(id), z = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()), n = Math.round((z(hoje) - z(d)) / 864e5); return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', ...(d.getFullYear() !== hoje.getFullYear() ? { year: 'numeric' } : {}) }); };
  const linha = (f, hoje) => quando(f.id, hoje) + (f.p == null ? '' : ` · ${f.p}% no ${f.bat}`);
  const peso = (l) => { const m = l.reduce((a, f) => a + (f.tam || 0), 0) / 1e6; return m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' GB' : Math.max(1, Math.round(m)) + ' MB'; };
  async function manda(blob, titulo) { // abre o compartilhar do celular; sem ele, baixa. Chamar direto do toque
    const f = new File([blob], nome(titulo, blob.type), { type: blob.type }); if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 6e4);
  }
  return { guarda, lista, pega, apaga, manda, nome, quando, linha, peso };
})();
if (typeof module !== 'undefined') module.exports = Fitas;
