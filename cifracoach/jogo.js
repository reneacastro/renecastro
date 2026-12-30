// Jogo do Cifra Coach: XP, sequência de dias, folgas, meta do dia, níveis e conquistas. Só as regras, sem tela e testável. Tudo fica no aparelho.
const Jogo = (() => {
  const NIVEIS = [[0, 'Primeiro acorde'], [60, 'Mão no braço'], [150, 'No balanço'], [300, 'Boa levada'], [500, 'Quintal afinado'], [800, 'Roda de amigos'], [1200, 'Partideiro'], [1800, 'Puxador da roda'], [2600, 'Bamba'], [3600, 'Mestre da roda']];
  const METAS = [5, 10, 15], MAXFOLGA = 2;
  const BASE = { acordes: 10, sequencia: 10, batida: 15, trecho: 15, ensaio: 20 };
  // cada conquista: chave, nome, como ganhar, conta feita e total (c = o que a pessoa já fez)
  const CONQ = [
    ['fase', 'Mão na massa', 'Passe na primeira fase', (c) => c.fases, 1],
    ['musica', 'Da primeira à última', 'Toque uma música inteira', (c) => c.musicas, 1],
    ['seq3', 'Pegou o gosto', 'Treine 3 dias seguidos', (c) => c.melhor, 3],
    ['bat', 'Três batidas na mão', 'Passe no teleco-teco, no partido-alto e no samba-enredo', (c) => c.batidas, 3],
    ['nota9', 'Afiou', 'Tire 9 ou mais numa música', (c) => Math.floor(c.nota), 9],
    ['video', 'Na roda e na tela', 'Grave seu primeiro vídeo', (c) => c.videos, 1],
    ['seq7', 'Semana cheia', 'Treine 7 dias seguidos', (c) => c.melhor, 7],
    ['ac10', 'Dez na mão', 'Aprenda 10 acordes', (c) => c.acordes, 10],
    ['trilha', 'Aula completa', 'Passe em todas as fases de uma música', (c) => c.completas, 1],
    ['mus5', 'Repertório', 'Toque 5 músicas inteiras', (c) => c.musicas, 5],
    ['seq30', 'Um mês de samba', 'Treine 30 dias seguidos', (c) => c.melhor, 30]];
  const num = (d) => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5), data = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
  // quem já usava o app começa com os dias e as fases que fez
  function novo(dias = {}, xp = 0) {
    const g = { xp, meta: 10, seq: 0, melhor: 0, ult: '', folga: 1, folgas: {}, d: {}, conq: {}, bat: {}, vid: 0 };
    for (const d of Object.keys(dias).sort()) { g.seq = g.ult && num(d) - num(g.ult) === 1 ? g.seq + 1 : 1; g.ult = d; g.melhor = Math.max(g.melhor, g.seq); } return g;
  }
  const doDia = (g, h) => (g.d[h] ??= { xp: 0, seg: 0 });
  // dias seguidos valendo agora: a folga guardada segura um dia perdido
  function vale(g, h) { if (!g.ult) return 0; const f = num(h) - num(g.ult) - 1; return f <= 0 || f <= g.folga ? g.seq : 0; }
  function treina(g, h) {
    if (g.ult === h || g.ult && num(h) < num(g.ult)) return null; const f = g.ult ? num(h) - num(g.ult) - 1 : 0, r = { seq: 0, usou: 0, ganhou: false };
    if (g.ult && f > 0 && f <= g.folga) { for (let i = 1; i <= f; i++) g.folgas[data(num(g.ult) + i)] = 1; g.folga -= f; r.usou = f; g.seq++; } else g.seq = g.ult && f === 0 ? g.seq + 1 : 1;
    g.ult = h; g.melhor = Math.max(g.melhor, g.seq); if (g.seq % 7 === 0 && g.folga < MAXFOLGA) { g.folga++; r.ganhou = true; } r.seq = g.seq; return r;
  }
  // XP de cada coisa. Repetir o que já domina vale pouco; melhorar vale mais
  function pontos(e) {
    if (e.t === 'fase') { const b = BASE[e.tipo] || 10; if (e.p == null) return e.ok ? 1 : 5; if (e.p < 70) return 2; if (!e.ok) return Math.round(b * e.p / 100) + (e.p >= 95 ? 5 : 0); return e.p > (e.antes || 0) ? 5 : 3; }
    if (e.t === 'musica') { if (e.nota == null) return e.hoje ? 2 : 10; const c = Math.round(10 + e.nota * 3); return e.antes != null && e.nota <= e.antes ? Math.round(c / 4) : c; }
    if (e.t === 'video') return e.hoje ? 0 : 15; if (e.t === 'aula') return e.ok ? 0 : 5; if (e.t === 'meta') return 10; return 0;
  }
  const nivel = (xp) => { let i = 0; while (NIVEIS[i + 1] && xp >= NIVEIS[i + 1][0]) i++; const de = NIVEIS[i][0], ate = NIVEIS[i + 1]?.[0] ?? null; return { n: i + 1, nome: NIVEIS[i][1], de, ate, falta: ate == null ? 0 : ate - xp, parte: ate == null ? 1 : (xp - de) / (ate - de) }; };
  function soma(g, e, h) { const xp = pontos(e), a = nivel(g.xp).n; g.xp += xp; doDia(g, h).xp += xp; const n = nivel(g.xp); return { xp, subiu: n.n > a ? n : null, dia: xp ? treina(g, h) : null }; }
  // tempo tocando de verdade; devolve true só na hora em que a meta do dia é batida
  function tempo(g, seg, h) { const d = doDia(g, h), m = g.meta * 60, antes = d.seg; d.seg += seg; if (d.ok || antes + seg < m) return false; d.ok = 1; for (const k of Object.keys(g.d).sort().slice(0, -60)) delete g.d[k]; return true; }
  function conquistas(g, c) { const novas = []; for (const [k, nome, como, f, n] of CONQ) if (!g.conq[k] && f(c) >= n) { g.conq[k] = 1; novas.push({ k, nome, como }); } return novas; }
  return { NIVEIS, METAS, CONQ, BASE, MAXFOLGA, novo, vale, treina, pontos, nivel, soma, tempo, conquistas, doDia, num, data };
})();
if (typeof module !== 'undefined') module.exports = Jogo;
