/* Ajudas da Lista: item parecido, sugestão de quantidade, o que mudou desde a última visita e convite para instalar. */
(function () {
  var A = window.App, $ = A.$, esc = A.esc, GENTE = A.GENTE, K = 'reveillon-compras:';
  function ler(k, p) { try { var v = JSON.parse(localStorage.getItem(K + k)); return v == null ? p : v; } catch (e) { return p; } }
  function gravar(k, v) { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- item parecido ---------- */
  function distancia(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    var l = []; for (var j = 0; j <= b.length; j++) l[j] = j;
    for (var i = 1; i <= a.length; i++) for (var ant = l[0], k = 1 + 0 * (l[0] = i); k <= b.length; k++) { var x = l[k]; l[k] = Math.min(l[k] + 1, l[k - 1] + 1, ant + (a[i - 1] === b[k - 1] ? 0 : 1)); ant = x; }
    return l[b.length];
  }
  // 0 = mesmo produto, 1 = escrito quase igual, 2 = um nome contém o outro
  function parecido(a, b) {
    if (a === b) return 0;
    var n = Math.min(a.length, b.length);
    if (n >= 5 && distancia(a, b) <= (n >= 9 ? 2 : 1)) return 1;
    var x = a.split(' '), y = b.split(' '), m = x.length < y.length ? x : y, g = m === x ? y : x;
    return m.every(function (p) { return p.length > 2 && g.indexOf(p) >= 0; }) ? 2 : -1;
  }
  function parecidos(nome, menos) {
    var k = A.produto(nome), it = A.dados().itens;
    if (k.length < 3) return [];
    return Object.keys(it).filter(function (id) { return id !== menos; }).map(function (id) { return { i: it[id], g: parecido(k, A.produto(it[id].nome)) }; })
      .filter(function (x) { return x.g >= 0; }).sort(function (a, b) { return a.g - b.g; });
  }
  function avisoParecido(nome, menos) {
    var l = parecidos(nome, menos);
    if (!l.length) return '';
    return 'Já na lista: ' + l.slice(0, 3).map(function (x) { return x.i.nome + ' (' + [A.nomeOca(x.i), x.i.qtd].filter(Boolean).join(', ') + ')'; }).join(', ') + (l.length > 3 ? ' e mais ' + (l.length - 3) : '') + '.' + (l[0].g === 0 ? ' O mesmo nome soma na Lista única.' : ' Se for a mesma coisa, use o mesmo nome.');
  }

  /* ---------- quantidade sugerida: 10 pessoas, uma refeição (bebida: um dia). Ponto de partida, não receita. ---------- */
  var SUG = [
    [/leite condensado|leite de coco/, '2 unidades'], [/creme de leite/, '3 unidades'], [/requeijao/, '2 unidades'], [/catupiry/, '1 kg'], [/manteiga/, '0,5 kg'],
    [/queijo ralado|parmesao/, '0,3 kg'], [/queijo|mussarela/, '0,8 kg', { pizza: '1,5 kg', churrasco: '1 kg', cafe: '0,6 kg' }], [/\bleite\b/, '3 litros'], [/iogurte/, '2 litros'],
    [/pepperoni|presunto|salame|peito de peru/, '0,5 kg'], [/\bovos?\b/, '30 unidades'], [/\bpanetones?\b/, '2 unidades'], [/\bbolos?\b/, '1 unidade'], [/\b(pao|paes)\b/, '20 unidades'],
    [/carne ou frango|\bfrangos?\b|carne moida|\bmoid[ao]/, '2 kg'], [/\bcarnes?\b|picanha|fraldinha|costela|alcatra|contra ?file/, '2,5 kg', { churrasco: '4 kg' }], [/linguica/, '1,5 kg'], [/calabresa/, '1 kg'], [/bacon/, '0,5 kg'],
    [/salmao|bacalhau|\bpeixes?\b|camarao|camaroes/, '2 kg'], [/tender|\bperu\b|pernil|chester|lombo/, '3 kg'],
    [/molho|passata/, '1,5 kg'], [/farinha de rosca/, '0,5 kg'], [/farinha/, '1 kg'], [/farofa|batata palha/, '0,5 kg'], [/risoto|lentilha/, '0,5 kg'], [/\barroz\b|feijao/, '1 kg'], [/nhoque/, '2 kg'], [/macarrao|espaguete|penne/, '1,5 kg'], [/tapioca/, '1 kg'],
    [/\bmilho\b|ervilha/, '3 unidades'], [/palmito|azeitona/, '2 unidades'], [/ketchup|mostarda|maionese/, '1 unidade'], [/amendoim|castanha|nozes/, '0,5 kg'], [/salpicao/, '2 kg'], [/\b(oleo|azeite|vinagre)\b/, '1 litro'], [/\bacucar\b|\bsal\b/, '1 kg'],
    [/\bsucos?\b/, '3 litros'], [/agua com gas/, '6 litros'], [/\bagua\b/, '20 litros'], [/\bcoca\b|guarana|refri|tonica/, '6 litros'], [/cerveja/, '40 unidades'], [/vinho|espumante|champ/, '5 unidades'], [/\bgelo\b/, '10 kg'], [/carvao/, '10 kg'],
    [/cogumelo|shimeji/, '0,6 kg'], [/\btomates?\b|berinjela/, '1,5 kg'], [/cebola|cenoura|pepino|\blima[om]|limoes/, '1 kg'], [/\balhos?\b/, '0,2 kg'], [/\bbatatas?\b/, '2,5 kg'], [/legumes/, '2 kg'], [/salada|alface|rucula/, '3 unidades'],
    [/laranja/, '3 kg'], [/banana/, '2 kg'], [/mamao|mamoes/, '3 unidades'], [/morango/, '1 kg'], [/\buvas?\b/, '1,5 kg'], [/melancia/, '1 unidade'], [/abacaxi|melao/, '2 unidades'], [/\b(macas?|peras?|mangas?|pessegos?)\b/, '10 unidades'], [/\bcafe\b/, '0,5 kg'], [/guardanapo|papel/, '2 unidades']
  ];
  function sugestao(nome, oca) {
    var p = A.plano(nome), s = SUG.find(function (x) { return x[0].test(p); });
    return s ? s[2] && s[2][oca] || s[1] : '';
  }
  function dica(form, caixa, menos) {
    var f = form.elements, n = f.nome.value.trim(), t = n ? avisoParecido(n, menos()) : '', s = n && !f.qn.value ? sugestao(n, f.oca.value) : '';
    var h = (t ? '<p class="ajuda">' + esc(t) + '</p>' : '') + (s ? '<p class="ajuda">Para 10 pessoas em uma refeição: cerca de <b>' + s + '</b>. <button type="button" class="link" data-usar="' + s + '">Usar</button>' + (A.todoDia(f.oca.value) ? ' Como é todos os dias, multiplique pelo número de dias.' : '') + '</p>' : '');
    if (caixa._h !== h) { caixa._h = h; caixa.innerHTML = h; }
  }
  [['#form-novo', '#dn-dica', function () { return ''; }], ['#form-item', '#di-dica', A.editando]].forEach(function (x) {
    var form = $(x[0]), cx = $(x[1]), ver = function () { dica(form, cx, x[2]); };
    form.addEventListener('input', ver); form.addEventListener('change', ver); form.addEventListener('submit', function () { cx._h = null; });
    cx.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-usar]'); if (!b) return;
      var q = A.lerQtd(b.dataset.usar);
      form.elements.qn.value = String(q.n / 1000).replace('.', ','); form.elements.qm.value = q.m; ver(); form.elements.qn.focus();
    });
  });

  /* ---------- preencher as quantidades que faltam, com revisão ---------- */
  function semQtd() { var it = A.dados().itens; return Object.keys(it).filter(function (id) { return !it[id].qtd && !it[id].ok; }).sort(function (a, b) { return it[a].em - it[b].em; }); }
  $('#sugerir').addEventListener('click', function () {
    var it = A.dados().itens, l = semQtd(), com = l.filter(function (id) { return sugestao(it[id].nome, it[id].oca); });
    $('#ds-ajuda').textContent = 'Estimativa para 10 pessoas em uma refeição, ou um dia no caso das bebidas. Desmarque o que não quiser; depois dá para mudar item por item.' + (com.some(function (id) { return A.todoDia(it[id].oca); }) ? ' O que é de todos os dias precisa ser multiplicado pelos dias.' : '') + (l.length > com.length ? ' ' + A.plural(l.length - com.length, 'item ficou', 'itens ficaram') + ' sem sugestão.' : '');
    $('#ds-lista').innerHTML = com.map(function (id) { var s = sugestao(it[id].nome, it[id].oca); return '<label class="c-item"><input type="checkbox" checked value="' + esc(id) + '" data-q="' + s + '"><span class="c-txt">' + esc(it[id].nome) + ' <span class="meta-l">' + esc(A.nomeOca(it[id])) + '</span></span><b>' + s + '</b></label>'; }).join('') || '<p class="ajuda">Nada para sugerir.</p>';
    contar(); $('#dlg-sug').showModal(); $('#dlg-sug').scrollTop = 0;
  });
  function contar() { var n = $('#ds-lista').querySelectorAll(':checked').length; $('#ds-ir').disabled = !n; $('#ds-ir').textContent = n ? 'Preencher ' + n : 'Preencher'; }
  $('#ds-lista').addEventListener('change', contar);
  $('#ds-todos').addEventListener('click', function () { var c = $('#ds-lista').querySelectorAll('input'), sim = !$('#ds-lista').querySelector(':checked'); c.forEach(function (x) { x.checked = sim; }); contar(); });
  $('#form-sug').addEventListener('submit', function () {
    var it = A.dados().itens, m = {}, v = {}, n = 0;
    $('#ds-lista').querySelectorAll(':checked').forEach(function (x) { if (it[x.value] && !it[x.value].qtd) { m['itens/' + x.value + '/qtd'] = x.dataset.q; v['itens/' + x.value + '/qtd'] = ''; n++; } });
    if (n) { A.mudar(m); A.recado(A.plural(n, 'quantidade preenchida', 'quantidades preenchidas'), function () { A.mudar(v); }); }
  });

  /* ---------- o que mudou desde a última visita ---------- */
  var base = ler('visto', null), novas = [], comparou = false, saiu = 0;
  function foto() { var it = A.dados().itens, r = {}; Object.keys(it).forEach(function (id) { var i = it[id]; r[id] = [i.nome, i.qtd || '', i.oca || '', i.resp || '', !!i.ok, [i.cat, i.obs || '', i.prazo || '', i.local || '', i.preco || ''].join('|')]; }); return r; }
  function mudancas() {
    var it = A.dados().itens, agora = foto(), eu = A.eu(), r = [];
    var por = function (id) { return it[id] && GENTE[it[id].por] || ''; }, minha = function (id) { return eu && it[id] && it[id].por === eu; };
    Object.keys(agora).forEach(function (id) {
      var n = agora[id], a = base[id], q = por(id);
      if (minha(id)) return;
      var alguem = q || 'Alguém', o = A.nomeOca(it[id]);
      if (!a) { r.push(['novo', alguem + ' adicionou ' + n[0] + (n[1] ? ', ' + n[1] + ',' : '') + ' em ' + o]); if (!n[4]) return; }
      if (n[4] && !(a && a[4])) { r.push(['comprado', n[0] + ' foi comprado' + (q ? ' (' + q + ')' : '')]); return; }
      if (!a) return;
      if (!n[4] && a[4]) r.push(['mudado', n[0] + ' voltou para a lista' + (q ? ' (' + q + ')' : '')]);
      else if (n[0] !== a[0]) r.push(['mudado', alguem + ' mudou “' + a[0] + '” para “' + n[0] + '”']);
      else if (n[3] !== a[3]) r.push(['mudado', n[3] ? A.junta(A.gente(it[id]).map(function (p) { return GENTE[p]; })) + (n[3].indexOf(',') > 0 ? ' levam ' : ' leva ') + n[0] : n[0] + ' ficou sem ninguém']);
      else if (n[1] !== a[1]) r.push(['mudado', n[0] + (n[1] ? ' agora é ' + n[1] : ' ficou sem quantidade') + (q ? ' (' + q + ')' : '')]);
      else if (n[2] !== a[2]) r.push(['mudado', n[0] + ' foi para ' + o + (q ? ' (' + q + ')' : '')]);
      else if (n[5] !== a[5]) r.push(['mudado', alguem + ' editou ' + n[0]]);
    });
    Object.keys(base).forEach(function (id) { if (!agora[id]) r.push(['apagado', base[id][0] + ' foi apagado']); });
    return r;
  }
  function guardarVisto() { if (Banco.estado() === 'ligado') { base = foto(); gravar('visto', base); } }
  function olhar() {
    if (Banco.estado() === 'ligado') {
      if (base && !comparou) novas = mudancas();   // uma vez, na primeira carga completa da visita
      if (!document.hidden) guardarVisto();     // daqui em diante, o que aparece na tela já foi visto
      comparou = true;
    }
    var c = $('#novid'), conta = { novo: 0, comprado: 0, mudado: 0, apagado: 0 };
    novas.forEach(function (x) { conta[x[0]]++; });
    c.hidden = !novas.length;
    if (novas.length) $('#nv-t').textContent = 'Desde sua última visita: ' + A.junta([[conta.novo, 'novo', 'novos'], [conta.comprado, 'comprado', 'comprados'], [conta.mudado, 'mudado', 'mudados'], [conta.apagado, 'apagado', 'apagados']].filter(function (x) { return x[0]; }).map(function (x) { return A.plural(x[0], x[1], x[2]); })) + '.';
    $('#sugerir').hidden = !semQtd().length;
    $('#inst').hidden = !!novas.length || !convite;
    var it = A.dados().itens, eu = A.eu();
    $('#dica').hidden = !!novas.length || !!convite || !!ler('sem-dica', 0) || !Object.keys(it).length || !!eu && Object.keys(it).some(function (id) { return A.gente(it[id]).indexOf(eu) >= 0; });
  }
  $('#nv-ver').addEventListener('click', function () {
    $('#dw-lista').innerHTML = novas.map(function (x) { return '<li>' + esc(x[1]) + '</li>'; }).join('');
    $('#dlg-novid').showModal(); $('#dlg-novid').scrollTop = 0;
  });
  $('#dica-ok').addEventListener('click', function () { gravar('sem-dica', 1); olhar(); });
  function visto() { novas = []; olhar(); }
  $('#nv-ok').addEventListener('click', visto);
  $('#dlg-novid').addEventListener('close', visto);
  // o que eu vi até sair é a base da próxima visita
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { saiu = Date.now(); guardarVisto(); }
    else if (Date.now() - saiu > 6e5) { var espera = Banco.lido(); var ver = setInterval(function () { if (Banco.lido() !== espera) { clearInterval(ver); comparou = false; olhar(); } }, 300); setTimeout(function () { clearInterval(ver); }, 20000); }
  });
  addEventListener('pagehide', guardarVisto);

  /* ---------- instalar ---------- */
  var convite = '', pedido = null, visitas = ler('visitas', 0) + 1;
  gravar('visitas', visitas);
  var solto = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (solto && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});   // app instalado: pede para o celular não apagar os dados
  function convidar(tipo) {
    if (solto || visitas < 2 || ler('sem-convite', 0)) return;
    convite = tipo; $('#inst-ir').textContent = tipo === 'botao' ? 'Instalar' : 'Como instalar'; olhar();
  }
  addEventListener('beforeinstallprompt', function (ev) { ev.preventDefault(); pedido = ev; convidar('botao'); });
  addEventListener('appinstalled', function () { convite = ''; gravar('sem-convite', 1); olhar(); });
  $('#inst-ir').addEventListener('click', function () {
    if (convite === 'botao' && pedido) { pedido.prompt(); pedido = null; convite = ''; olhar(); return; }
    A.menu('Instalar no iPhone', 'No Safari, toque em Compartilhar (o quadrado com a seta para cima) e escolha “Adicionar à Tela de Início”. Na primeira vez pelo ícone, escolha seu nome de novo.', [['Entendi', '', function () { convite = ''; gravar('sem-convite', 1); olhar(); }]]);
  });
  $('#inst-nao').addEventListener('click', function () { convite = ''; gravar('sem-convite', 1); olhar(); });

  /* ---------- versão nova ----------
     Ao abrir ou voltar para o app, confere se saiu versão nova e recarrega sozinho. No meio de alguma coisa, só avisa. */
  function versao(t) { return +(/app\.js\?v=(\d+)/.exec(t) || [])[1] || 0; }
  var minha = versao(document.querySelector('script[src*="app.js"]').getAttribute('src'));
  function atualizar(v) {
    try { sessionStorage.setItem(K + 'foi', v); } catch (e) {}
    var sw = navigator.serviceWorker, vai = function () { location.reload(); };
    if (sw && sw.controller) Promise.race([sw.getRegistration().then(function (r) { return r && r.update(); }), new Promise(function (ok) { setTimeout(ok, 3000); })]).then(vai, vai); else vai();
  }
  function ocupado() { var a = document.activeElement; return !!document.querySelector('dialog[open]') || A.mercado() || !$('#recado').hidden || !!a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName); }
  function dizer(t, botao, fn) { $('#ver-t').textContent = 'Versão ' + minha + '. ' + t; $('#ver-ir').hidden = !botao; $('#ver-ir').textContent = botao || ''; $('#ver-ir').onclick = fn || null; }
  function conferir(sozinho) {
    if (document.hidden) return;
    dizer('Conferindo…');
    fetch(location.pathname + '?conferir=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
      var v = versao(t), foi = 0;
      try { foi = +sessionStorage.getItem(K + 'foi') || 0; } catch (e) {}
      if (!v) throw 0;
      if (v <= minha) { dizer('É a mais recente.'); return; }
      dizer('Saiu a versão ' + v + '.', 'Atualizar', function () { dizer('Atualizando…'); atualizar(v); });
      if (sozinho && foi !== v && !ocupado()) atualizar(v);   // uma vez por versão, para nunca ficar recarregando
      else { $('#versao').hidden = false; $('#versao-ir').onclick = function () { atualizar(v); }; }
    }).catch(function () { dizer('Sem internet para conferir se é a mais recente.', 'Tentar de novo', function () { conferir(false); }); });
  }
  $('#eu').addEventListener('click', function () { conferir(false); });
  var anterior = ler('versao', 0);
  gravar('versao', minha);
  if (anterior && anterior < minha) A.recado('App atualizado para a versão ' + minha);
  conferir(true);
  document.addEventListener('visibilitychange', function () { conferir(true); });
  setInterval(function () { conferir(false); }, 6e5);

  A.aoDesenhar(olhar);
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) convidar('iphone');
})();
