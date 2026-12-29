// Sequências de acordes prontas, sem letra. Número depois de ":" = compassos (padrão 1).
const Prontas = (() => {
  const roda = 'C:2 C7:2 F:2 Fm:2', meia = 'G Bm Dm:.5 G7:.5 C Cm:.5 F7:.5 Bm:.5 E7:.5 A7:.5 D7:.5 G:.5 D7:.5';
  return {
    jogo: { video: ['vtvquZGX5hU', 'Grupo Revelação, canal da gravadora Deck'], partes: [['Abertura', roda, 2], ['Primeira parte', roda, 2], ['Refrão', roda, 2], ['Volta da abertura', roda, 2], ['Segunda parte', roda, 2], ['Refrão final', roda, 2], ['Fim', 'C:2', 1]],
      ritmo: true, fontes: [['Primeiros Acordes', 'https://primeirosacordes.com.br/cavaquinho/cifras-de-cavaco-23/jogo-de-seducao-musica-facil-pra-cavaco'], ['Acordesweb', 'https://acordesweb.com/cancion/grupo-revelacao/jogo-de-seducao']] },
    coracao: { video: ['g5Rm1EzQ2gs', 'DVD ao vivo no Olimpo, canal da gravadora Deck'], partes: [['Primeira parte', 'C:2 G E7 Am:2 G7:2', 2], ['Segunda parte', 'C:2 G E7 Am:2 F G7', 2], ['Refrão', 'C C7 F G7', 4], ['Fim', 'C:2', 1]],
      ritmo: true, fontes: [['Primeiros Acordes', 'https://primeirosacordes.com.br/cavaquinho-iniciante/musica-iniciante-cavaquinho-coracao-radiante-revelacao'], ['Samba e Pagode Brasil', 'http://sambaepagodebrasil.blogspot.com/2013/09/coracao-radiante-revelacao-simplificada.html']] },
    conselho: { video: ['LhNEAINnxD0', 'Almir Guineto, canal de músicas do artista'], partes: [['Abertura', 'G D7 G D7', 1], ['Primeira parte', 'G:2 Bm:2 Dm G7 C:2 Cm F7 Bm E7 A7:2 Am D7', 1], ['Segunda parte', meia, 1], ['Refrão', meia, 2], ['Laiá', meia, 1], ['Final', 'A7:.5 D7:.5 Bm:.5 E7:.5 A7:.5 D7:.5 G:2', 1]],
      ritmo: false, fontes: [['Dsgcifra', 'https://www.dsgcifra.com.br/2013/01/cifra-conselho-almir-guineto.html'], ['Acordesweb', 'https://acordesweb.com/cancion/almir-guineto/conselho']] }
  };
})();
if (typeof module !== 'undefined') module.exports = Prontas;
