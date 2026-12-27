/* Lista inicial (mensagens do grupo, 25/12/2026). Só vale até o banco ser semeado: o primeiro aparelho que abrir
   o app com o banco liberado grava isto lá, uma única vez. Depois disso, tudo se edita pelo próprio app. */
(function () {
  var BASE = 'https://renecastro-a6d57-default-rtdb.firebaseio.com/reveillon-2026-2027/compras';
  // só para teste local: ?banco=http://localhost:...
  var t = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('banco');

  // [id, nome, recado]
  var ocasioes = [
    ['pizza', 'Pizza', 'Na cozinha: Renê e Gustavo'],
    ['churrasco', 'Churrasco', ''],
    ['cafe', 'Café da manhã', ''],
    ['fraldinha', 'Arroz de fraldinha', 'Na cozinha: Nego e Helô. Algum risoto para os vegetarianos'],
    ['strogonoff', 'Strogonoff', 'De carne ou frango, e de berinjela ou outra comida para os vegetarianos'],
    ['nhoque', 'Nhoque', 'Na cozinha: Renê e Tassiane'],
    ['ceia', 'Ceia', 'Por enquanto são ideias'],
    ['petiscos', 'Petiscos', ''],
    ['frutas', 'Frutas', ''],
    ['bebidas', 'Bebidas sem álcool', '']
  ];
  // ocasião: [nome, categoria, observação]
  var itens = {
    pizza: [['Queijo', 'frios'], ['Molho ou tomate', 'mercearia'], ['Pepperoni', 'frios'], ['Catupiry', 'frios'], ['Cogumelos', 'horti'], ['Palmito', 'mercearia'], ['Tomate', 'horti'], ['Milho', 'mercearia']],
    churrasco: [['Carne', 'carnes'], ['Queijo', 'frios'], ['Pão', 'padaria'], ['Arroz', 'mercearia'], ['Legumes', 'horti'], ['Salada', 'horti']],
    cafe: [['Leite', 'frios'], ['Manteiga', 'frios'], ['Requeijão', 'frios'], ['Queijo', 'frios'], ['Tapioca', 'mercearia']],
    fraldinha: [['Fraldinha', 'carnes'], ['Arroz', 'mercearia'], ['Risoto', 'mercearia', 'Para os vegetarianos, sabor a definir']],
    strogonoff: [['Carne ou frango', 'carnes', 'A definir'], ['Berinjela', 'horti', 'Para os vegetarianos, ou outra comida']],
    nhoque: [['Nhoque', 'mercearia'], ['Molho bolonhesa', 'mercearia'], ['Molho ao sugo', 'mercearia']],
    ceia: [['Lentilha', 'mercearia'], ['Salmão', 'carnes'], ['Tender', 'carnes'], ['Shimeji', 'horti'], ['Salpicão', 'mercearia']],
    petiscos: [['Cenoura', 'horti'], ['Pepino', 'horti'], ['Amendoim', 'mercearia']],
    frutas: [['Mamão', 'horti'], ['Banana', 'horti'], ['Morango', 'horti']],
    bebidas: [['Suco de maçã', 'bebidas'], ['Suco de laranja', 'bebidas'], ['Água com gás', 'bebidas'], ['Água', 'bebidas'], ['Coca Zero', 'bebidas'], ['Guaraná', 'bebidas']]
  };
  var semente = { itens: {}, ocasioes: {}, semeado: 1 };
  ocasioes.forEach(function (o, i) {
    semente.ocasioes[o[0]] = { nome: o[1], nota: o[2], em: i + 1 };
    itens[o[0]].forEach(function (x, j) {
      semente.itens[o[0] + '-' + (j + 1)] = { nome: x[0], cat: x[1], oca: o[0], obs: x[2] || '', em: (i + 1) * 100 + j };
    });
  });

  window.COMPRAS = {
    banco: t || BASE,
    datas: true,    // dia e período da ocasião (campos "data" e "periodo"): idem
    periodos: [['dia', 'Dia todo'], ['cafe', 'Café da manhã'], ['manha', 'Manhã toda'], ['almoco', 'Almoço'], ['tarde', 'Tarde toda'], ['lanche', 'Lanche da tarde'], ['jantar', 'Jantar'], ['noite', 'Noite toda'], ['madrugada', 'Madrugada']],   // na ordem do dia
    extras: true,   // prazo, local, preço e quem mudou: precisa das regras do banco que aceitam esses campos
    categorias: [['horti', 'Hortifrúti'], ['carnes', 'Carnes e peixes'], ['frios', 'Frios e laticínios'], ['padaria', 'Padaria'], ['mercearia', 'Mercearia'], ['bebidas', 'Bebidas'], ['casa', 'Limpeza e descartáveis'], ['outros', 'Outros']],
    pessoas: [['carla', 'Carla'], ['gustavo', 'Gustavo'], ['heloize', 'Helô'], ['marcelo', 'Marcelo'], ['natalia', 'Natalia'], ['guilherme', 'Nego'], ['rene', 'Renê'], ['tassiane', 'Tassiane'], ['tato', 'Tato'], ['valquiria', 'Valquíria']],
    semFoto: [],
    semente: semente
  };
})();
