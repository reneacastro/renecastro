// Capa de cada música: arte 3D sempre com banjo, nunca outro instrumento. Música sem capa própria usa uma das neutras, sempre a mesma.
const Capas = (() => {
  const DE = { 'Jogo de sedução': 'seducao', 'As rosas não falam': 'rosas', 'Cilada': 'cilada', 'Deixa eu te amar': 'amar', 'Eu aprendi': 'aprendi', 'Faixa amarela': 'faixa', 'Gamei': 'gamei', 'Insensato destino': 'destino', 'Me leva': 'leva', 'Mundo de Oz': 'oz', 'Sentimento nu': 'sentimento' };
  const COR = { seducao: '#7A1743', rosas: '#0E6B4B', cilada: '#FFC94D', amar: '#FF7BAC', aprendi: '#17406E', faixa: '#0E6B4B', gamei: '#C8F169', destino: '#B4361F', leva: '#8AB8FF', oz: '#0E6B4B', sentimento: '#FF7F5C' }, NEUTRAS = ['aprendi', 'sentimento', 'leva', 'destino'];
  const conta = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h; };
  const de = (t) => DE[t] || NEUTRAS[(conta(t || '') >>> 5) % NEUTRAS.length];
  return { img: (t) => `<img class="disc" src="capas/${de(t)}.webp" width="112" height="112" alt="">`, cor: (t) => COR[de(t)], de };
})();
if (typeof module !== 'undefined') module.exports = Capas;
