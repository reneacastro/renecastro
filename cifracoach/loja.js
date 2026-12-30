// Loja: vitrine de instrumentos e acessórios de lojas parceiras. O app não vende: mostra, explica e leva até a loja.
// Preço e estoque vêm de loja.json, conferido com bin/cifracoach-loja.mjs --gravar antes de publicar. Preço velho some da tela; produto esgotado também.
// Link de afiliado: preencher `af` no item. O aviso de comissão aparece sozinho.
const Loja = (() => {
  const LOJAS = { oac: { n: 'O Acústico', b: 'https://loja.oacustico.com.br/' } }, SECOES = [['cordas', 'Cordas'], ['acess', 'Acessórios'], ['banjos', 'Banjos']], VALE = 3; // dias que um preço conferido vale
  const ITENS = [
    { id: 'corda-media', s: 'cordas', l: 'oac', u: 'corda-de-cavaco-sao-goncalo-niquel-tensao-media-011.029', i: 'loja/cordas', n: 'São Gonçalo 011, média', d: 'Jogo com 4 cordas de cavaquinho, as que o banjo de samba usa. Som mais aveludado.' },
    { id: 'corda-leve', s: 'cordas', l: 'oac', u: 'corda-de-cavaco-giannini-cobra-niquel-tensao-leve-010.026', i: 'loja/cordas', n: 'Giannini Cobra 010, leve', d: 'Jogo com 4 cordas mais finas. Pede menos força: boa para dedo de iniciante.' },
    { id: 'palheta-media', s: 'acess', l: 'oac', u: 'palheta-dunlop-tortex-standard-073mm-delrin-amarela', i: 'loja/palhetas', n: 'Palheta Dunlop Tortex 0,73', d: 'Uma unidade. Nem mole nem dura, boa para começar.' },
    { id: 'palheta-fina', s: 'acess', l: 'oac', u: 'palheta-dunlop-nylon-midi-053mm-vermelha', i: 'loja/palhetas', n: 'Palheta Dunlop Nylon 0,53', d: 'Uma unidade. Mais flexível, passa leve pelas cordas.' },
    { id: 'afinador', s: 'acess', l: 'oac', u: 'afinador-smart-cromatico-clip-digital-sm-034-preto', i: 'loja/afinador', n: 'Afinador de clipe Smart', d: 'Prende na mão do banjo e sente a vibração. Afina até no meio do barulho da roda.' },
    { id: 'capa', s: 'acess', l: 'oac', u: 'bag-para-banjo-e-bandolim-simples-com-bolso-e-alca', i: 'loja/capa', n: 'Capa para banjo', d: 'Nylon, com bolso e alça. Mede cerca de 68 por 36 cm: confira o tamanho do seu.' },
    { id: 'cabo', s: 'acess', l: 'oac', u: 'cabo-instrumento-p10-x-p10-3m', i: 'loja/cabo', n: 'Cabo P10 de 3 metros', d: 'Liga o banjo elétrico na caixa de som.' },
    { id: 'rj14', s: 'banjos', l: 'oac', u: 'banjo-eletrico-estudante-rozini-rj14-caixa-larga-fosco', i: 'capas/oz', n: 'Rozini RJ14 Estudante', d: '4 cordas, caixa larga e pele animal. Elétrico, mas também toca sem ligar em nada.' },
    { id: 'baj88', s: 'banjos', l: 'oac', u: 'banjo-eletroacustico-marques-baj-88whel-branco-aro-cromado', i: 'capas/sentimento', n: 'Marquês BAJ88 branco', d: 'Braço de cavaco, pele de 8 polegadas e captador para tocar ligado.' },
    { id: 'rj11', s: 'banjos', l: 'oac', u: 'banjo-rozini-eletrico-4-cordas-profissional-caixa-larga-preto', i: 'capas/leva', n: 'Rozini RJ11 preto', d: '4 cordas, caixa larga e elétrico. Linha profissional, para quem já toca na roda.' },
  ];
  const link = (x) => x.af || LOJAS[x.l].b + x.u, nome = (x) => LOJAS[x.l].n, reais = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const preco = (x, P, agora = Date.now()) => { const p = P?.[x.id]; return p && Number.isFinite(p.p) && p.p > 0 && p.ok && agora - Date.parse(p.em) < VALE * 864e5 && agora - Date.parse(p.em) > -864e5 ? p.p : null; };
  const some = (x, P, agora = Date.now()) => { const p = P?.[x.id]; return !!p && p.ok === false && agora - Date.parse(p.em) < 30 * 864e5; };
  const secoes = (P, agora) => SECOES.map(([k, t]) => ({ k, t, l: ITENS.filter((x) => x.s === k && !some(x, P, agora)) })).filter((s) => s.l.length), quando = (P, agora) => { const d = ITENS.filter((x) => preco(x, P, agora) != null).map((x) => P[x.id].em).sort()[0]; return d ? new Date(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' }) : ''; };
  return { LOJAS, ITENS, SECOES, link, nome, reais, preco, some, secoes, quando, comissao: () => ITENS.some((x) => x.af) };
})();
if (typeof module !== 'undefined') module.exports = Loja;
