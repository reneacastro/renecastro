// Junta o que a câmera viu (idas e voltas da mão) com o que o microfone ouviu (toques) e diz, em poucas frases, o que melhorar.
const Dicas = (() => {
  // golpes: [{ de, ate, desce }]; l: [{ t, desce }] = toques ouvidos e para que lado a batida pede. A câmera e o microfone têm atrasos diferentes:
  // o acerto entre os dois é o que deixa os toques no meio do movimento, sem olhar para o lado, para não favorecer a resposta certa
  function direcao(golpes, l, pulso) {
    const lim = Math.min(0.12, pulso * 0.4), casa = (of) => l.map((x) => { const g = golpes.find((y) => x.t + of >= y.de && x.t + of < y.ate); return g ? { meio: 1 - Math.abs(2 * (x.t + of - g.de) / (g.ate - g.de) - 1), bate: g.desce === x.desce } : null; });
    let m = -1, r = []; for (let o = -lim; o <= lim + 1e-9; o += 0.01) { const c = casa(o), v = c.reduce((a, x) => a + (x ? x.meio : 0), 0) - Math.abs(o); if (v > m) { m = v; r = c; } }
    const v = r.filter(Boolean); return { n: v.length, p: v.length >= 12 && v.length >= l.length * 0.7 ? Math.round(v.filter((x) => x.bate).length / v.length * 100) : null };
  }
  // r: Mao.resume; n: Batida.julga; lado: 0 a 100 ou null (não deu para saber). O que foi bem vem primeiro; no máximo duas coisas para melhorar
  function fala({ r, n, lado, pior, partido }) {
    const bem = [], muda = [], viu = !!r && r.vista >= 60; if (n.p < 60) lado = null; // sem a frase no lugar, o lado da mão é só sorte
    if (n.p >= 85) bem.push('Batida no lugar. Pode chamar a roda.'); else if (n.p >= 70) bem.push('A batida já se reconhece.');
    if (lado >= 85) bem.push('A mão desce e sobe na hora certa.'); if (viu && !partido && r.para < 0.8) bem.push('Sua mão direita não para. É isso que dá o balanço.');
    if (!n.n) muda.push('Não ouvi o banjo. Chegue o aparelho mais perto e confira se o microfone está livre.');
    else {
      if (n.extras > n.l.length * 0.25) muda.push('Saiu toque demais. Entre os acentos, a mão passa no ar ou só roça de leve.');
      if (n.corre < -0.04) muda.push('Você foi acelerando. Fale a frase enquanto toca.'); else if (n.corre > 0.04) muda.push('Você foi ficando para trás. Solte o pulso e toque mais leve.');
      if (lado != null && lado < 65) muda.push(partido ? 'Vi toques na subida da mão. No partido-alto, todo toque é para baixo.' : 'A mão trocou o lado em vários toques. Siga as setas bem devagar.');
      if (viu && !partido && r.para > 1.2) muda.push('A mão da batida parou no meio. Deixe ela andando mesmo sem acertar as cordas.');
      if (n.p < 85 && pior && muda.length < 2) muda.push(`O pedaço que mais escapou foi “${pior}”. Repita só ele, falando.`);
    }
    if (r && !viu) muda.push('Perdi sua mão boa parte do tempo. Procure mais luz e deixe a mão longe da borda da imagem.'); else if (r && r.braco < 40 && muda.length < 2) muda.push('Vire um pouco o banjo para a outra mão aparecer no vídeo.');
    return { bem: bem.slice(0, 2), muda: muda.slice(0, 2) };
  }
  return { direcao, fala };
})();
if (typeof module !== 'undefined') module.exports = Dicas;
