(function () {
  var $ = function (s) { return document.querySelector(s); };
  var CAT = mapa(COMPRAS.categorias), GENTE = mapa(COMPRAS.pessoas);
  var CORES = ['#ffd34d', '#ff7a66', '#7fe7d4', '#ff9cc7', '#c4f04d'];
  var CORES_CLARO = ['#d99a00', '#e8503a', '#0f9c86', '#d9487f', '#5c8500'];   // as mesmas, legíveis no branco
  var pref = { ver: 'oca', dia: '', de: '', falta: false, eu: '', oca: '' };
  try { Object.assign(pref, JSON.parse(localStorage.getItem('reveillon-compras:pref2')) || {}); } catch (e) {}
  if (!GENTE[pref.eu]) { pref.eu = ''; if (pref.de === 'meus') pref.de = ''; }
  var dados = { itens: {}, ocasioes: {} }, grupos = [], linhas = [], editando = null, editandoOca = null, grupoAberto = null;
  var trocouEu = function () {}, desfaz = null, relogio = null, noFim = null, aoEscolher = null, catManual = false, catFixa = false;

  var mercado = false, feitosAqui = {}, mMeus = false, busca = '', semAncora = true, depois = [];

  // toda mudança em item leva quem fez, para o "o que mudou"
  function mudar(m) {
    if (COMPRAS.extras) Object.keys(m).forEach(function (k) {
      var p = k.split('/');
      if (p[0] !== 'itens') return;
      if (p.length > 2) m['itens/' + p[1] + '/por'] = pref.eu;
      else if (m[k]) m[k] = Object.assign({}, m[k], { por: pref.eu });
    });
    Banco.mudar(m);
  }
  /* A lista é redesenhada inteira a cada mudança do grupo. Para ela não andar debaixo do dedo, a primeira linha
     visível que continuar existindo volta para a mesma altura da tela. */
  function manter(raiz, fn) {
    if (!raiz.getClientRects().length || scrollY < 1) return fn();
    var topo = 0, ver = [];
    ['.controles', '#merc'].forEach(function (q) { var c = $(q); if (c.getClientRects().length && getComputedStyle(c).position === 'sticky') topo = Math.max(topo, c.getBoundingClientRect().bottom); });
    raiz.querySelectorAll('[data-ids]').forEach(function (e) { var r = e.getBoundingClientRect(); if (r.bottom > topo + 8 && r.top < innerHeight) ver.push([e.dataset.ids.split(' ')[0], r.top]); });
    fn();
    if (!ver.length) return;
    var agora = {};
    raiz.querySelectorAll('[data-ids]').forEach(function (e) { e.dataset.ids.split(' ').forEach(function (id) { if (!agora[id]) agora[id] = e; }); });
    var v = ver.find(function (x) { return agora[x[0]]; });
    if (!v) return;
    var d = agora[v[0]].getBoundingClientRect().top - v[1];
    if (Math.abs(d) >= 1) scrollBy(0, d);
  }
  function real(c) { return 'R$\u00a0' + (c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+,)/g, '.'); }
  function diaCurto(p) { return p.slice(8) + '/' + p.slice(5, 7); }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function preco(i) { return Number.isFinite(i.preco) && i.preco > 0 ? i.preco : 0; }
  // prazo, local e preço de uma linha (que pode somar vários itens)
  function extras(ids, comPreco) {
    var l = ids.map(function (id) { return dados.itens[id]; }), r = [];
    var pz = l.filter(function (i) { return !i.ok && /^\d{4}-\d\d-\d\d$/.test(i.prazo || ''); }).map(function (i) { return i.prazo; }).sort()[0];
    if (pz) r.push(pz < hoje() ? 'Atrasado, era até ' + diaCurto(pz) : pz === hoje() ? 'Comprar hoje' : 'Até ' + diaCurto(pz));
    unicos(l.map(function (i) { return i.local; }).filter(Boolean)).forEach(function (x) { r.push(x); });
    var v = comPreco && l.reduce(function (a, i) { return a + preco(i); }, 0);
    if (v) r.push('Previsto ' + real(v));
    return r;
  }
  function atrasado(ids) { return ids.some(function (id) { var i = dados.itens[id]; return !i.ok && i.prazo && i.prazo < hoje(); }); }
  // soma dos preços previstos; com pessoa, só a parte dela (item de dois donos divide por dois)
  function previsto(ids, p) {
    var v = 0, sem = 0;
    ids.forEach(function (id) { var i = dados.itens[id], x = preco(i); if (!x) sem++; v += p ? x / Math.max(1, gente(i).length) : x; });
    return { v: Math.round(v), sem: sem };
  }
  function bate(i) {
    var t = plano([i.nome, i.obs, i.local, nomeOca(oca(i)), nomeCat(cat(i))].concat(gente(i).map(function (p) { return GENTE[p]; })).join(' '));
    var d = data(oca(i)), dm = d && d !== 'todos' && d.split('-');
    t += ' ' + plano(d === 'todos' ? 'todos os dias' : dm ? dia(oca(i)) + ' ' + SEMANA[semana(d)] + '-feira ' + +dm[2] + ' de ' + MESES[dm[1] - 1] : '');
    return plano(busca).replace(/,/g, ' ').split(/\s+/).every(function (p) {
      var x = /^(\d{1,2})\/(\d{0,2})(\/\d*)?$/.exec(p);   // 31/12, 1/1, 01/01 ou ainda digitando
      if (!x) return t.indexOf(p) >= 0;
      return !!dm && +x[1] === +dm[2] && (dm[1].indexOf(x[2]) === 0 || String(+dm[1]).indexOf(x[2]) === 0);
    });
  }
  /* filtro por dia: vale o dia da ocasião; o que é de todos os dias entra em qualquer dia */
  function diasUsados() {
    var l = unicos(Object.keys(dados.ocasioes).map(data).filter(function (d) { return d && d !== 'todos'; })).sort();
    if (l.length && Object.keys(dados.itens).some(function (id) { return !data(oca(dados.itens[id])); })) l.push('sem');
    return l;
  }
  function diaAtivo() { return diasUsados().indexOf(pref.dia) >= 0 ? pref.dia : ''; }
  function noDia(o, d) { var x = data(o); return !d || (d === 'sem' ? !x : x === d || x === 'todos'); }

  function mapa(l) { var m = Object.create(null); l.forEach(function (x) { m[x[0]] = x[1]; }); return m; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function plano(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); }
  // o mesmo produto escrito de outro jeito: "Cebolas" = "cebola", "Suco maçã" = "suco de maçã"
  function produto(nome) {
    return plano(nome).split(/[^a-z0-9]+/).filter(function (p) { return p && !/^d[eao]s?$/.test(p); }).map(function (p) {
      return p.length < 4 ? p : p.replace(/(oes|aes)$/, 'ao').replace(/([aeo])is$/, '$1l').replace(/([rz])es$/, '$1').replace(/ns$/, 'm').replace(/s$/, '');
    }).join(' ') || plano(nome);
  }
  function gente(i) { return String(i.resp || '').split(',').filter(function (s) { return GENTE[s]; }); }
  function junta(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || ''; }
  function nomes(l) { return junta(l.map(function (s) { return s === pref.eu ? 'você' : GENTE[s]; })); }
  // categoria criada no app é o próprio nome gravado no item: existe enquanto algum item usar
  function cat(i) { return i.cat || 'outros'; }
  function nomeCat(c) { return CAT[c] || c; }
  function categorias() {
    var novas = Object.create(null);
    Object.keys(dados.itens).forEach(function (id) { var c = cat(dados.itens[id]); if (!CAT[c]) novas[c] = 1; });
    var l = COMPRAS.categorias.slice(), fim = l.pop();
    return l.concat(Object.keys(novas).sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); }).map(function (c) { return [c, c]; }), [fim]);
  }
  function oca(i) { return dados.ocasioes[i.oca] ? i.oca : ''; }
  function nomeOca(id) { return id ? dados.ocasioes[id].nome : 'Sem ocasião'; }
  // dia da ocasião: 'todos', 'AAAA-MM-DD' ou nada
  function data(id) { var d = id && dados.ocasioes[id] && dados.ocasioes[id].data; return COMPRAS.datas && /^(todos|\d{4}-\d\d-\d\d)$/.test(d || '') ? d : ''; }
  var PER = mapa(COMPRAS.periodos);
  function periodo(id) { var p = id && dados.ocasioes[id] && dados.ocasioes[id].periodo; return COMPRAS.datas && PER[p] ? p : ''; }
  // "Quinta, 31/12, jantar"; o período some quando a ocasião já se chama assim
  function quando(id) {
    var p = PER[periodo(id)] || '', d = dia(id);
    if (p && plano(p) === plano(nomeOca(id))) p = '';
    return d && p ? d + ', ' + p.charAt(0).toLowerCase() + p.slice(1) : d || p;
  }
  var SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function semana(d) { var p = d.split('-'); return new Date(+p[0], p[1] - 1, +p[2]).getDay(); }
  function dia(id, curto) { return textoDia(data(id), curto); }
  function textoDia(d, curto) {
    if (!d || d === 'todos') return d && 'Todos os dias';
    var p = d.split('-'), h = new Date(), falta = Math.round((new Date(+p[0], p[1] - 1, +p[2]) - new Date(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5), dm = p[2] + '/' + p[1];
    if (curto) return dm;
    return (falta === 0 ? 'Hoje' : falta === 1 ? 'Amanhã' : SEMANA[semana(d)]) + ', ' + dm;
  }
  function porCriacao(a, b) { return dados.ocasioes[a].em - dados.ocasioes[b].em; }
  // todos os dias primeiro, depois pela data, e no fim as sem data
  function ocasioes() {
    var k = function (o) { var d = data(o); return d === 'todos' ? '0' : d || '9'; }, ORDEM = COMPRAS.periodos.map(function (p) { return p[0]; });
    var h = function (o) { return data(o) && periodo(o) ? ORDEM.indexOf(periodo(o)) : 99; };
    return Object.keys(dados.ocasioes).sort(function (a, b) { var x = k(a), y = k(b); return x < y ? -1 : x > y ? 1 : h(a) - h(b) || porCriacao(a, b); });
  }
  function plural(n, um, muitos) { return n + ' ' + (n === 1 ? um : muitos); }
  // um desenho por categoria, para achar o item de relance; categoria criada no app usa a etiqueta
  var ICONES = {
    horti: '<path d="M5 19C4.5 10 10 4.5 19.5 4.5 19.5 14 14 19.5 5 19z"/><path d="M4 20.5L13.5 10.5"/>',
    carnes: '<path d="M4 13.5C3 8 7.5 4 13 4.5c5 .4 8 3.6 7.5 7-.4 3-3 3.5-5.5 4s-3 4-6.5 4c-2.8 0-4-3-4.5-6z"/><circle cx="14" cy="10" r="2.2"/><path d="M7.5 15.5c.8-1.2 1.8-2 3-2.300"/>',
    frios: '<path d="M3 12.5L15.5 5c3.3.3 5.5 3.3 5.5 7.5V19H3z"/><path d="M3 12.5h18"/><circle cx="8.5" cy="16" r=".8"/><circle cx="15.5" cy="15.8" r=".8"/>',
    padaria: '<path d="M5 11.5C2 10 3 5 7 5h10c4 0 5 5 2 6.5V19H5z"/><path d="M9.5 9v2.5M14.5 9v2.5"/>',
    mercearia: '<path d="M7.5 3.5h9v3.5h-9z"/><path d="M8 7c-1.5.8-2 1.8-2 3v8.5a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10c0-1.2-.5-2.2-2-3M6 12h12M6 16.5h12"/>',
    bebidas: '<path d="M6 8h12l-1.5 12.5h-9z"/><path d="M12 8l1.5-4.5H17M6.7 13h10.6"/>',
    casa: '<path d="M8 20.5v-7L10 10V7h4v3l2 3.5v7zM10 7V3.5h5L17.5 6"/><path d="M8 15.5h8"/>',
    outros: '<path d="M4 4h7.5l8.5 8.5-7.5 7.5L4 11.5z"/><circle cx="8.3" cy="8.3" r="1"/>'
  };
  function icone(c) { return '<span class="ic ic-' + (ICONES[c] ? c : 'outros') + '" aria-hidden="true"><svg viewBox="0 0 24 24">' + (ICONES[c] || ICONES.outros) + '</svg></span>'; }
  function foto(s) {
    if (COMPRAS.semFoto.indexOf(s) >= 0) return '<span class="foto ini-' + s + '" aria-hidden="true">' + GENTE[s][0] + '</span>';
    return '<img class="foto" alt="" width="30" height="30" src="fotos/' + s + '.jpg">';
  }

  /* Um fogo por ocasião. Cada item ocupa uma fatia dos raios: apagado (ninguém pegou), branco (alguém leva), colorido (comprado). */
  function fogo(ids, cor, claro) {
    var falta = ids.filter(function (id) { return !dados.itens[id].ok; }).length;
    var n = Math.max(ids.length, 1), por = Math.max(1, Math.round(16 / n)), total = n * por, s = '', miolo = claro ? 9 : 15;
    for (var k = 0; k < total; k++) {
      var i = dados.itens[ids[Math.floor(k / por)]], a = k / total * 2 * Math.PI - Math.PI / 2, r = k % 2 ? 24 : 30, c = Math.cos(a), d = Math.sin(a);
      var ok = i && i.ok, dono = i && gente(i).length;
      var tinta = claro ? cor : ok ? cor : '#fff', op = claro || ok ? 1 : dono ? .95 : .38;
      var x = (c * r).toFixed(1), y = (d * r).toFixed(1);
      s += '<g opacity="' + op + '"><path d="M' + (c * miolo).toFixed(1) + ' ' + (d * miolo).toFixed(1) + 'L' + x + ' ' + y + '" stroke="' + tinta + '" stroke-width="' + (ok || claro ? 3 : 1.8) + '" stroke-linecap="round"/><circle cx="' + x + '" cy="' + y + '" r="' + (ok ? 3.4 : 2) + '" fill="' + tinta + '"/></g>';
    }
    return '<svg viewBox="-34 -34 68 68" aria-hidden="true">' + s + (falta ? '<text y="6.5" text-anchor="middle">' + falta + '</text>' : '') + '</svg>';
  }

  function montar() {
    var todos = Object.keys(dados.itens);
    // quem acabou de ser marcado fica no lugar: a lista não pula debaixo do dedo. Só desce ao trocar de visão.
    if (!noFim) { noFim = {}; todos.forEach(function (id) { if (dados.itens[id].ok) noFim[id] = 1; }); }
    var dd = diaAtivo(), ids = todos.filter(function (id) {
      var i = dados.itens[id], g = gente(i);
      if (busca) return bate(i);   // a busca olha a lista inteira, sem os filtros
      if (!noDia(oca(i), dd)) return false;
      if (pref.falta && i.ok) return false;
      if (pref.de === 'livres') return !g.length;
      return pref.de !== 'meus' || g.indexOf(pref.eu) >= 0;
    });
    var chaves;
    if (pref.ver === 'cat') chaves = categorias();
    else if (pref.ver === 'tudo') chaves = [['tudo', 'Lista única']];
    else if (pref.ver === 'oca') chaves = ocasioes().map(function (o) { return [o, nomeOca(o)]; }).concat([['', 'Sem ocasião']]);
    else {
      chaves = COMPRAS.pessoas.slice().sort(function (a, b) { return (b[0] === pref.eu) - (a[0] === pref.eu); }).concat([['', 'Ninguém pegou ainda']]);
      if (pref.de === 'meus' && !busca) chaves = chaves.slice(0, 1);
    }
    grupos = chaves.map(function (c) {
      var l = ids.filter(function (id) {
        var i = dados.itens[id];
        if (pref.ver === 'tudo') return true;
        if (pref.ver === 'cat') return cat(i) === c[0];
        if (pref.ver === 'oca') return oca(i) === c[0];
        return c[0] ? gente(i).indexOf(c[0]) >= 0 : !gente(i).length;
      });
      l.sort(function (a, b) {
        var x = dados.itens[a], y = dados.itens[b];
        return (x.ok && noFim[a] ? 1 : 0) - (y.ok && noFim[b] ? 1 : 0) || (pref.ver === 'cat' || pref.ver === 'tudo' ? x.nome.localeCompare(y.nome, 'pt-BR') : 0) || x.em - y.em;
      });
      // no corredor, o queijo da pizza, do churrasco e do café é uma linha só (enquanto tiver o mesmo dono e situação)
      // na lista única, junta de qualquer ocasião, categoria ou dono; só o que já foi comprado fica em linha à parte
      var juntos = [], ja = {};
      l.forEach(function (id) {
        var i = dados.itens[id], k = produto(i.nome) + '|' + !!i.ok + (pref.ver === 'cat' ? '|' + gente(i).join() : '');
        if ((pref.ver === 'cat' || pref.ver === 'tudo') && ja[k]) ja[k].push(id); else juntos.push(ja[k] = [id]);
      });
      // vale o nome de quem foi cadastrado primeiro
      if (pref.ver === 'tudo') {
        juntos.forEach(function (x) { x.sort(function (a, b) { return dados.itens[a].em - dados.itens[b].em; }); });
        juntos.sort(function (a, b) { var x = dados.itens[a[0]], y = dados.itens[b[0]]; return (x.ok && a.some(function (id) { return noFim[id]; }) ? 1 : 0) - (y.ok && b.some(function (id) { return noFim[id]; }) ? 1 : 0) || x.nome.localeCompare(y.nome, 'pt-BR'); });
      }
      return { chave: c[0], nome: c[0] && c[0] === pref.eu && pref.ver === 'resp' ? c[1] + ' (você)' : c[1], ids: l, juntos: juntos };
    }).filter(function (g) { return g.ids.length || (pref.ver === 'oca' && g.chave && !pref.de && !pref.falta && !busca && noDia(g.chave, dd)); });
  }

  function donos(ids) { return COMPRAS.pessoas.map(function (p) { return p[0]; }).filter(function (s) { return ids.some(function (id) { return gente(dados.itens[id]).indexOf(s) >= 0; }); }); }
  function unicos(l) { return l.filter(function (x, k) { return l.indexOf(x) === k; }); }
  function onde(ids) { return unicos(ids.map(function (id) { return nomeOca(oca(dados.itens[id])); })); }
  function total(ids) { return somaQtd(ids.map(function (id) { return dados.itens[id].qtd; }).filter(Boolean)); }
  // de onde vem o total: "Pizza 2 kg, Churrasco 1 kg e Café da manhã sem quantidade"
  function parcelas(ids) {
    if (ids.length < 2 || !total(ids)) return junta(onde(ids));
    return junta(ids.map(function (id) { return nomeOca(oca(dados.itens[id])) + ' ' + (dados.itens[id].qtd || 'sem quantidade'); }));
  }

  function linha(ids) {
    var i = dados.itens[ids[0]], g = pref.ver === 'tudo' ? donos(ids) : gente(i), meta = [], n = linhas.push(ids) - 1;
    if (pref.ver === 'tudo') {
      meta.push(parcelas(ids));
      var sos = ids.filter(function (id) { return !gente(dados.itens[id]).length; });
      if (g.length && sos.length && !i.ok) meta.push('Sem ninguém para ' + junta(onde(sos)));
    } else if (pref.ver !== 'oca') meta.push(junta(onde(ids)));
    ids.forEach(function (id) { if (dados.itens[id].obs) meta.push(dados.itens[id].obs); });
    if (COMPRAS.extras) meta = meta.concat(extras(ids, pref.ver === 'tudo' || pref.ver === 'resp'));
    var q = total(ids);
    return '<li class="item' + (i.ok ? ' feito' : '') + '" data-ids="' + esc(ids.join(' ')) + '"><label class="marca"><input type="checkbox" data-ok="' + n + '"' + (i.ok ? ' checked' : '') + ' aria-label="' + esc(i.nome) + ', comprado"></label>' +
      '<button type="button" class="abre" data-abre="' + n + '">' + (pref.ver === 'cat' ? '' : icone(cat(i))) + '<span class="a-txt"><span class="nome">' + esc(i.nome) + '</span>' + (q ? ' <span class="qtd">' + esc(q) + '</span>' : '') +
      (meta.length ? '<span class="meta' + (COMPRAS.extras && atrasado(ids) ? ' tarde' : '') + '">' + esc(meta.join('. ')) + '</span>' : '') + (pref.ver === 'cat' ? '' : '<span class="so-leitor">. ' + esc(nomeCat(cat(i))) + '</span>') + '</span></button>' +
      (g.length ? '<button type="button" class="dono' + (g.indexOf(pref.eu) >= 0 ? ' meu' : '') + '" data-abre="' + n + '" aria-label="' + esc(i.nome) + ': quem compra é ' + esc(nomes(g)) + '. Mudar"><span class="fotos">' + g.slice(0, 3).map(foto).join('') + '</span><span>' + (g.length > 1 ? g.length + ' pessoas' : g[0] === pref.eu ? 'Você' : GENTE[g[0]]) + '</span></button>'
        : i.ok ? '' : '<button type="button" class="pega" data-pega="' + n + '" aria-label="Eu levo ' + esc(i.nome) + '"><svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="14"/><path d="M15 9.5v11M9.5 15h11"/></svg></button>') + '</li>';
  }

  /* ---------- modo mercado: só o que falta, por corredor, com letra grande e tela acesa ---------- */
  function desenharMercado() {
    linhas = [];
    var ids = Object.keys(dados.itens).filter(function (id) { var i = dados.itens[id]; return (!i.ok || feitosAqui[id]) && (!mMeus || gente(i).indexOf(pref.eu) >= 0); });
    ids.sort(function (a, b) { return dados.itens[a].em - dados.itens[b].em; });
    var ja = {}, prods = [];
    ids.forEach(function (id) { var k = produto(dados.itens[id].nome); if (ja[k]) ja[k].push(id); else prods.push(ja[k] = [id]); });
    var feito = function (l) { return l.every(function (id) { return dados.itens[id].ok; }); }, faltam = prods.filter(function (l) { return !feito(l); }).length;
    $('#merc-t').textContent = faltam ? (faltam === 1 ? 'Falta 1 produto' : 'Faltam ' + faltam + ' produtos') : 'Tudo comprado';
    $('#merc-todos').setAttribute('aria-pressed', !mMeus); $('#merc-meus').setAttribute('aria-pressed', mMeus);
    var html = categorias().map(function (c) {
      var l = prods.filter(function (x) { return cat(dados.itens[x[0]]) === c[0]; }).sort(function (a, b) { return dados.itens[a[0]].nome.localeCompare(dados.itens[b[0]].nome, 'pt-BR'); });
      if (!l.length) return '';
      return '<section class="grupo"><div class="g-topo">' + icone(c[0]) + '<h2>' + esc(c[1]) + '</h2></div><ul class="itens">' + l.map(function (x) {
        var i = dados.itens[x[0]], n = linhas.push(x) - 1, q = total(x), ok = feito(x), g = donos(x), sem = q ? x.filter(function (id) { return !dados.itens[id].qtd; }) : [], m = [];
        if (g.length && !mMeus) m.push(junta(g.map(function (p) { return GENTE[p]; })));
        if (sem.length) m.push('Falta a quantidade de ' + junta(onde(sem)));
        x.forEach(function (id) { if (dados.itens[id].obs) m.push(dados.itens[id].obs); });
        if (COMPRAS.extras) m = m.concat(extras(x));
        return '<li data-ids="' + esc(x.join(' ')) + '"><label class="m-item' + (ok ? ' feito' : '') + '"><span class="marca"><input type="checkbox" data-ok="' + n + '"' + (ok ? ' checked' : '') + '></span><span class="m-txt"><span class="nome">' + esc(i.nome) + '</span>' + (q ? ' <span class="qtd">' + esc(q) + '</span>' : '') + (m.length ? '<span class="meta">' + esc(m.join('. ')) + '</span>' : '') + '</span></label></li>';
      }).join('') + '</ul></section>';
    }).join('');
    trocar($('#lista'), html || '<p class="vazio">' + (mMeus ? 'Nada seu para comprar. Toque em “De todos” para ver o resto.' : 'Não falta comprar nada.') + '</p>');
  }
  var trava = null;
  function acender() {
    if (!mercado || document.hidden || !navigator.wakeLock) return;
    navigator.wakeLock.request('screen').then(function (t) { if (!mercado) return t.release(); trava = t; }).catch(function () {});
  }
  function modoMercado(sim) {
    if (mercado === sim) return;
    mercado = sim; feitosAqui = {}; noFim = null; semAncora = true;
    if (sim) { mMeus = pref.de === 'meus' && !!pref.eu; posLista = scrollY; fecharBusca(); acender(); }
    else if (trava) { trava.release(); trava = null; }
    document.body.classList.toggle('no-mercado', sim);
    desenhar(); scrollTo(0, sim ? 0 : posLista);
    $(sim ? '#merc-t' : '#mercado').focus({ preventScroll: true });
  }
  var posLista = 0;
  $('#mercado').addEventListener('click', function () { history.pushState({ mercado: 1 }, ''); modoMercado(true); });
  $('#merc-sair').addEventListener('click', function () { if (history.state && history.state.mercado) history.back(); else modoMercado(false); });
  addEventListener('popstate', function () { modoMercado(false); });   // o voltar do celular também sai
  if (history.state && history.state.mercado) history.replaceState(null, '');
  document.addEventListener('visibilitychange', acender);
  $('#merc-todos').addEventListener('click', function () { mMeus = false; semAncora = true; desenhar(); scrollTo(0, 0); });
  $('#merc-meus').addEventListener('click', function () { comigo(function () { mMeus = true; semAncora = true; desenhar(); scrollTo(0, 0); }); });

  // contagem regressiva: em dias, e em horas e minutos no dia 31
  function virada(quando) {
    var h = quando || new Date(), falta = new Date(2027, 0, 1) - h, dias = Math.round((new Date(2026, 11, 31) - new Date(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5), m = Math.ceil(falta / 6e4);
    var x = falta <= 0 ? ['Feliz 2027!', ''] : dias > 1 ? [dias, 'dias para a virada'] : dias === 1 ? ['Amanhã', 'é a virada'] : [(m >= 60 ? Math.floor(m / 60) + 'h ' : '') + (m % 60 || m < 60 ? m % 60 + 'min' : ''), 'para 2027'];
    var t = '<b>' + x[0] + '</b>' + (x[1] ? ' <span>' + x[1] + '</span>' : ''), el = $('#virada');
    if (el._t !== t) { el._t = t; el.innerHTML = t; }
    document.body.classList.toggle('dia-31', dias <= 0);
  }
  setInterval(function () { if (!document.hidden) virada(); }, 15000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) virada(); });

  function desenhar() {
    var tudo = function () { pintar(); depois.forEach(function (f) { f(); }); };
    if (semAncora) { semAncora = false; tudo(); } else manter($('#lista'), tudo);
  }
  function pintar() {
    dados = Banco.visao();
    if (mercado) return desenharMercado();
    montar(); linhas = [];
    var ids = Object.keys(dados.itens), todos = ids.map(function (k) { return dados.itens[k]; });
    var ok = todos.filter(function (i) { return i.ok; }).length, sem = todos.filter(function (i) { return !i.ok && !gente(i).length; }).length;
    var pronto = todos.length && ok === todos.length;
    $('#resumo').textContent = pronto ? 'Tudo comprado!' : ok + ' de ' + todos.length + ' comprados';
    virada();
    document.querySelector('[data-filtro=livres]').textContent = 'Sem ninguém' + (sem ? ' (' + sem + ')' : '');

    $('#eu').className = 'eu' + (pref.eu ? '' : ' ninguem');
    $('#eu').innerHTML = pref.eu ? foto(pref.eu) + '<span><span class="so-leitor">Você é </span>' + GENTE[pref.eu] + '</span>' : 'Quem é você?';

    var ocs = ocasioes(), cor = {};
    ocs.slice().sort(porCriacao).forEach(function (o, k) { cor[o] = k % CORES.length; });   // a cor não muda quando a data muda
    trocar($('#fogos'), ocs.map(function (o) {
      var l = ids.filter(function (id) { return oca(dados.itens[id]) === o; }).sort(function (a, b) { return (dados.itens[b].ok ? 2 : gente(dados.itens[b]).length ? 1 : 0) - (dados.itens[a].ok ? 2 : gente(dados.itens[a]).length ? 1 : 0); });
      var f = l.filter(function (id) { return dados.itens[id].ok; }).length;
      return '<button type="button" class="fogo" data-ir="' + esc(o) + '" aria-label="' + esc(nomeOca(o)) + (quando(o) ? ', ' + quando(o) : '') + ', ' + f + ' de ' + l.length + ' comprados">' + fogo(l, CORES[cor[o]]) + '<span class="rot">' + esc(nomeOca(o)) + '</span>' + (data(o) ? '<span class="rot-d">' + (data(o) === 'todos' ? 'Todo dia' : dia(o, true)) + '</span>' : '') + '</button>';
    }).join(''));

    var e = Banco.estado(), n = Banco.pendentes(), t = '';
    if (e === 'fechado') t = 'A lista compartilhada ainda não foi ligada. O que você mudar fica guardado neste aparelho e sobe sozinho quando ela for ligada.';
    else if (e === 'sem-sinal') t = 'Sem conexão. ' + (n ? (n === 1 ? 'Sua mudança sobe' : 'Suas ' + n + ' mudanças sobem') + ' quando a internet voltar.' : 'Você pode continuar usando a lista.');
    $('#aviso').hidden = !t; if ($('#aviso').textContent !== t) $('#aviso').textContent = t;

    document.querySelectorAll('[data-ver]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.ver === pref.ver); });
    var dd = diaAtivo();
    trocar($('#dias'), diasUsados().map(function (d) { return '<button type="button" data-dia="' + d + '">' + (d === 'sem' ? 'Sem dia' : textoDia(d)) + '</button>'; }).join(''));
    document.querySelectorAll('[data-dia]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.dia === dd); });
    mostrarAtivo();
    document.querySelectorAll('[data-filtro]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.filtro === 'falta' ? pref.falta : pref.de === b.dataset.filtro); });

    var html = grupos.map(function (g, k) {
      var unica = pref.ver === 'tudo', conta = unica ? g.juntos.map(function (l) { return l[0]; }) : g.ids;
      var feitos = conta.filter(function (id) { return dados.itens[id].ok; }).length;
      var pv = COMPRAS.extras && (unica || pref.ver === 'resp' && g.chave) ? previsto(g.ids, unica ? '' : g.chave) : { v: 0 };
      var custo = !pv.v ? '' : unica ? ' Previsto: ' + real(pv.v) + (busca || dd || pref.de || pref.falta ? '' : ', cerca de ' + real(Math.round(pv.v / COMPRAS.pessoas.length)) + ' por pessoa') + (pv.sem ? ', sem contar ' + plural(pv.sem, 'item sem preço', 'itens sem preço') : '') + '.' : 'Previsto: ' + real(pv.v) + (pv.sem ? ', sem contar ' + plural(pv.sem, 'item sem preço', 'itens sem preço') : '') + '.';
      var nota = unica ? 'Cada produto aparece uma vez, com o total ' + (dd && !busca ? dd === 'sem' ? 'das ocasiões sem dia.' : 'das ocasiões deste dia.' : 'de todas as ocasiões.') + custo : custo ? custo : pref.ver === 'oca' && g.chave && dados.ocasioes[g.chave].nota;
      var dt = pref.ver === 'oca' ? quando(g.chave) : '';
      return '<section class="grupo' + (unica ? ' unica' : '') + '" id="g-' + esc(g.chave) + '"><div class="g-topo">' +
        (pref.ver === 'oca' && g.chave ? fogo([], CORES_CLARO[cor[g.chave]], true) : pref.ver === 'resp' && g.chave ? foto(g.chave) : pref.ver === 'cat' ? icone(g.chave) : '') +
        '<h2>' + esc(g.nome) + '</h2><span class="conta">' + (conta.length ? feitos + ' de ' + conta.length : 'nenhum item') + '</span>' +
        (unica ? '' : '<button type="button" class="pontos" data-menu="' + k + '" aria-label="Opções de ' + esc(g.nome) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button>') + '</div>' +
        (nota || dt ? '<p class="g-nota">' + (dt ? '<b class="quando">' + dt + '</b> ' : '') + esc(nota || '') + '</p>' : '') +
        (g.ids.length ? '<ul class="itens">' + g.juntos.map(linha).join('') + '</ul>' : '') + '</section>';
    }).join('');
    if (pref.ver === 'resp' && !dd && !pref.de && !pref.falta && !busca) {
      var parados = COMPRAS.pessoas.filter(function (p) { return !grupos.some(function (g) { return g.chave === p[0]; }); }).map(function (p) { return p[1]; });
      if (parados.length) html += '<p class="sem-nada">Ainda não ' + (parados.length === 1 ? 'pegou' : 'pegaram') + ' nada: ' + esc(junta(parados)) + '.</p>';
    }
    if (busca && !grupos.length) html = '<p class="vazio">Nada com “' + esc(busca) + '” na lista.<br><button type="button" class="link" data-novo-busca>Adicionar “' + esc(busca) + '”</button></p>';
    else if (!grupos.length) html = '<p class="vazio">' + (!todos.length ? 'A lista está vazia.' : dd ? 'Nada ' + (dd === 'sem' ? 'sem dia marcado' : 'para este dia') + (pref.de || pref.falta ? ' com esses filtros.' : '.') : pref.de === 'meus' ? 'Você ' + (pref.falta && todos.some(function (i) { return gente(i).indexOf(pref.eu) >= 0; }) ? 'já comprou tudo o que pegou.' : 'ainda não pegou nada. Toque no + dos itens que vai comprar.') : pref.de === 'livres' ? 'Todos os itens já têm quem compre.' : 'Não falta comprar nada.') + '</p>';
    trocar($('#lista'), html);
    $('#nova-oca').hidden = pref.ver !== 'oca' || !!busca; $('#nova-cat').hidden = pref.ver !== 'cat' || !!busca;
  }

  // só mexe na tela se algo mudou, e devolve o foco a quem usa teclado
  function trocar(el, html) {
    if (el._html === html) return;
    var a = document.activeElement, tem = a && el.contains(a), k = tem && Object.keys(a.dataset)[0], v = k && a.dataset[k];
    var lado = el.scrollLeft;
    el._html = html; el.innerHTML = html;
    if (lado) el.scrollLeft = lado;
    if (!k) return;
    var alvo = Array.prototype.find.call(el.querySelectorAll('button, input'), function (x) { return x.dataset[k] === v; }) || (k === 'pega' && el.querySelector('[data-abre="' + v + '"]'));
    if (alvo) alvo.focus({ preventScroll: true });
  }

  function guardar() { try { localStorage.setItem('reveillon-compras:pref2', JSON.stringify(pref)); } catch (e) {} }
  function guardarPref() { guardar(); noFim = null; semAncora = true; desenhar(); }
  function subir() { var c = $('.controles'), y = $('main').getBoundingClientRect().top + scrollY - c.offsetHeight; if (scrollY > y) scrollTo(0, y); }
  function recado(txt, desfazer) {
    clearTimeout(relogio); desfaz = desfazer || null;
    $('#recado span').textContent = txt; $('#recado button').hidden = !desfazer; $('#recado').hidden = false;
    relogio = setTimeout(function () { $('#recado').hidden = true; }, desfazer ? 10000 : 4000);
  }
  // muda um campo em vários itens de uma vez e sabe voltar
  function mudarCampo(ids, campo, valor, txt) {
    var m = {}, volta = {};
    ids.forEach(function (id) {
      if (!dados.itens[id]) return;
      var antes = dados.itens[id][campo];
      m['itens/' + id + '/' + campo] = valor;
      volta['itens/' + id + '/' + campo] = antes == null ? (campo === 'ok' ? false : '') : antes;
    });
    if (!Object.keys(m).length) return;
    mudar(m);
    if (txt) recado(txt, function () { mudar(volta); });
  }
  function fichas(el, sim) {
    var l = COMPRAS.pessoas.slice(), peso = function (p) { return (sim.indexOf(p[0]) >= 0 ? 0 : 2) + (p[0] === pref.eu ? 0 : 1); };
    if (el.classList.contains('fila')) { l.sort(function (a, b) { return peso(a) - peso(b); }); el.scrollLeft = 0; }   // na faixa, quem já está e você vêm primeiro
    el.innerHTML = l.map(function (p) {
      return '<label><input type="checkbox" value="' + p[0] + '"' + (sim.indexOf(p[0]) >= 0 ? ' checked' : '') + '>' + foto(p[0]) + '<span>' + p[1] + '</span></label>';
    }).join('');
  }
  function marcados(el) { var l = Array.prototype.map.call(el.querySelectorAll(':checked'), function (x) { return x.value; }); return COMPRAS.pessoas.map(function (p) { return p[0]; }).filter(function (p) { return l.indexOf(p) >= 0; }).join(','); }
  function opcoes(l, v) { return l.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function opcoesOca(v) { return opcoes(ocasioes().map(function (o) { return [o, nomeOca(o)]; }).concat([['', 'Sem ocasião'], ['+', 'Criar ocasião…']]), v); }
  function opcoesCat(v) { return opcoes(categorias().concat([['+', 'Criar categoria…']]), v); }
  function escolher(sel, v, nome) {
    if (!Array.prototype.some.call(sel.options, function (o) { return o.value === v; })) sel.add(new Option(nome, v), sel.options[sel.options.length - 1]);
    sel.value = v; sel._antes = v;
  }
  // "Criar…" dentro do seletor: abre o nome por cima e volta com a opção nova já escolhida
  ['#form-novo', '#form-item'].forEach(function (q) {
    var f = $(q).elements;
    [['oca', function (fn) { abrirOca(null, fn); }], ['cat', function (fn) { abrirCat(null, fn); }]].forEach(function (x) {
      var s = f[x[0]];
      s.addEventListener('change', function () {
        if (s.value !== '+') { s._antes = s.value; return; }
        s.value = s._antes;
        x[1](function (v, nome) { escolher(s, v, nome); if (s === $('#form-novo').elements.cat) catManual = catFixa = true; });
      });
    });
  });
  function faisca(x, y) {
    var d = document.createElement('div');
    d.className = 'faisca'; d.style.left = x + 'px'; d.style.top = y + 'px';
    d.innerHTML = fogo([], CORES_CLARO[Math.floor(Math.random() * 5)], true);
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 600);
  }

  /* ---------- quem é você ---------- */
  function comigo(fn) { if (pref.eu) fn(); else perguntar(fn); }
  function perguntar(fn) {
    aoEscolher = fn || null;
    $('#de-gente').innerHTML = COMPRAS.pessoas.map(function (p) { return '<button type="button" data-sou="' + p[0] + '" aria-pressed="' + (p[0] === pref.eu) + '">' + foto(p[0]) + p[1] + '</button>'; }).join('');
    $('#dlg-eu [data-fechar]').textContent = pref.eu ? 'Fechar' : 'Agora não';
    $('#dlg-eu').showModal();
  }
  function marcarTema() { document.querySelectorAll('[data-tema]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.tema === Tema.ler()); }); }
  document.querySelectorAll('[data-tema]').forEach(function (b) { b.addEventListener('click', function () { Tema.mudar(b.dataset.tema); marcarTema(); }); });
  marcarTema();
  $('#eu').addEventListener('click', function () { perguntar(); });
  $('#de-gente').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-sou]');
    if (!b) return;
    pref.eu = b.dataset.sou; guardar(); $('#dlg-eu').close(); desenhar(); trocouEu();
    if (aoEscolher) aoEscolher();
  });
  function pegar(ids) {
    comigo(function () {
      // a pergunta "quem é você" pode ter demorado: só pega o que continua sem dono
      var l = ids.filter(function (id) { return dados.itens[id] && !gente(dados.itens[id]).length; });
      if (l.length) mudarCampo(l, 'resp', pref.eu, unicos(l.map(function (id) { return produto(dados.itens[id].nome); })).length === 1 ? 'Você leva ' + dados.itens[l[0]].nome : 'Você leva ' + l.length + ' itens');
      else recado('Alguém já pegou');
    });
  }

  /* ---------- quantidade: guardada como texto ("2 kg", "1,5 litro", "6 unidades") ---------- */
  function lerQtd(t) {
    var m = /^(\d{1,4}(?:[.,]\d{1,3})?) ?(un|unidades?|kg|l|litros?)$/i.exec((t || '').trim());
    return m && +m[1].replace(',', '.') ? { n: Math.round(+m[1].replace(',', '.') * 1000), m: /^u/i.test(m[2]) ? 'un' : /^k/i.test(m[2]) ? 'kg' : 'l' } : null;
  }
  function textoQtd(n, m) { return String(n / 1000).replace('.', ',') + ' ' + (m === 'kg' ? 'kg' : (m === 'l' ? 'litro' : 'unidade') + (n >= 2000 ? 's' : '')); }
  function qtdDe(f) { var q = lerQtd(f.qn.value + ' ' + f.qm.value); return q ? textoQtd(q.n, q.m) : ''; }
  // o mesmo item em várias ocasiões: soma o que tem a mesma medida
  function somaQtd(l) {
    var t = {}, solto = [];
    l.forEach(function (x) { var q = lerQtd(x); if (q) t[q.m] = (t[q.m] || 0) + q.n; else solto.push(x); });
    return ['kg', 'l', 'un'].filter(function (m) { return t[m]; }).map(function (m) { return textoQtd(t[m], m); }).concat(solto).join(' + ');
  }

  /* ---------- adicionar vários em sequência ---------- */
  var PISTAS = [
    ['bebidas', /\b(sucos?|agua|refri\w*|coca|guarana|cervejas?|vinhos?|espumantes?|champ\w*|gin|vodka|cachaca|energetico|cha|tonica|whisky|licor)\b/],
    ['casa', /\b(gelo|carvao|copos?|pratos?|guardanapos?|papel|detergente|sabao|esponja|sacos? de lixo|talheres|aluminio|fosforos?|velas?|descartave\w*|desinfetante|filme)\b/],
    ['carnes', /\b(carnes?|frangos?|picanha|linguicas?|costela|fraldinha|salmao|peixes?|camarao|camaroes|tender|peru|chester|pernil|lombo|bacalhau|coracao|alcatra|file|bacon|atum)\b/],
    ['frios', /\b(queijos?|leite|manteiga|requeijao|catupiry|presunto|pepperoni|iogurtes?|creme de leite|mussarela|parmesao|ovos?|peito de peru|salame|nata|cream cheese)\b/],
    ['padaria', /\b(paes|pao|bolos?|torradas?|bisnagu\w*|baguetes?|croissants?|panetones?)\b/],
    ['horti', /\b(alface|tomates?|cebolas?|alhos?|batatas?|cenouras?|pepinos?|limao|limoes|laranjas?|bananas?|macas?|uvas?|melancia|melao|abacaxi|mangas?|morangos?|mamao|mamoes|berinjelas?|abobrinhas?|legumes|verduras?|saladas?|cogumelos?|shimeji|cheiro.verde|salsinha|coentro|manjericao|rucula|abacates?|roma|gengibre|hortela|frutas?|pimentao|pimentoes)\b/],
    ['mercearia', /\b(arroz|feijao|lentilhas?|sal|acucar|oleo|azeite|farinha|farofa|macarrao|molhos?|milho|ervilhas?|palmitos?|azeitonas?|cafe|nozes|castanhas?|amendoi\w*|chocolates?|temperos?|vinagre|maionese|ketchup|mostarda|leite condensado|leite de coco|tapioca|nhoque|risoto|uva passa|batata palha)\b/]
  ];
  function palpite(nome) {
    var p = plano(nome), igual = Object.keys(dados.itens).find(function (id) { return plano(dados.itens[id].nome) === p; });
    if (igual) return cat(dados.itens[igual]);
    if (/leite condensado|leite de coco|batata palha|uva passa|molho/.test(p)) return 'mercearia';
    if (/creme de leite|peito de peru/.test(p)) return 'frios';
    var x = PISTAS.find(function (r) { return r[1].test(p); });
    return x ? x[0] : 'outros';
  }
  function abrirNovo(ocaPadrao, catPadrao, nome) {
    var f = $('#form-novo').elements, o = ocaPadrao != null ? ocaPadrao : pref.oca;
    f.nome.value = ''; f.qn.value = ''; f.qm.value = 'un'; f.oca.innerHTML = opcoesOca(dados.ocasioes[o] ? o : ''); f.cat.innerHTML = opcoesCat('outros'); escolher(f.cat, catPadrao || 'outros', nomeCat(catPadrao)); f.oca._antes = f.oca.value;
    catManual = catFixa = !!catPadrao; $('#dn-ja').textContent = '';
    if (nome) { f.nome.value = nome; if (!catPadrao) { var c = palpite(nome); escolher(f.cat, c, nomeCat(c)); } }
    $('#dlg-novo').showModal(); f.nome.focus(); f.nome.dispatchEvent(new Event('input', { bubbles: true }));
  }
  $('#dn-nome').addEventListener('input', function () { if (catManual) return; var c = palpite(this.value); escolher($('#form-novo').elements.cat, c, nomeCat(c)); });
  $('#form-novo').elements.cat.addEventListener('change', function () { catManual = true; if (this.value !== '+') catFixa = false; });
  $('#form-novo').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = this.elements, nome = f.nome.value.trim(), qtd = qtdDe(f), m = {};
    f.nome.focus();
    if (!nome) { $('#dn-ja').textContent = 'Escreva o nome do item.'; return; }
    var igual = Object.keys(dados.itens).some(function (id) { return oca(dados.itens[id]) === f.oca.value && plano(dados.itens[id].nome) === plano(nome); });
    if (igual) { $('#dn-ja').textContent = nome + ' já está em ' + nomeOca(f.oca.value) + '.'; return; }
    m['itens/' + novoId()] = { nome: nome, qtd: qtd, cat: f.cat.value, oca: f.oca.value, resp: pref.de === 'meus' ? pref.eu : '', obs: '', em: Date.now() };
    pref.oca = f.oca.value; guardar(); mudar(m);
    $('#dn-ja').textContent = nome + (qtd ? ', ' + qtd + ',' : '') + ' entrou em ' + nomeOca(f.oca.value) + ', ' + nomeCat(f.cat.value) + '. Pode escrever o próximo.';
    f.nome.value = ''; f.qn.value = ''; f.qm.value = 'un'; catManual = catFixa; $('#dn-dica').innerHTML = '';
  });

  /* ---------- item ---------- */
  function abrirItem(id) {
    var i = dados.itens[id], f = $('#form-item').elements;
    if (!i) return;
    editando = { id: id, antes: i };
    $('#di-t').textContent = i.nome;
    f.nome.value = i.nome; var q = lerQtd(i.qtd); f.qn.value = q ? String(q.n / 1000).replace('.', ',') : ''; f.qm.value = q ? q.m : 'un'; f.obs.value = i.obs || '';
    f.cat.innerHTML = opcoesCat(cat(i)); f.oca.innerHTML = opcoesOca(oca(i)); f.cat._antes = f.cat.value; f.oca._antes = f.oca.value;
    fichas($('#di-gente'), gente(i));
    f.prazo.value = i.prazo || ''; f.local.value = i.local || ''; f.preco.value = preco(i) ? (i.preco / 100).toFixed(2).replace('.', ',') : '';
    $('#di-mais').hidden = !COMPRAS.extras; $('#di-mais').open = !!(i.prazo || i.local || preco(i)); $('#di-erro').textContent = '';
    $('#di-locais').innerHTML = unicos(Object.keys(dados.itens).map(function (k) { return dados.itens[k].local; }).filter(Boolean)).sort().map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('');
    $('#dlg-item').showModal(); $('#dlg-item').scrollTop = 0; f.nome.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function lerItem() {
    var f = $('#form-item').elements;
    var r = { nome: f.nome.value.trim(), qtd: qtdDe(f) || (lerQtd(editando.antes.qtd) ? '' : editando.antes.qtd || ''), cat: f.cat.value, oca: f.oca.value, resp: marcados($('#di-gente')), obs: f.obs.value.trim() };
    if (COMPRAS.extras) { r.prazo = f.prazo.value; r.local = f.local.value.trim(); r.preco = f.preco.value.trim() ? Contas.lerValor(f.preco.value) || -1 : null; }
    return r;
  }
  // só os campos mexidos: duas pessoas editando o mesmo item não se atropelam
  function mexidos() {
    var n = lerItem(), i = editando.antes, a = { nome: i.nome, qtd: i.qtd || '', cat: cat(i), oca: oca(i), resp: '', obs: i.obs || '', prazo: i.prazo || '', local: i.local || '', preco: preco(i) || null }, m = {};
    a.resp = COMPRAS.pessoas.map(function (p) { return p[0]; }).filter(function (s) { return gente(i).indexOf(s) >= 0; }).join(',');
    Object.keys(n).forEach(function (k) { if (n[k] !== a[k]) m['itens/' + editando.id + '/' + k] = n[k]; });
    return m;
  }
  $('#form-item').addEventListener('submit', function (ev) {
    var f = this.elements;
    if (!f.nome.value.trim()) { ev.preventDefault(); f.nome.value = ''; f.nome.reportValidity(); return; }
    var m = mexidos();
    if (m['itens/' + editando.id + '/preco'] < 0) { ev.preventDefault(); $('#di-erro').textContent = 'Escreva o preço só com números, por exemplo 45,90.'; $('#di-mais').open = true; f.preco.focus(); return; }
    if (Object.keys(m).length) mudar(m);
  });
  // o "voltar" do celular fecha a janela: com mudança não salva, avisa antes
  $('#dlg-item').addEventListener('cancel', function (ev) {
    if (!Object.keys(mexidos()).length || $('#di-erro').textContent) return;
    ev.preventDefault(); $('#di-erro').textContent = 'Há mudanças não salvas. Toque em Salvar, ou volte de novo para descartar.';
  });
  $('#di-apagar').addEventListener('click', function () {
    var id = editando.id, i = dados.itens[id] || editando.antes, m = {};
    m['itens/' + id] = null; mudar(m); $('#dlg-item').close();
    recado(i.nome + ' foi apagado', function () { var v = {}; v['itens/' + id] = i; mudar(v); });
  });

  /* ---------- menus ---------- */
  function menu(titulo, ajuda, acoes) {
    $('#dm-t').textContent = titulo; $('#dm-ajuda').textContent = ajuda || '';
    $('#dm-lista').innerHTML = acoes.map(function (a, k) { return '<button type="button" data-k="' + k + '">' + esc(a[0]) + (a[1] ? '<small>' + esc(a[1]) + '</small>' : '') + '</button>'; }).join('');
    $('#dm-lista').onclick = function (ev) { var b = ev.target.closest('button'); if (!b) return; $('#dlg-menu').close(); acoes[b.dataset.k][2](); };
    $('#dlg-menu').showModal();
  }
  function abrirLinha(ids) {
    if (ids.length === 1) return abrirItem(ids[0]);
    var unica = pref.ver === 'tudo', q = total(ids), livres = ids.filter(function (id) { return !dados.itens[id].ok && !gente(dados.itens[id]).length; });
    menu(dados.itens[ids[0]].nome + (unica && q ? ', ' + q : ''), unica ? 'Soma de ' + ids.length + ' itens da lista. Toque em um para editar.' : 'Usado em ' + ids.length + ' ocasiões. Qual você quer editar?', (unica && livres.length ? [['Eu levo' + (livres.length < ids.length ? ' o que está sem ninguém' : ''), junta(onde(livres)), function () { pegar(livres); }]] : []).concat([['Definir quem compra', 'Para todas de uma vez', function () { abrirQuem({ nome: dados.itens[ids[0]].nome, ids: ids }); }]], ids.map(function (id) {
      var i = dados.itens[id];
      return [nomeOca(oca(i)), (unica ? [i.qtd || 'Sem quantidade', nomeCat(cat(i)), nomes(gente(i)) || 'Sem ninguém', i.obs] : [i.qtd, i.obs]).filter(Boolean).join('. ') || 'Sem quantidade', function () { abrirItem(id); }];
    })));
  }
  function abrirMenu(g) {
    var livres = g.ids.filter(function (id) { return !dados.itens[id].ok && !gente(dados.itens[id]).length; }), a = [];
    if (livres.length) a.push([livres.length === 1 ? 'Eu levo o item que está sem ninguém' : 'Eu levo os ' + livres.length + ' itens sem ninguém', '', function () { pegar(livres); }]);
    if (g.ids.length) a.push(['Definir quem compra', 'Para o grupo inteiro', function () { abrirQuem(g); }]);
    if (pref.ver !== 'resp') a.push(['Adicionar itens aqui', '', function () { abrirNovo(pref.ver === 'oca' ? g.chave : null, pref.ver === 'cat' ? g.chave : null); }]);
    if (pref.ver === 'cat' && !CAT[g.chave]) a.push(['Mudar o nome da categoria', '', function () { abrirCat(g.chave); }]);
    if (pref.ver === 'oca' && g.chave) a.push([COMPRAS.datas ? 'Editar nome, dia, período e recado' : 'Editar nome e recado', '', function () { abrirOca(g.chave); }]);
    menu(g.nome, '', a);
  }
  function abrirQuem(g) {
    grupoAberto = g;
    $('#dg-t').textContent = 'Quem compra: ' + g.nome;
    $('#dg-ajuda').textContent = 'Vale para ' + (g.ids.length === 1 ? 'o item' : 'os ' + g.ids.length + ' itens') + ' e substitui quem já estava.';
    fichas($('#dg-gente'), []); $('#dlg-grupo').showModal();
  }
  $('#form-grupo').addEventListener('submit', function () {
    var r = marcados($('#dg-gente')), n = grupoAberto.ids.length;
    mudarCampo(grupoAberto.ids, 'resp', r, plural(n, 'item', 'itens') + (r ? ' com ' + nomes(r.split(',')) : ' sem ninguém'));
  });

  function recusar(campo, txt) {
    campo.setCustomValidity(txt); campo.reportValidity();
    campo.addEventListener('input', function () { campo.setCustomValidity(''); }, { once: true });
  }

  /* ---------- categoria ---------- */
  var editandoCat = null;
  function abrirCat(c, volta) {
    var f = $('#form-cat').elements;
    editandoCat = { de: c, volta: volta };
    $('#dc-t').textContent = c ? 'Mudar o nome da categoria' : 'Nova categoria';
    $('#dc-ajuda').textContent = c ? 'Muda em todos os itens dela.' : volta ? '' : 'Em seguida você adiciona o primeiro item. Categoria sem item não aparece na lista.';
    f.nome.value = c || ''; f.nome.setCustomValidity('');
    $('#dlg-cat').showModal(); f.nome.focus();
  }
  $('#form-cat').addEventListener('submit', function (ev) {
    var f = this.elements, nome = f.nome.value.trim(), e = editandoCat;
    if (!nome) { ev.preventDefault(); f.nome.value = ''; f.nome.reportValidity(); return; }
    var igual = categorias().find(function (c) { return c[0] !== e.de && (plano(c[1]) === plano(nome) || c[0] === plano(nome)); });
    if (igual && e.de) { ev.preventDefault(); recusar(f.nome, 'Já existe a categoria ' + igual[1] + '.'); return; }
    var v = igual ? igual[0] : nome;
    if (e.volta) e.volta(v, nomeCat(v));
    else if (!e.de) { pref.ver = 'cat'; guardarPref(); setTimeout(function () { abrirNovo(null, v); }, 0); }
    else if (nome !== e.de) mudarCampo(Object.keys(dados.itens).filter(function (id) { return cat(dados.itens[id]) === e.de; }), 'cat', nome, 'A categoria agora é ' + nome);
  });

  /* ---------- ocasião ---------- */
  function abrirOca(id, volta) {
    var o = id ? dados.ocasioes[id] : { nome: '', nota: '' }, f = $('#form-oca').elements;
    if (!o) return;
    editandoOca = { id: id, antes: o, volta: volta };
    $('#do-t').textContent = id ? 'Editar ocasião' : 'Nova ocasião';
    f.nome.setCustomValidity(''); f.nome.value = o.nome; f.nota.value = o.nota || ''; var d = data(id); f.quando.value = !d || d === 'todos' ? d : 'dia'; f.dia.value = d && d !== 'todos' ? d : ''; f.dia.setCustomValidity(''); f.periodo.innerHTML = opcoes([['', 'Sem período']].concat(COMPRAS.periodos), periodo(id)); $('#do-datas').hidden = !COMPRAS.datas; $('#do-dia').hidden = f.quando.value !== 'dia'; $('#do-apagar').hidden = !id;
    $('#dlg-oca').showModal();
    (id ? $('#do-t') : f.nome).focus();
  }
  $('#form-oca').elements.quando.addEventListener('change', function () { var f = this.form.elements, sim = this.value === 'dia'; $('#do-dia').hidden = !sim; f.dia.setCustomValidity(''); if (sim) f.dia.focus(); });
  $('#form-oca').addEventListener('submit', function (ev) {
    var f = this.elements, nome = f.nome.value.trim(), nota = f.nota.value.trim(), m = {}, id = editandoOca.id;
    if (!nome) { ev.preventDefault(); f.nome.value = ''; f.nome.reportValidity(); return; }
    var qd = f.quando.value === 'dia' ? f.dia.value : f.quando.value, pe = f.periodo.value;
    if (COMPRAS.datas && f.quando.value === 'dia' && !qd) { ev.preventDefault(); recusar(f.dia, 'Escolha o dia.'); return; }
    var igual = ocasioes().find(function (o) { return o !== id && plano(nomeOca(o)) === plano(nome); });
    if (igual) {
      if (editandoOca.volta) { editandoOca.volta(igual, nomeOca(igual)); return; }
      ev.preventDefault(); recusar(f.nome, 'Já existe a ocasião ' + nomeOca(igual) + '.'); return;
    }
    var criada = id || novoId();
    if (!id) { m['ocasioes/' + criada] = { nome: nome, nota: nota, em: Date.now() }; if (COMPRAS.datas && qd) m['ocasioes/' + criada].data = qd; if (COMPRAS.datas && pe) m['ocasioes/' + criada].periodo = pe; }
    else {
      if (nome !== editandoOca.antes.nome) m['ocasioes/' + id + '/nome'] = nome;
      if (nota !== (editandoOca.antes.nota || '')) m['ocasioes/' + id + '/nota'] = nota;
      if (COMPRAS.datas && qd !== data(id)) m['ocasioes/' + id + '/data'] = qd;
      if (COMPRAS.datas && pe !== periodo(id)) m['ocasioes/' + id + '/periodo'] = pe;
    }
    if (Object.keys(m).length) mudar(m);
    if (editandoOca.volta) { editandoOca.volta(criada, nome); return; }
    if (!id) { pref.ver = 'oca'; pref.dia = pref.de = ''; pref.falta = false; guardarPref(); recado(nome + ' foi criada'); }
  });
  $('#do-apagar').addEventListener('click', function () {
    var id = editandoOca.id, o = dados.ocasioes[id] || editandoOca.antes, m = {};
    m['ocasioes/' + id] = null; mudar(m); $('#dlg-oca').close();
    recado(o.nome + ' foi apagada; os itens continuam na lista', function () { var v = {}; v['ocasioes/' + id] = o; mudar(v); });
  });

  /* ---------- lista e controles ---------- */
  $('#lista').addEventListener('change', function (ev) {
    var ids = linhas[ev.target.dataset.ok];
    if (!ids) return;
    var ok = ev.target.checked, r = ev.target.getBoundingClientRect();
    if (ok && mercado) ids.forEach(function (id) { feitosAqui[id] = 1; });
    if (ok) faisca(r.left + r.width / 2, r.top + r.height / 2);
    mudarCampo(ids, 'ok', ok, ok ? dados.itens[ids[0]].nome + ' comprado' : ids.length > 1 ? dados.itens[ids[0]].nome + ' voltou para a lista' : '');
    if (!ok && ids.length < 2) $('#recado').hidden = true;
  });
  $('#lista').addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    if ('novoBusca' in b.dataset) { var nb = busca; fecharBusca(); abrirNovo(null, null, nb.charAt(0).toUpperCase() + nb.slice(1)); }
    else if (b.dataset.abre) abrirLinha(linhas[b.dataset.abre]);
    else if (b.dataset.pega) pegar(linhas[b.dataset.pega]);
    else if (b.dataset.menu) abrirMenu(grupos[b.dataset.menu]);
  });
  $('#fogos').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-ir]');
    if (!b) return;
    pref.ver = 'oca'; pref.dia = pref.de = ''; pref.falta = false; fecharBusca(); guardarPref();
    var g = document.getElementById('g-' + b.dataset.ir);
    if (g) { document.documentElement.style.setProperty('--topo-fixo', $('.controles').offsetHeight - 8 + 'px'); g.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); g.querySelector('.pontos').focus({ preventScroll: true }); }
  });
  document.querySelectorAll('[data-ver]').forEach(function (b) { b.addEventListener('click', function () { pref.ver = b.dataset.ver; guardarPref(); subir(); }); });
  document.querySelectorAll('[data-filtro]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.dataset.filtro, ir = function () {
        if (f === 'falta') pref.falta = !pref.falta; else pref.de = pref.de === f ? '' : f;
        guardarPref(); subir();
      };
      if (f === 'meus') comigo(ir); else ir();
    });
  });
  $('#dias').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-dia]'); if (!b) return;
    pref.dia = diaAtivo() === b.dataset.dia ? '' : b.dataset.dia; guardarPref(); subir();
  });
  /* ---------- busca ---------- */
  function painel(sim) { $('#painel').hidden = !sim; $('#buscar').setAttribute('aria-expanded', sim); mostrarAtivo(); }
  // com o painel fechado, o filtro ligado continua à vista
  function mostrarAtivo() {
    var dd = diaAtivo(), l = [dd === 'sem' ? 'sem dia' : dd && textoDia(dd).toLowerCase(), pref.de === 'meus' ? 'só os meus' : pref.de === 'livres' ? 'sem ninguém' : '', pref.falta ? 'falta comprar' : ''].filter(Boolean);
    $('#ativo').hidden = !l.length || !$('#painel').hidden; $('#ativo span').textContent = l.length ? 'Filtro: ' + junta(l) : '';
    $('#buscar').classList.toggle('ligado', !!l.length);
  }
  $('#ativo button').addEventListener('click', function () { pref.dia = pref.de = ''; pref.falta = false; guardarPref(); $('#buscar').focus({ preventScroll: true }); });
  function fecharBusca() {
    painel(false); $('#busca').value = '';
    if (busca) { busca = ''; semAncora = true; desenhar(); }
  }
  $('#buscar').addEventListener('click', function () { if ($('#painel').hidden) painel(true); else fecharBusca(); });
  $('#busca').addEventListener('input', function () { busca = this.value.trim(); noFim = null; semAncora = true; desenhar(); subir(); });
  $('#busca').addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.preventDefault(); fecharBusca(); $('#buscar').focus(); } else if (ev.key === 'Enter') this.blur(); });
  $('#busca-x').addEventListener('click', function () { fecharBusca(); $('#buscar').focus(); });

  $('#novo').addEventListener('click', function () { abrirNovo(null, null); });
  $('#nova-oca').addEventListener('click', function () { abrirOca(null); });
  $('#nova-cat').addEventListener('click', function () { abrirCat(null); });
  $('#recado button').addEventListener('click', function () { var d = desfaz; $('#recado').hidden = true; desfaz = null; if (d) d(); });
  document.querySelectorAll('dialog').forEach(function (d) {
    // com a janela aberta, o dedo não rola a lista de trás (o CSS trava; isto cobre iPhones em que só o CSS não basta)
    var y0 = 0, x0 = 0;
    d.addEventListener('touchstart', function (ev) { y0 = ev.touches[0].clientY; x0 = ev.touches[0].clientX; }, { passive: true });
    d.addEventListener('touchmove', function (ev) {
      if (ev.touches.length > 1 || !ev.cancelable || window.visualViewport && visualViewport.scale > 1.01) return;
      var dy = ev.touches[0].clientY - y0, fim = d.scrollHeight - d.clientHeight;
      if (Math.abs(ev.touches[0].clientX - x0) > Math.abs(dy) && ev.target.closest('.fila')) return;   // a faixa de pessoas rola de lado
      if (ev.target === d || fim < 1 || dy > 0 && d.scrollTop <= 0 || dy < 0 && d.scrollTop >= fim - 1) ev.preventDefault();
    }, { passive: false });
    d.querySelector('[data-fechar]').addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (ev) {
      if (ev.target !== d) return;
      if (d.id === 'dlg-item' && Object.keys(mexidos()).length) return;   // toque fora não joga edição fora
      if (d.id === 'dlg-oca' || d.id === 'dlg-cat' || d.id === 'dlg-desp' || d.id === 'dlg-pix' || d.id === 'dlg-grupo') return;
      d.close();
    });
  });
  // teclado aberto: a janela cabe acima dele. O Safari às vezes já desloca a tela (offsetTop);
  // subir o tanto todo de novo jogaria a janela para fora, por isso só sobe o que falta.
  if (window.visualViewport) ['resize', 'scroll'].forEach(function (e) { visualViewport.addEventListener(e, function () {
    var v = visualViewport, t = innerHeight - v.height, r = document.documentElement.style;
    if (v.scale > 1.01 || t < 80) t = 0;
    r.setProperty('--teclado', t + 'px');
    r.setProperty('--sobe', (t ? Math.max(0, t - Math.max(0, v.offsetTop)) : 0) + 'px');
  }); });

  $('#copiar').addEventListener('click', function () {
    if (pref.ver === 'tudo') {
      copiar('*Lista única de compras*\n' + (grupos.length ? grupos[0].juntos : []).map(function (ids) {
        var i = dados.itens[ids[0]], q = total(ids), sem = q ? ids.filter(function (id) { return !dados.itens[id].qtd; }) : [], x = donos(ids).map(function (s) { return GENTE[s]; });
        return (i.ok ? '✅ ' : '▫️ ') + i.nome + (q ? ' ' + q : '') + (sem.length ? ' (falta a quantidade de ' + junta(onde(sem)) + ')' : '') + (x.length ? ': ' + junta(x) : '');
      }).join('\n') + '\n\nhttps://renecastro.com.br/reveillon/', 'Lista única copiada, é só colar no WhatsApp');
      return;
    }
    var t = grupos.filter(function (g) { return g.ids.length; }).map(function (g) {
      return '*' + g.nome.replace(' (você)', '') + '*' + (pref.ver === 'oca' && quando(g.chave) ? ' (' + quando(g.chave).replace(/^(Hoje|Amanhã), /, '') + ')' : '') + '\n' + g.ids.map(function (id) {
        var i = dados.itens[id], x = gente(i).map(function (s) { return GENTE[s]; });
        return (i.ok ? '✅ ' : '▫️ ') + i.nome + (i.qtd ? ' ' + i.qtd : '') + (pref.ver !== 'oca' && oca(i) ? ' (' + nomeOca(oca(i)) + ')' : '') + (pref.ver !== 'resp' && x.length ? ': ' + junta(x) : '');
      }).join('\n');
    }).join('\n\n') + '\n\nhttps://renecastro.com.br/reveillon/';
    copiar(t, 'Lista copiada, é só colar no WhatsApp');
  });
  function copiar(t, ok) {
    var p = navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject();
    p.then(function () { recado(ok); }, function () { recado('Não deu para copiar neste navegador'); });
  }

  // o que a tela de Contas usa daqui
  window.App = {
    CORES: CORES, CORES_CLARO: CORES_CLARO, virada: virada, mercado: function () { return mercado; },
    $: $, esc: esc, GENTE: GENTE, foto: foto, junta: junta, opcoes: opcoes, fichas: fichas, recado: recado, copiar: copiar, menu: menu, trocar: trocar,
    comigo: comigo, perguntar: perguntar, eu: function () { return pref.eu; }, aoTrocarEu: function (f) { trocouEu = f; }, souEu: function (p) { pref.eu = p; guardar(); desenhar(); },
    dados: function () { return dados; }, nomeOca: function (i) { return nomeOca(oca(i)); },
    todoDia: function (o) { return data(o) === 'todos'; },
    manter: manter, aoDesenhar: function (f) { depois.push(f); f(); }, mudar: mudar, produto: produto, plano: plano, lerQtd: lerQtd, qtdDe: qtdDe, plural: plural, gente: gente, unicos: unicos, sujo: function () { return editando && Object.keys(mexidos()).length; }, editando: function () { return editando && editando.id; }, aberta: function () { return !document.body.classList.contains('nas-contas') && !mercado; },
    comprar: function (ids, quem) {
      var m = {};
      ids.forEach(function (id) {
        var i = dados.itens[id];
        if (!i) return;
        if (!i.ok) m['itens/' + id + '/ok'] = true;
        if (!gente(i).length) m['itens/' + id + '/resp'] = quem;
      });
      if (Object.keys(m).length) mudar(m);
    }
  };

  Banco.iniciar(desenhar, function () { recado('Uma mudança não foi aceita: o item pode ter sido apagado por outra pessoa'); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
