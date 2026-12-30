// Liga da semana: contas sem tela. A semana vira segunda, à meia-noite de Brasília, igual à regra do banco.
const Liga = (() => {
  const SEM = 604800000, INI = 356400000, MAX = 20000, TOPO = 50;
  const semana = (t = Date.now()) => Math.floor((t - INI) / SEM), fim = (s) => (s + 1) * SEM + INI;
  const linha = (n, xp, s = semana()) => { const x = Math.max(0, Math.min(MAX, Math.round(xp) || 0)); return { n, x, s, k: s * 100000 + x }; };
  const limpo = (n) => String(n || '').normalize('NFC').replace(/\s+/g, ' ').trim();
  const RUIM = /(^|[^a-z])(cu|cuzao|puta|puto|putaria|merda|caralho|porra|buceta|boceta|piroca|viado|bicha|macaco|macaca|nazi|hitler|estupr\w*|arrombad\w*|foda-?se|fdp|vagabund\w*|retardad\w*|crioul\w*)(?![a-z])/;
  function erro(nome) { // '' quando o apelido serve
    const n = limpo(nome); if (n.length < 2 || n.length > 20) return 'Use de 2 a 20 letras.'; if (!/^[\p{L}\p{N} _-]+$/u.test(n) || !/\p{L}/u.test(n)) return 'Use só letras, números e espaço.'; if (/\d{6,}/.test(n.replace(/[ _-]/g, ''))) return 'Não coloque telefone nem documento.';
    return RUIM.test(n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')) ? 'Escolha outro apelido.' : '';
  }
  function lista(o, eu, s = semana()) { // empate divide o mesmo lugar
    const l = Object.entries(o || {}).filter(([, v]) => v && v.s === s && v.x > 0).map(([u, v]) => ({ n: erro(v.n) ? 'Músico da roda' : limpo(v.n), x: v.x, eu: u === eu })).sort((a, b) => b.x - a.x || (b.eu - a.eu)); l.forEach((v, i) => { v.p = i && l[i - 1].x === v.x ? l[i - 1].p : i + 1; }); return l;
  }
  const falta = (t = Date.now()) => { const h = Math.ceil((fim(semana(t)) - t) / 36e5), d = Math.floor(h / 24); return d > 1 ? `Faltam ${d} dias` : d === 1 ? 'Falta 1 dia' : h > 1 ? `Faltam ${h} horas` : 'Última hora'; };
  return { semana, fim, linha, limpo, erro, lista, falta, TOPO };
})();
if (typeof module !== 'undefined') module.exports = Liga;
