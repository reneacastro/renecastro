// Letra cronometrada: o aparelho busca na LRCLIB (base aberta) na hora de tocar. Nenhuma letra fica no app nem no repositório.
const Letra = (() => {
  const silabas = (s) => Math.max(1, (s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().match(/[aeiouy]+/g) || []).length);
  function le(txt) { // [{ t, fim, p: [{ x, a, b }] }] em segundos da gravação
    const l = txt.split('\n').map((x) => /^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/.exec(x)).filter(Boolean).map((m) => ({ t: +m[1] * 60 + +m[2], x: m[3].trim() })), n = l.map((v) => v.x ? silabas(v.x) : 0);
    const r = l.map((v, i) => l[i + 1] && n[i] ? (l[i + 1].t - v.t) / n[i] : 0).filter((x) => x > 0.08 && x < 1.2).sort((a, b) => a - b), s = r[Math.floor(r.length * 0.35)] || 0.3;
    return l.map((v, i) => { if (!v.x) return null; const dura = Math.min((l[i + 1]?.t ?? 1e9) - v.t, n[i] * s * 1.35), ps = v.x.split(/\s+/), tot = ps.reduce((a, p) => a + silabas(p), 0); let c = 0; return { t: v.t, fim: v.t + dura, p: ps.map((x) => { const a = v.t + dura * c / tot; c += silabas(x); return { x, a, b: v.t + dura * c / tot }; }) }; }).filter(Boolean);
  }
  let hv; const horas = () => hv ??= fetch('palavras.json', { cache: 'no-cache' }).then((r) => r.ok ? r.json() : {}).catch(() => { hv = null; return {}; });
  // horas = { l: número da letra, d: desvio, v: [[início, fim, …] ou 0 por verso] }: hora de cada palavra na voz do cantor (bin/cifracoach-alinhar.py). Verso sem medida segura só anda o desvio
  function noCanto(l, h) {
    if (!h || h.v.length !== l.length || h.v.some((v, i) => v && v.length !== l[i].p.length * 2)) return l;
    const r = l.map((v, i) => { const w = h.v[i]; if (w) return { t: w[0], fim: w[w.length - 1], p: v.p.map((p, k) => ({ x: p.x, a: w[2 * k], b: Math.max(w[2 * k + 1], w[2 * k] + 0.05) })), ok: 1 }; return { t: v.t + h.d, fim: v.fim + h.d, p: v.p.map((p) => ({ x: p.x, a: p.a + h.d, b: p.b + h.d })) }; });
    for (let i = 0; i < r.length; i++) { // verso estimado não invade o vizinho medido
      const v = r[i]; if (v.ok) continue; const a = r[i - 1]?.fim ?? 0, b = r.slice(i + 1).find((x) => x.ok)?.t ?? 1e9, t0 = Math.min(Math.max(v.t, a), b - 0.3), k = Math.min(1, (b - t0) / (v.fim - v.t)); v.p = v.p.map((p) => ({ x: p.x, a: t0 + (p.a - v.t) * k, b: t0 + (p.b - v.t) * k })); v.fim = t0 + (v.fim - v.t) * k; v.t = t0;
    }
    return r.every((v, i) => !i || v.t >= r[i - 1].t) ? r : l;
  }
  const pega = (id, video) => Promise.all([fetch('https://lrclib.net/api/get/' + id).then((r) => r.ok ? r.json() : null), horas()]).then(([j, h]) => { if (!j?.syncedLyrics) return null; const l = le(j.syncedLyrics), x = h[video]; return x?.l === +id ? noCanto(l, x) : l; }).catch(() => null);
  const onde = (l, t) => { let k = -1; while (l[k + 1] && l[k + 1].t <= t) k++; return k; }; // verso que está sendo cantado
  return { le, pega, onde, noCanto };
})();
if (typeof module !== 'undefined') module.exports = Letra;
