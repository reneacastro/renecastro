// Letra cronometrada: o aparelho busca na LRCLIB (base aberta) na hora de tocar. Nenhuma letra fica no app nem no repositório.
const Letra = (() => {
  const silabas = (s) => Math.max(1, (s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().match(/[aeiouy]+/g) || []).length);
  function le(txt) { // [{ t, fim, p: [{ x, a, b }] }] em segundos da gravação
    const l = txt.split('\n').map((x) => /^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/.exec(x)).filter(Boolean).map((m) => ({ t: +m[1] * 60 + +m[2], x: m[3].trim() })), n = l.map((v) => v.x ? silabas(v.x) : 0);
    const r = l.map((v, i) => l[i + 1] && n[i] ? (l[i + 1].t - v.t) / n[i] : 0).filter((x) => x > 0.08 && x < 1.2).sort((a, b) => a - b), s = r[Math.floor(r.length * 0.35)] || 0.3;
    return l.map((v, i) => { if (!v.x) return null; const dura = Math.min((l[i + 1]?.t ?? 1e9) - v.t, n[i] * s * 1.35), ps = v.x.split(/\s+/), tot = ps.reduce((a, p) => a + silabas(p), 0); let c = 0; return { t: v.t, fim: v.t + dura, p: ps.map((x) => { const a = v.t + dura * c / tot; c += silabas(x); return { x, a, b: v.t + dura * c / tot }; }) }; }).filter(Boolean);
  }
  const pega = (id) => fetch('https://lrclib.net/api/get/' + id).then((r) => r.ok ? r.json() : null).then((j) => j?.syncedLyrics ? le(j.syncedLyrics) : null).catch(() => null);
  const onde = (l, t) => { let k = -1; while (l[k + 1] && l[k + 1].t <= t) k++; return k; }; // verso que está sendo cantado
  return { le, pega, onde };
})();
if (typeof module !== 'undefined') module.exports = Letra;
