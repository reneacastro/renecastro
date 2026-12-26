/* Sincronização com o Firebase Realtime Database pela API REST (sem SDK).
   - cada mudança é {caminho: valor} e vai para uma fila guardada no aparelho: sem sinal no mercado, nada se perde;
   - as mudanças dos outros chegam por EventSource;
   - o que aparece na tela = o que o banco tem + a fila que ainda não subiu. */
window.Banco = (function () {
  var URL_BANCO = COMPRAS.banco, K = 'reveillon-compras:';
  var servidor = ler('servidor', null), fila = ler('fila', []);
  var estado = 'ligando', lido = 0, fluxo = null, enviando = false, espera = null, avisar = function () {}, recusou = function () {};

  function ler(k, padrao) { try { var v = JSON.parse(localStorage.getItem(K + k)); return v == null ? padrao : v; } catch (e) { return padrao; } }
  function gravar(k, v) { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) {} }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }

  // põe um valor num caminho; null apaga, e galho vazio some (como no Firebase)
  function por(arv, caminho, valor) {
    var p = caminho.split('/').filter(Boolean);
    if (!p.length) return valor || {};
    var trilha = [arv], o = arv;
    for (var i = 0; i < p.length - 1; i++) {
      if (!o[p[i]] || typeof o[p[i]] !== 'object') o[p[i]] = {};
      o = o[p[i]]; trilha.push(o);
    }
    if (valor === null) delete o[p[i]]; else o[p[i]] = valor;
    for (; i > 0 && !Object.keys(trilha[i]).length; i--) delete trilha[i - 1][p[i - 1]];
    return arv;
  }
  function aplicar(arv, muda, raiz) {
    Object.keys(muda).forEach(function (c) { arv = por(arv, (raiz || '') + '/' + c, muda[c]); });
    return arv;
  }
  function visao() {
    var v = copia(servidor && servidor.semeado ? servidor : COMPRAS.semente);
    fila.forEach(function (m) { v = aplicar(v, copia(m)); });
    // mudança na fila sobre item que outra pessoa apagou não ressuscita o item pela metade
    ['itens', 'ocasioes'].forEach(function (g) {
      v[g] = v[g] || {};
      Object.keys(v[g]).forEach(function (id) { if (!v[g][id].nome) delete v[g][id]; });
    });
    return v;
  }
  function mudarEstado(e) { estado = e; avisar(); }

  function mandar(muda) {
    return fetch(URL_BANCO + '.json?print=silent', { method: 'PATCH', body: JSON.stringify(muda) });
  }
  function maisTarde(ms) { clearTimeout(espera); espera = setTimeout(ligar, ms); }

  function ligar() {
    clearTimeout(espera);
    if (fluxo) { fluxo.close(); fluxo = null; }
    fetch(URL_BANCO + '.json', { cache: 'no-store' }).then(function (r) {
      if (r.status === 401 || r.status === 403) { mudarEstado('fechado'); maisTarde(30000); return; }
      if (!r.ok) throw new Error(r.status);
      return r.json().then(function (d) {
        servidor = d || {};
        if (servidor.semeado) return;
        // se dois aparelhos semearem juntos, a regra do banco recusa o segundo; por isso relê em vez de supor
        return mandar(achatar(COMPRAS.semente)).then(function () {
          return fetch(URL_BANCO + '.json', { cache: 'no-store' });
        }).then(function (r2) { if (!r2.ok) throw new Error(r2.status); return r2.json(); }).then(function (d2) {
          servidor = d2 || {};
          if (!servidor.semeado) throw new Error('não semeou');
        });
      }).then(function () { lido++; gravar('servidor', servidor); mudarEstado('ligado'); ouvir(); enviar(); });
    }).catch(function () { mudarEstado('sem-sinal'); maisTarde(8000); });
  }
  function achatar(s) {
    var m = { semeado: Date.now() };
    ['itens', 'ocasioes'].forEach(function (g) { Object.keys(s[g]).forEach(function (id) { m[g + '/' + id] = s[g][id]; }); });
    return m;
  }

  function ouvir() {
    var f = fluxo = new EventSource(URL_BANCO + '.json');
    function chegou(parcial) {
      return function (ev) {
        if (f !== fluxo) return;
        var d = JSON.parse(ev.data);
        servidor = servidor || {};
        if (parcial) servidor = aplicar(servidor, d.data || {}, d.path);
        else servidor = por(servidor, d.path, d.data);
        gravar('servidor', servidor);
        estado = 'ligado'; avisar();
      };
    }
    f.addEventListener('put', chegou(false));
    f.addEventListener('patch', chegou(true));
    f.addEventListener('cancel', function () { if (f === fluxo) ligar(); });
    f.onerror = function () {
      if (f !== fluxo) return;
      f.close(); fluxo = null;
      mudarEstado('sem-sinal'); maisTarde(3000);
    };
  }

  function enviar() {
    if (enviando || !fila.length || estado !== 'ligado') return;
    enviando = true;
    var m = fila[0];
    mandar(m).then(function (r) {
      if (!r.ok && r.status !== 400 && r.status !== 401 && r.status !== 403) throw new Error(r.status);
      fila.shift(); gravar('fila', fila);
      if (r.ok) { servidor = aplicar(servidor, copia(m)); gravar('servidor', servidor); }
      else recusou();
      enviando = false; avisar(); enviar();
    }).catch(function () { enviando = false; mudarEstado('sem-sinal'); maisTarde(5000); });
  }

  window.addEventListener('online', ligar);
  // iPhone congela a página em segundo plano: ao voltar, relê
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !enviando) ligar(); });

  return {
    iniciar: function (aoMudar, aoRecusar) { avisar = aoMudar; recusou = aoRecusar; avisar(); ligar(); },
    mudar: function (m) { fila.push(m); gravar('fila', fila); avisar(); enviar(); },
    visao: visao,
    lido: function () { return lido; },   // quantas vezes leu tudo do banco
    estado: function () { return estado; },
    pendentes: function () { return fila.length; }
  };
})();
