// Ícones do app: um traço só (24 x 24, linha 2, pontas redondas). Sempre ao lado de um nome; sozinho, o botão leva aria-label.
// Selo = ícone num quadrado de cor, a marca de cada área: o mesmo na tela inicial e no topo de todas as telas da área.
const Icones = (() => {
  const P = {
    bandeira: '<path d="M5 21V4M5 4h13l-3 4.5L18 13H5"/>',
    hoje: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>',
    musicas: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    aulas: '<path d="M4 5h6a2 2 0 012 2v13a2 2 0 00-2-2H4zM20 5h-6a2 2 0 00-2 2M20 5v13h-6a2 2 0 00-2 2"/>',
    afinador: '<path d="M12 21v-6M6 3v6a6 6 0 0012 0V3"/>',
    ajustes: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
    volta: '<path d="M15 5l-7 7 7 7"/>', segue: '<path d="M9 5l7 7-7 7"/>', fora: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>',
    liga: '<path d="M7 4h10v5a5 5 0 01-10 0zM7 5.500H3.500V7A3.500 3.500 0 007 10.500M17 5.500h3.500V7a3.500 3.500 0 01-3.500 3.500M12 14v6M8 20h8"/>',
    loja: '<path d="M5.500 8h13l1 12h-15zM9 11V7a3 3 0 016 0v4"/>',
    roda: '<path d="M3 4h12v8H9l-3.500 3v-3H3zM18.500 9H21v8h-2.500v3L15 17h-4"/>',
    classificados: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.500" cy="10.500" r="1.800"/><path d="M5.800 15.500c.4-1.400 1.400-2 2.700-2s2.300.6 2.700 2M14.500 10h3.500M14.500 14h3.500"/>',
    anunciar: '<path d="M4 9.500v5h3.500L15 18.500v-13L7.500 9.500zM18.500 9.500a4 4 0 010 5M7.500 14.500L8.500 20H11"/>',
    contatos: '<circle cx="9" cy="8" r="3.200"/><path d="M3 19.500c.5-3.600 2.700-5.300 6-5.300s5.500 1.700 6 5.300M16 5.200a3.200 3.200 0 010 5.600M17.500 14.600c2 .7 3.200 2.300 3.500 4.900"/>',
    conta: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.500-6 7.500-6s6.700 2 7.500 6"/>',
    aprovar: '<path d="M12 3l7 3v5c0 4.500-2.800 8-7 10-4.200-2-7-5.500-7-10V6zM8.800 12l2.300 2.300 4.200-4.300"/>',
    aviso: '<path d="M6 17v-6a6 6 0 0112 0v6l1.500 1.500h-15zM10 21.500h4"/>',
    acordes: '<path d="M5 4h14M5 4v16M12 4v16M19 4v16M5 12h14M5 20h14"/><circle cx="12" cy="8" r="2.600" fill="currentColor"/><circle cx="5" cy="16" r="2.600" fill="currentColor"/>',
    metronomo: '<path d="M9 4h6l3 16H6zM12 15l6-9.500M7 15h10"/>',
    escuta: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.500l5-3v9l-5-3"/>', videos: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.500l5-3v9l-5-3"/>',
    palma: '<path d="M8 13V6.500a1.500 1.500 0 013 0V11M11 5.500V5a1.500 1.500 0 013 0v6M14 7a1.500 1.500 0 013 0v5M17 9.500a1.500 1.500 0 013 0V15c0 3.800-2.300 6-6 6-2.700 0-4.300-1.100-5.600-3.200L4.800 14.200a1.500 1.500 0 012.400-1.700L8 13.500"/>',
    conversa: '<path d="M4 5h16v11h-8l-4 4v-4H4z"/>', denuncia: '<path d="M6 21V4h12l-2.500 4L18 12H6"/>',
    apagar: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/>', sair: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9.500"/>',
    atualizar: '<path d="M19 8.500a8 8 0 10.900 5M19.500 4v4.500H15"/>', ver: '<circle cx="12" cy="12" r="9"/><path d="M10 8.500l5.500 3.500-5.500 3.500z"/>',
    folga: '<path d="M3.500 12a8.500 8.500 0 0117 0zM12 12v6.500a2 2 0 01-4 0M12 3.500V2.500"/>', medalha: '<circle cx="12" cy="15" r="5.500"/><path d="M9.300 10L6 3h4l2 4.300L14 3h4l-3.300 7"/>',
    estrela: '<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900-4.300-4.100 5.900-.8z"/>', certo: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', relogio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
    tambor: '<ellipse cx="12" cy="7" rx="8" ry="3"/><path d="M4 7v10c0 1.700 3.600 3 8 3s8-1.300 8-3V7M4 9l4 10M20 9l-4 10M12 10v10"/>', semana: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>',
    disco: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.500"/><path d="M12 6a6 6 0 016 6"/>', coroa: '<path d="M4.500 15.500L3 7l5 3.500L12 5l4 5.500L21 7l-1.500 8.500zM5 19.500h14"/>',
    fogo: '<path d="M12.500 3c.6 3.200-1 4.800-2.600 6.700C8.500 11.300 7 12.800 7 15.300a5.300 5.300 0 0010.600 0c0-2.600-1.200-4.300-2.200-5.600-.3 1.200-.9 1.900-1.700 2.400.8-3.800.900-6.900-1.200-9.100z"/>',
    ensina: '<path d="M2 9.500L12 5l10 4.500L12 14zM6 11.500V16c0 1.500 2.700 2.800 6 2.800s6-1.300 6-2.800v-4.500M22 9.500V15"/>', lupa: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>', cadeado: '<rect x="5" y="11" width="14" height="9.500" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  };
  const AREAS = { videos: ['Meus vídeos', 'Grave tocando e compartilhe'], liga: ['Liga da semana', 'Quem treinou mais'], roda: ['Roda', 'Novidades e palmas'], classificados: ['Classificados', 'Aulas e músicos'], loja: ['Loja', 'Cordas e acessórios'] };
  const DE = { videonovo: 'videos', fita: 'videos', rodanova: 'roda', rodapost: 'roda', aprovaroda: 'roda', anuncio: 'classificados', anunciar: 'classificados', contatos: 'classificados', aluno: 'classificados', aprovar: 'classificados' };
  const icone = (k, t = 24) => `<svg class="ic" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k] || ''}</svg>`;
  const area = (rota) => AREAS[rota] ? rota : DE[rota] || '';
  const selo = (k, a = '', c = '') => `<span class="selo ${a ? 'a-' + a : ''} ${c}">${icone(k)}</span>`;
  const areas = () => `<nav class="areas" aria-label="Mais do Cifra Coach">${Object.entries(AREAS).map(([k, [t, x]]) => `<a href="#${k}">${selo(k, k)}<span><b>${t}</b><small>${x}</small></span></a>`).join('')}</nav>`;
  // linha que leva a outra tela (ou faz algo simples, com acao); vai dentro de <nav class="menu">
  const linha = (ic, t, x, h, acao) => `<${acao ? `button data-a="${acao}"` : `a href="#${h}"`}>${icone(ic)}<span><b>${t}</b>${x ? `<small>${x}</small>` : ''}</span>${acao ? '' : icone('segue', 20).replace('"ic"', '"ic vai-la"')}</${acao ? 'button' : 'a'}>`;
  const menu = (l) => `<nav class="menu">${l.filter(Boolean).map((x) => linha(...x)).join('')}</nav>`;
  return { P, AREAS, icone, selo, area, areas, menu };
})();
if (typeof module !== 'undefined') module.exports = Icones;
