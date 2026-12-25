(function () {
  var $ = function (s) { return document.querySelector(s); };
  var CAT = mapa(COMPRAS.categorias), GENTE = mapa(COMPRAS.pessoas);
  var pref = { ver: 'cat', pessoa: '', falta: false };
  try { Object.assign(pref, JSON.parse(localStorage.getItem('reveillon-compras:pref')) || {}); } catch (e) {}
  var dados = { itens: {}, ocasioes: {} }, grupos = [], editando = null, editandoOca = null, grupoAberto = null, desfaz = null, relogio = null;

  function mapa(l) { var m = {}; l.forEach(function (x) { m[x[0]] = x[1]; }); return m; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function gente(i) { return String(i.resp || '').split(',').filter(function (s) { return GENTE[s]; }); }
  function nomes(l) { l = l.map(function (s) { return GENTE[s]; }); return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || ''; }
  function cat(i) { return CAT[i.cat] ? i.cat : 'outros'; }
  function oca(i) { return dados.ocasioes[i.oca] ? i.oca : ''; }
  function nomeOca(id) { return id ? dados.ocasioes[id].nome : 'Sem ocasião'; }
  function ocasioes() { return Object.keys(dados.ocasioes).sort(function (a, b) { return dados.ocasioes[a].em - dados.ocasioes[b].em; }); }
  function foto(s) {
    if (COMPRAS.semFoto.indexOf(s) >= 0) return '<span class="foto mais" aria-hidden="true">' + GENTE[s][0] + '</span>';
    return '<img class="foto" alt="" width="30" height="30" src="fotos/' + s + '.jpg">';
  }

  function montar() {
    var ids = Object.keys(dados.itens).filter(function (id) {
      var i = dados.itens[id], g = gente(i);
      if (pref.falta && i.ok) return false;
      if (pref.pessoa === '-') return !g.length;
      return !pref.pessoa || g.indexOf(pref.pessoa) >= 0;
    });
    var chaves;
    if (pref.ver === 'cat') chaves = COMPRAS.categorias.map(function (c) { return [c[0], c[1]]; });
    else if (pref.ver === 'oca') chaves = ocasioes().map(function (o) { return [o, nomeOca(o)]; }).concat([['', 'Sem ocasião']]);
    else chaves = [['', 'Sem responsável']].concat(COMPRAS.pessoas);
    if (pref.ver === 'resp' && pref.pessoa) chaves = chaves.filter(function (c) { return c[0] === (pref.pessoa === '-' ? '' : pref.pessoa); });
    grupos = chaves.map(function (c) {
      var l = ids.filter(function (id) {
        var i = dados.itens[id];
        if (pref.ver === 'cat') return cat(i) === c[0];
        if (pref.ver === 'oca') return oca(i) === c[0];
        return c[0] ? gente(i).indexOf(c[0]) >= 0 : !gente(i).length;
      });
      // por categoria, nome iguais ficam juntos (queijo da pizza, do churrasco, do café); no resto, a ordem da lista
      l.sort(function (a, b) {
        var x = dados.itens[a], y = dados.itens[b];
        return (x.ok ? 1 : 0) - (y.ok ? 1 : 0) || (pref.ver === 'cat' ? x.nome.localeCompare(y.nome, 'pt-BR') : 0) || x.em - y.em;
      });
      return { chave: c[0], nome: c[1], ids: l };
    }).filter(function (g) { return g.ids.length || (pref.ver === 'oca' && g.chave && !pref.pessoa && !pref.falta); });
  }

  function linha(id) {
    var i = dados.itens[id], g = gente(i), meta = [];
    if (pref.ver !== 'oca') meta.push(nomeOca(oca(i)));
    if (pref.ver !== 'cat') meta.push(CAT[cat(i)]);
    if (i.obs) meta.push(i.obs);
    return '<li class="item' + (i.ok ? ' feito' : '') + '"><label class="marca"><input type="checkbox" data-ok="' + esc(id) + '"' + (i.ok ? ' checked' : '') + ' aria-label="' + esc(i.nome) + ' comprado"></label>' +
      '<button type="button" class="abre" data-abre="' + esc(id) + '"><span><span class="nome">' + esc(i.nome) + '</span>' + (i.qtd ? '<span class="qtd">' + esc(i.qtd) + '</span>' : '') +
      '<span class="meta">' + esc(meta.join(' · ')) + '</span></span>' +
      (g.length ? '<span class="fotos">' + g.slice(0, 3).map(foto).join('') + (g.length > 3 ? '<span class="foto mais">+' + (g.length - 3) + '</span>' : '') + '<span class="so-leitor">Compra: ' + esc(nomes(g)) + '</span></span>'
        : '<span class="sem">Quem compra?</span>') + '</button></li>';
  }

  function desenhar() {
    dados = Banco.visao();
    montar();
    var todos = Object.keys(dados.itens).map(function (k) { return dados.itens[k]; });
    var ok = todos.filter(function (i) { return i.ok; }).length, sem = todos.filter(function (i) { return !gente(i).length; }).length;
    $('#resumo').textContent = ok + ' de ' + todos.length + ' itens comprados' + (sem ? ', ' + sem + ' sem responsável' : '');
    $('#barra').style.width = (todos.length ? ok / todos.length * 100 : 0) + '%';

    var e = Banco.estado(), n = Banco.pendentes(), t = '';
    if (e === 'fechado') t = 'A lista compartilhada ainda não foi ligada. O que você mudar fica guardado neste aparelho e sobe sozinho quando ela for ligada.';
    else if (e === 'sem-sinal') t = 'Sem conexão.' + (n ? ' ' + (n === 1 ? '1 mudança sua vai subir' : n + ' mudanças suas vão subir') + ' quando a internet voltar.' : ' Você pode continuar usando a lista.');
    $('#aviso').hidden = !t; if ($('#aviso').textContent !== t) $('#aviso').textContent = t;

    document.querySelectorAll('[data-ver]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.ver === pref.ver); });
    $('#f-pessoa').value = pref.pessoa; $('#f-falta').checked = pref.falta;

    // refaz a lista sem perder o foco de quem usa teclado
    var a = document.activeElement, foco = a && a.closest('#lista') && Object.keys(a.dataset)[0], valor = foco && a.dataset[foco];
    $('#lista').innerHTML = grupos.map(function (g, k) {
      var feitos = g.ids.filter(function (id) { return dados.itens[id].ok; }).length;
      var nota = pref.ver === 'oca' && g.chave && dados.ocasioes[g.chave].nota;
      return '<section class="grupo"><div class="g-topo"><h2>' + esc(g.nome) + '</h2><span>' + (g.ids.length ? feitos + ' de ' + g.ids.length : 'nenhum item') + '</span></div>' +
        (nota ? '<p class="g-nota">' + esc(nota) + '</p>' : '') +
        '<div class="g-acoes"><button type="button" class="link" data-mais="' + k + '">Adicionar aqui</button>' +
        (pref.ver !== 'resp' && g.ids.length ? '<button type="button" class="link" data-quem="' + k + '">Definir quem compra</button>' : '') +
        (pref.ver === 'oca' && g.chave ? '<button type="button" class="link" data-oca="' + esc(g.chave) + '">Editar</button>' : '') + '</div>' +
        (g.ids.length ? '<ul class="itens">' + g.ids.map(linha).join('') + '</ul>' : '') + '</section>';
    }).join('') || '<p class="vazio">' + (todos.length ? 'Nenhum item com esse filtro.' : 'A lista está vazia.') + '</p>';
    if (foco) { var alvo = Array.prototype.find.call(document.querySelectorAll('#lista button, #lista input'), function (x) { return x.dataset[foco] === valor; }); if (alvo) alvo.focus({ preventScroll: true }); }
  }

  function guardarPref() { try { localStorage.setItem('reveillon-compras:pref', JSON.stringify(pref)); } catch (e) {} desenhar(); }
  function recado(txt, desfazer) {
    clearTimeout(relogio); desfaz = desfazer || null;
    $('#recado span').textContent = txt; $('#recado button').hidden = !desfazer; $('#recado').hidden = false;
    relogio = setTimeout(function () { $('#recado').hidden = true; }, desfazer ? 7000 : 3500);
  }
  function fichas(el, marcados) {
    el.innerHTML = COMPRAS.pessoas.map(function (p) {
      return '<label><input type="checkbox" value="' + p[0] + '"' + (marcados.indexOf(p[0]) >= 0 ? ' checked' : '') + '>' + foto(p[0]) + p[1] + '</label>';
    }).join('');
  }
  function marcados(el) { return Array.prototype.map.call(el.querySelectorAll(':checked'), function (x) { return x.value; }).join(','); }
  function opcoes(l, v) { return l.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }

  /* ---------- item ---------- */
  function abrirItem(id, padrao) {
    var i = id ? dados.itens[id] : Object.assign({ nome: '', qtd: '', cat: 'outros', oca: '', resp: '', obs: '' }, padrao);
    if (!i) return;
    editando = { id: id, antes: i };
    var f = $('#form-item').elements;
    $('#di-t').textContent = id ? 'Editar item' : 'Adicionar item';
    f.nome.value = i.nome; f.qtd.value = i.qtd || ''; f.obs.value = i.obs || '';
    f.cat.innerHTML = opcoes(COMPRAS.categorias, cat(i));
    f.oca.innerHTML = opcoes([['', 'Sem ocasião']].concat(ocasioes().map(function (o) { return [o, nomeOca(o)]; })), oca(i));
    fichas($('#di-gente'), gente(i));
    $('#di-apagar').hidden = !id;
    $('#dlg-item').showModal();
    $('#dlg-item').scrollTop = 0;
    if (!id) f.nome.focus(); else $('#di-t').focus();
  }
  $('#form-item').addEventListener('submit', function (ev) {
    var f = this.elements, nome = f.nome.value.trim();
    if (!nome) { ev.preventDefault(); f.nome.value = ''; f.nome.reportValidity(); return; }
    var n = { nome: nome, qtd: f.qtd.value.trim(), cat: f.cat.value, oca: f.oca.value, resp: marcados($('#di-gente')), obs: f.obs.value.trim() };
    var m = {}, id = editando.id;
    if (!id) { n.em = Date.now(); m['itens/' + novoId()] = n; }
    // só os campos mexidos: duas pessoas editando o mesmo item não se atropelam
    else Object.keys(n).forEach(function (k) { if (n[k] !== (editando.antes[k] || '')) m['itens/' + id + '/' + k] = n[k]; });
    if (Object.keys(m).length) Banco.mudar(m);
    if (!id) recado(nome + ' entrou na lista');
  });
  $('#di-apagar').addEventListener('click', function () {
    var id = editando.id, i = dados.itens[id] || editando.antes, m = {};
    m['itens/' + id] = null; Banco.mudar(m); $('#dlg-item').close();
    recado(i.nome + ' foi apagado', function () { var v = {}; v['itens/' + id] = i; Banco.mudar(v); });
  });

  /* ---------- ocasião ---------- */
  function abrirOca(id) {
    var o = id ? dados.ocasioes[id] : { nome: '', nota: '' }, f = $('#form-oca').elements;
    if (!o) return;
    editandoOca = { id: id, antes: o };
    $('#do-t').textContent = id ? 'Editar ocasião' : 'Nova ocasião';
    f.nome.value = o.nome; f.nota.value = o.nota || ''; $('#do-apagar').hidden = !id;
    $('#dlg-oca').showModal();
    if (!id) f.nome.focus();
  }
  $('#form-oca').addEventListener('submit', function (ev) {
    var f = this.elements, nome = f.nome.value.trim(), nota = f.nota.value.trim(), m = {}, id = editandoOca.id;
    if (!nome) { ev.preventDefault(); f.nome.value = ''; f.nome.reportValidity(); return; }
    if (!id) m['ocasioes/' + novoId()] = { nome: nome, nota: nota, em: Date.now() };
    else {
      if (nome !== editandoOca.antes.nome) m['ocasioes/' + id + '/nome'] = nome;
      if (nota !== (editandoOca.antes.nota || '')) m['ocasioes/' + id + '/nota'] = nota;
    }
    if (Object.keys(m).length) Banco.mudar(m);
    if (!id) { pref.ver = 'oca'; guardarPref(); recado(nome + ' foi criada'); }
  });
  $('#do-apagar').addEventListener('click', function () {
    var id = editandoOca.id, o = dados.ocasioes[id] || editandoOca.antes, m = {};
    m['ocasioes/' + id] = null; Banco.mudar(m); $('#dlg-oca').close();
    recado(o.nome + ' foi apagada; os itens continuam na lista', function () { var v = {}; v['ocasioes/' + id] = o; Banco.mudar(v); });
  });

  /* ---------- quem compra o grupo inteiro ---------- */
  $('#form-grupo').addEventListener('submit', function () {
    var r = marcados($('#dg-gente')), m = {}, volta = {};
    grupoAberto.ids.forEach(function (id) {
      if (!dados.itens[id]) return;
      m['itens/' + id + '/resp'] = r; volta['itens/' + id + '/resp'] = dados.itens[id].resp || '';
    });
    var n = Object.keys(m).length;
    if (!n) return;
    Banco.mudar(m);
    recado((n === 1 ? '1 item' : n + ' itens') + (r ? ' com ' + nomes(r.split(',')) : ' sem responsável'), function () { Banco.mudar(volta); });
  });

  /* ---------- lista e controles ---------- */
  $('#lista').addEventListener('change', function (ev) {
    var id = ev.target.dataset.ok;
    if (!id) return;
    var m = {}, ok = ev.target.checked, nome = dados.itens[id].nome;
    m['itens/' + id + '/ok'] = ok; Banco.mudar(m);
    if (ok) recado(nome + ' comprado', function () { var v = {}; v['itens/' + id + '/ok'] = false; Banco.mudar(v); });
  });
  $('#lista').addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.abre) abrirItem(b.dataset.abre);
    else if (b.dataset.oca) abrirOca(b.dataset.oca);
    else if (b.dataset.mais) {
      var g = grupos[b.dataset.mais], p = { resp: GENTE[pref.pessoa] ? pref.pessoa : '' };
      p[pref.ver] = g.chave;
      if (pref.ver === 'oca' && g.chave === 'bebidas') p.cat = 'bebidas';
      if (pref.ver === 'oca' && g.chave === 'frutas') p.cat = 'horti';
      abrirItem(null, p);
    } else if (b.dataset.quem) {
      grupoAberto = grupos[b.dataset.quem];
      $('#dg-t').textContent = 'Quem compra: ' + grupoAberto.nome;
      fichas($('#dg-gente'), []);
      $('#dlg-grupo').showModal();
    }
  });
  document.querySelectorAll('[data-ver]').forEach(function (b) { b.addEventListener('click', function () { pref.ver = b.dataset.ver; guardarPref(); }); });
  $('#f-pessoa').innerHTML = opcoes([['', 'Todo mundo'], ['-', 'Sem responsável']].concat(COMPRAS.pessoas), '');
  $('#f-pessoa').addEventListener('change', function () { pref.pessoa = this.value; guardarPref(); });
  $('#f-falta').addEventListener('change', function () { pref.falta = this.checked; guardarPref(); });
  $('#novo').addEventListener('click', function () { abrirItem(null, { resp: GENTE[pref.pessoa] ? pref.pessoa : '' }); });
  $('#nova-oca').addEventListener('click', function () { abrirOca(null); });
  $('#recado button').addEventListener('click', function () { var d = desfaz; $('#recado').hidden = true; desfaz = null; if (d) d(); });
  document.querySelectorAll('dialog').forEach(function (d) {
    d.querySelector('[data-fechar]').addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (ev) { if (ev.target === d) d.close(); });
  });

  $('#copiar').addEventListener('click', function () {
    var t = grupos.filter(function (g) { return g.ids.length; }).map(function (g) {
      return '*' + g.nome + '*\n' + g.ids.map(function (id) {
        var i = dados.itens[id], x = gente(i);
        return (i.ok ? '✅ ' : '▫️ ') + i.nome + (i.qtd ? ' ' + i.qtd : '') + (pref.ver !== 'oca' && oca(i) ? ' (' + nomeOca(oca(i)) + ')' : '') + (pref.ver !== 'resp' && x.length ? ': ' + nomes(x) : '');
      }).join('\n');
    }).join('\n\n') + '\n\nhttps://renecastro.com.br/reveillon/';
    var p = navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject();
    p.then(function () { recado('Lista copiada, é só colar no WhatsApp'); }, function () { recado('Não deu para copiar neste navegador'); });
  });

  Banco.iniciar(desenhar, function () { recado('Uma mudança não foi aceita: o item pode ter sido apagado por outra pessoa'); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
