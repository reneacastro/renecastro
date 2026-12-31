// Uso do app: conta no aparelho, dia a dia, o que é aberto, tocado e largado, e manda ao Mac do René, cifrado, junto com as preferências. Só para quem tem conta.
// Vai um código no lugar da pessoa: nunca nome, e-mail, som, vídeo ou mensagem. Leitura e resumo: bin/cifracoach-uso.mjs. Desliga em Ajustes, Sua conta.
const Uso = (() => {
  const CHAVE = 'cifracoach-uso', BANCO = 'https://renecastro-a6d57-default-rtdb.firebaseio.com/cifracoach/uso/', CADA = 6 * 36e5, DIAS = 21;
  let u = null, indo = false; const hoje = () => new Date().toLocaleDateString('sv');
  const le = () => u ??= (() => { try { return JSON.parse(localStorage.getItem(CHAVE)) || { d: {} }; } catch { return { d: {} }; } })(), salva = () => { try { localStorage.setItem(CHAVE, JSON.stringify(u)); } catch {} };
  // ---------- contas sem tela ----------
  const poda = (d, n = DIAS) => Object.fromEntries(Object.entries(d).sort(([a], [b]) => a < b ? 1 : -1).slice(0, n)); // sem conseguir mandar, guarda só os últimos dias
  function marca(o, dia, tipo, id, v) { // tela: t; música: a aprender, k karaokê, o original, f terminou, s segundos, v valendo nota, g gravou, l onde largou (%), n notas, r velocidade
    const x = o.d[dia] ??= {}; if (tipo === 't') { (x.t ??= {})[id] = (x.t[id] || 0) + 1; return o; }
    const m = (x.m ??= {})[id] ??= {}; if (tipo === 'l' || tipo === 'n') { if ((m[tipo] ??= []).length < 20) m[tipo].push(v); } else if (tipo === 'r') (m.r ??= {})[v] = (m.r[v] || 0) + 1; else m[tipo] = Math.round(((m[tipo] || 0) + (v ?? 1)) * 10) / 10; return o;
  }
  const onde = (k, total) => total > 0 ? Math.max(0, Math.min(99, Math.round(k / total * 100))) : 0;
  function prefere(D, mais = {}) { // retrato de agora: o que a pessoa escolheu e até onde foi em cada música
    const tri = {}; for (const [id, o] of Object.entries(D.trilha || {})) { const f = Object.entries(o).filter(([, x]) => x && typeof x === 'object').map(([k, x]) => [k, x.p || 0, x.ok ? 1 : 0]); if (f.length) tri[id] = f; }
    return { formas: { ...D.formas }, vels: { ...D.vels }, batida: D.batida || '', canhoto: !!D.canhoto, grande: !!D.grande, facil: !!D.facil, flip: !!D.flip, semMic: !!D.semMic, instr: D.instr || '', nivel: D.nivel || 0, metro: !!D.metroMus, descendo: !!D.descendo, avisos: !!D.avisos?.on, liga: !!D.liga?.n, xp: D.jogo?.xp || 0, seq: D.jogo?.seq || 0, meta: D.jogo?.meta || 0, vid: D.jogo?.vid || 0, tri, ...mais };
  }
  const vazio = (o) => !Object.keys(o.d).length;
  // ---------- no aparelho ----------
  const conta = (tipo, id, v) => { if (typeof localStorage === 'undefined') return; le(); if (u.nao) return; marca(u, hoje(), tipo, id, v); u.d = poda(u.d); salva(); };
  const codigo = async (uid) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('uso do cifra coach ' + uid)))].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
  const sorteia = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function poe(o) { const c = await Avisos.cifra({ ...o, p: await codigo(Conta.eu.uid) }), r = await fetch(BANCO + sorteia() + '.json?auth=' + await Conta.prova(), { method: 'PUT', body: JSON.stringify({ c, em: { '.sv': 'timestamp' } }) }); if (!r.ok) throw Error('rede'); }
  async function manda(D, mais, ja) { // de tempos em tempos; só tira da fila o que chegou
    le(); if (indo || u.nao || !Conta.eu || vazio(u) || !ja && Date.now() - (u.em || 0) < CADA) return false; indo = true; const foi = u.d; u.d = {};
    try { await poe({ k: 'uso', v: 1, d: foi, pf: prefere(D, mais) }); u.em = Date.now(); return true; } catch (e) { for (const [dia, x] of Object.entries(foi)) u.d[dia] = u.d[dia] ? soma(x, u.d[dia]) : x; throw e; } finally { indo = false; salva(); }
  }
  function soma(a, b) { const r = structuredClone(a); for (const [k, v] of Object.entries(b.t || {})) (r.t ??= {})[k] = (r.t[k] || 0) + v; for (const [id, m] of Object.entries(b.m || {})) { const x = (r.m ??= {})[id] ??= {}; for (const [k, v] of Object.entries(m)) x[k] = Array.isArray(v) ? [...(x[k] || []), ...v].slice(0, 20) : typeof v === 'object' ? Object.fromEntries([...new Set([...Object.keys(x[k] || {}), ...Object.keys(v)])].map((q) => [q, (x[k]?.[q] || 0) + (v[q] || 0)])) : Math.round(((x[k] || 0) + v) * 10) / 10; } return r; }
  const apaga = async () => { await poe({ k: 'apaga' }); u = { d: {}, ...(u.r ? { r: u.r } : {}) }; salva(); }; // conta excluída, ou a pessoa não quer mais participar
  const liga = async (sim) => { le(); if (sim) { delete u.nao; salva(); return; } await apaga(); u = { ...u, nao: 1 }; salva(); };
  let levando = null; // avisos de "Tem algo errado": vão mesmo com o registro de uso desligado, porque a pessoa escolheu mandar. Sem conta ou sem internet, esperam aqui
  const entrega = () => levando ??= (async () => { le(); while (Conta.eu && u.r?.length) { const x = u.r[0]; await poe(x); if (u.r?.[0] === x) u.r.shift(); salva(); } return !u.r?.length; })().finally(() => { levando = null; });
  const relata = async (o) => { le(); (u.r ??= []).push({ ...o, k: 'erro' }); u.r = u.r.slice(-20); salva(); try { return await entrega(); } catch { return false; } };
  const zera = (nao) => { le(); u = { d: {}, ...(nao || u.nao ? { nao: 1 } : {}), ...(nao && u.r ? { r: u.r } : {}) }; salva(); }; // entrou outra pessoa, ou a conta já disse Não em outro aparelho
  return { relata, entrega, zera, conta, manda, apaga, liga, marca, onde, poda, prefere, soma, get ligado() { return !le().nao; } };
})();
if (typeof module !== 'undefined') module.exports = Uso;
