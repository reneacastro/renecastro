/* Contas do grupo: despesas com foto da nota, rateio e acerto. Quem entra vê tudo; só o autor altera a própria despesa.
   - Uma senha só para o grupo: dela sai o endereço da sala no banco, que sem ela não abre nem grava.
     Quem é quem vem do nome escolhido no app; o banco não deixa trocar o autor nem apagar uma despesa.
   - Tudo em centavos inteiros. Despesa não se apaga: é cancelada e continua no histórico.
   - Cada registro tem versão; a regra só aceita a seguinte, então uma edição não atropela outra. */
window.Contas = (function () {
  /* ---------- contas puras (testáveis) ---------- */
  var ORDEM = COMPRAS.pessoas.map(function (p) { return p[0]; });
  function soma(l) { return l.reduce(function (a, b) { return a + b; }, 0); }
  function semente(id) { var h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; }
  // centavos que sobram vão um para cada, começando em alguém sorteado pelo código da despesa
  function dividir(valor, quem, s) {
    var q = ORDEM.filter(function (p) { return quem.indexOf(p) >= 0; }), r = {}, n = q.length;
    if (!n) return r;
    var base = Math.floor(valor / n), sobra = valor - base * n;
    q.forEach(function (p) { r[p] = base; });
    for (var k = 0; k < sobra; k++) r[q[(s + k) % n]]++;
    return r;
  }
  function cotas(id, d) {
    var r = {};
    d.partes.forEach(function (p, k) { var x = dividir(p.valor, p.quem, semente(id) + k); Object.keys(x).forEach(function (q) { r[q] = (r[q] || 0) + x[q]; }); });
    return r;
  }
  // quem pagou e quanto; com um pagador só, a despesa guarda apenas o nome
  function pagos(d) { return d.pagadores || [{ p: d.pagou, valor: d.total }]; }
  function saldos(despesas, acertos) {
    var s = {};
    ORDEM.forEach(function (p) { s[p] = { pagou: 0, parte: 0, enviou: 0, recebeu: 0, saldo: 0 }; });
    Object.keys(despesas).forEach(function (id) {
      var d = despesas[id];
      if (d.cancelada) return;
      pagos(d).forEach(function (x) { s[x.p].pagou += x.valor; });
      var c = cotas(id, d);
      Object.keys(c).forEach(function (p) { s[p].parte += c[p]; });
    });
    Object.keys(acertos).forEach(function (id) {
      var a = acertos[id];
      if (a.status === 'cancelado') return;
      s[a.de].enviou += a.valor; s[a.para].recebeu += a.valor;
    });
    ORDEM.forEach(function (p) { var x = s[p]; x.saldo = x.pagou - x.parte + x.enviou - x.recebeu; });
    return s;
  }
  // quem mais deve paga a quem mais tem a receber: no máximo (pessoas - 1) pagamentos
  function acerto(s) {
    var dev = [], cred = [], r = [];
    ORDEM.forEach(function (p) { var v = s[p].saldo; if (v < 0) dev.push([p, -v]); else if (v > 0) cred.push([p, v]); });
    var maior = function (a, b) { return b[1] - a[1] || ORDEM.indexOf(a[0]) - ORDEM.indexOf(b[0]); };
    while (dev.length && cred.length) {
      dev.sort(maior); cred.sort(maior);
      var v = Math.min(dev[0][1], cred[0][1]);
      r.push({ de: dev[0][0], para: cred[0][0], valor: v });
      dev[0][1] -= v; cred[0][1] -= v;
      if (!dev[0][1]) dev.shift();
      if (!cred[0][1]) cred.shift();
    }
    return r;
  }
  function lerValor(t) {
    t = String(t).replace(/[R$\s]/g, '');
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    else if (t.indexOf(',') >= 0) { if (!/^(\d+|\d{1,3}(\.\d{3})+),\d{0,2}$/.test(t)) return null; t = t.replace(/\./g, '').replace(',', '.'); }
    if (!/^\d+(\.\d{0,2})?$/.test(t)) return null;
    var c = Math.round(parseFloat(t) * 100);
    return c > 0 && c <= 1e8 ? c : null;
  }
  /* Pix copia e cola estático (padrão BR Code do Banco Central) */
  function campo(id, v) { return id + ('0' + v.length).slice(-2) + v; }
  function crc(s) {
    var c = 0xFFFF;
    for (var i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (var b = 0; b < 8; b++) c = (c & 0x8000 ? c << 1 ^ 0x1021 : c << 1) & 0xFFFF; }
    return ('000' + c.toString(16).toUpperCase()).slice(-4);
  }
  // só letras, como a pessoa digitou; se não couber, corta numa palavra inteira
  function letras(t, max) {
    t = String(t || '').normalize('NFC').replace(/[^A-Za-zÀ-ÖØ-öø-ÿ ]/g, '').replace(/\s+/g, ' ').trim();
    return t.length > max ? t.slice(0, max + 1).replace(/ [^ ]*$/, '').slice(0, max) : t;
  }
  function puro(t) { return t.normalize('NFD').replace(/[^A-Za-z ]/g, '').toUpperCase(); }   // o código só leva letra sem acento
  function pix(chave, nome, cidade, valor) {
    var s = campo('00', '01') + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', chave)) + campo('52', '0000') + campo('53', '986') +
      (valor ? campo('54', (valor / 100).toFixed(2)) : '') + campo('58', 'BR') + campo('59', puro(letras(nome, 25))) + campo('60', puro(letras(cidade, 15))) + campo('62', campo('05', '***')) + '6304';
    return s + crc(s);
  }
  function cpfOk(c) {
    if (!/^\d{11}$/.test(c) || /^(\d)\1+$/.test(c)) return false;
    return [9, 10].every(function (n) { var s = 0; for (var i = 0; i < n; i++) s += c[i] * (n + 1 - i); return (s * 10 % 11) % 10 === +c[n]; });
  }
  function normalizarPix(tipo, t) {
    t = t.trim();
    var n = t.replace(/\D/g, '');
    if (tipo === 'celular') { if (n.length === 13 && n.slice(0, 2) === '55') n = n.slice(2); return /^[1-9]\d9\d{8}$/.test(n) ? '+55' + n : null; }
    if (tipo === 'cpf') return cpfOk(n) ? n : null;
    if (tipo === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) && t.length <= 77 ? t.toLowerCase() : null;
    return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(t) ? t.toLowerCase() : null;
  }
  // registro malformado ou de gente desconhecida não entra na conta
  function valida(tipo, id, r) {
    try {
      var gente = function (p) { return ORDEM.indexOf(p) >= 0; }, cent = function (v, min) { return Number.isSafeInteger(v) && v >= min && v <= 1e8; };
      if (!/^[\w-]{1,40}$/.test(id)) return null;
      var o = JSON.parse(r.j);
      if (tipo === 'pix') return gente(id) && ['celular', 'cpf', 'email', 'aleatoria'].indexOf(o.tipo) >= 0 && normalizarPix(o.tipo, String(o.chave)) ? { tipo: o.tipo, chave: normalizarPix(o.tipo, String(o.chave)), em: Number.isFinite(o.em) ? o.em : 0, nome: letras(o.nome, 25), cidade: letras(o.cidade, 15), trocada: r.v > 1 && !o.mesma } : null;
      if (!Number.isFinite(o.em)) return null;
      if (tipo === 'acertos') return gente(r.de) && gente(r.para) && r.de !== r.para && cent(o.valor, 1) && ['pago', 'confirmado', 'cancelado'].indexOf(o.status) >= 0 ? { de: r.de, para: r.para, valor: o.valor, status: o.status, em: o.em, quem: gente(o.quem) ? o.quem : r.de, g: /^[\w-]{1,40}$/.test(o.g || '') ? o.g : '', comp: /^[\w-]{1,40}$/.test(o.comp || '') ? o.comp : '' } : null;
      var pg = Array.isArray(o.pagadores) ? o.pagadores.map(function (x) { return { p: x.p, valor: x.valor }; }) : [{ p: o.pagou, valor: o.total }];
      if (!pg.length || !pg.every(function (x, k) { return gente(x.p) && cent(x.valor, 1) && pg.findIndex(function (y) { return y.p === x.p; }) === k; }) || soma(pg.map(function (x) { return x.valor; })) !== o.total) return null;
      if (!gente(r.por) || typeof o.nome !== 'string' || !cent(o.total, 1) || !Array.isArray(o.partes) || !o.partes.length) return null;
      if (!o.partes.every(function (p) { return cent(p.valor, 0) && Array.isArray(p.quem) && p.quem.every(gente) && (!p.valor || p.quem.length); })) return null;
      if (soma(o.partes.map(function (p) { return p.valor; })) !== o.total) return null;
      return { nome: o.nome.slice(0, 60), total: o.total, pagadores: pg, por: r.por, em: o.em, cancelada: o.cancelada === true,
        partes: o.partes.map(function (p) { return { nome: String(p.nome || '').slice(0, 40), valor: p.valor, quem: p.quem }; }),
        itens: Array.isArray(o.itens) ? o.itens.map(String) : [], fotos: (Array.isArray(o.fotos) ? o.fotos : o.foto ? [{ id: o.foto, mini: o.mini }] : []).filter(function (x) { return x && /^[\w-]{1,40}$/.test(x.id); }).slice(0, 4).map(function (x) {
          return { id: x.id, mini: /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(x.mini) ? x.mini : '' };
        }),
        hist: Array.isArray(o.hist) ? o.hist.filter(function (h) { return h && Number.isFinite(h.em); }).map(function (h) { return { em: h.em, t: String(h.t).slice(0, 120) }; }) : [] };
    } catch (e) { return null; }
  }
  return { pagos: pagos, dividir: dividir, cotas: cotas, saldos: saldos, acerto: acerto, lerValor: lerValor, letras: letras, pix: pix, normalizarPix: normalizarPix, valida: valida, soma: soma, ORDEM: ORDEM };
})();

(function () {
  var A = window.App, C = window.Contas, $ = A.$, esc = A.esc, GENTE = A.GENTE, foto = A.foto;
  var BASE = COMPRAS.banco.replace(/compras$/, ''), K = 'reveillon-contas:';
  var TIPOS = ['despesas', 'acertos', 'pix'];
  function vazio() { return { despesas: {}, acertos: {}, pix: {} }; }
  var sala = ler('sala', ''), servidor = ler('servidor', null), fila = ler('fila', []), bruto = vazio(), dados = vazio();
  var estado = 'ligando', fluxo = null, enviando = false, espera = null, aberta = false, vez = 0;
  var form = null, avisoDuplo = '';

  function ler(k, p) { try { var v = JSON.parse(localStorage.getItem(K + k)); return v == null ? p : v; } catch (e) { return p; } }
  function gravarLocal(k, v) { try { localStorage.setItem(K + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function real(c) { return (c < 0 ? '-' : '') + 'R$\u00a0' + (Math.abs(c) / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+,)/g, '.'); }
  var diaC = '';
  function dia(t) { var d = new Date(t); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function nome(p) { return p === A.eu() ? 'você' : GENTE[p]; }
  function Nome(p) { return p === A.eu() ? 'Você' : GENTE[p]; }
  function quemPagou(d) {
    var l = C.pagos(d).map(function (x) { return x.p; }).sort(function (a, b) { return (b === A.eu()) - (a === A.eu()); });
    return A.junta(l.map(function (p, k) { return k ? nome(p) : Nome(p); })) + (l.length > 1 ? ' pagaram' : ' pagou');
  }
  function mesmos(a, b) { var f = function (l) { return l.map(function (x) { return x.p + x.valor; }).sort().join(); }; return f(a) === f(b); }
  function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  /* ---------- entrada ---------- */
  async function salaDe(senha) {
    var t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(senha.toUpperCase().replace(/[^A-Z0-9]/g, '')), 'PBKDF2', false, ['deriveBits']);
    var b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t.encode('reveillon-contas:grupo'), iterations: 300000 }, k, 256);
    return Array.from(new Uint8Array(b)).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  function dentro() { return !!(sala && A.eu()); }
  $('#form-login').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    var f = this.elements, p = f.quem.value, erro = $('#dl-erro'), bot = $('#dl-ir');
    erro.textContent = '';
    if (!p) { erro.textContent = 'Escolha seu nome.'; f.quem.focus(); return; }
    if (!f.senha.value.trim()) { erro.textContent = 'Digite a senha do grupo.'; f.senha.focus(); return; }
    bot.disabled = true; bot.textContent = 'Entrando…';
    try {
      var s = await salaDe(f.senha.value), x = await fetch(BASE + 'contas/' + s + '/livro/pix.json', { cache: 'no-store' });
      if (x.status === 401) { erro.textContent = 'Senha errada. Ela está na mensagem do grupo.'; return; }
      if (!x.ok) throw 0;
      if (s !== sala) { servidor = null; guardarServidor(); }
      sala = s; gravarLocal('sala', sala); f.senha.value = '';
      A.souEu(p); estado = 'ligando'; mostrar(true);
    } catch (e) { erro.textContent = 'Sem conexão. Para entrar é preciso internet.'; }
    finally { bot.disabled = false; bot.textContent = 'Entrar'; }
  });
  function sair() {
    if (fila.length) return A.recado('Ainda há compra para subir. Espere a internet voltar para sair');
    jogarRascunho(); servidor = null; sala = ''; fotos = {}; gravarLocal('sala', ''); guardarServidor(); mostrar(true);
  }

  /* ---------- fotos que esperam para subir ---------- */
  function caixa(modo, fazer) {
    return new Promise(function (ok, erro) {
      var a = indexedDB.open('reveillon-contas', 1);
      a.onupgradeneeded = function () { a.result.createObjectStore('fotos'); };
      a.onerror = function () { erro(a.error); };
      a.onsuccess = function () {
        var bd = a.result, t = bd.transaction('fotos', modo), q = fazer(t.objectStore('fotos'));
        t.oncomplete = function () { bd.close(); ok(q.result); };
        t.onerror = t.onabort = function () { bd.close(); erro(t.error); };
      };
    });
  }
  async function esperar(id, b, por) {
    try { await caixa('readwrite', function (o) { return o.put(b, id); }); return { espera: 1, por: por }; }
    catch (e) { return { b: b, por: por }; }   // sem IndexedDB, vai junto na fila
  }
  function largar(m) {
    Object.keys(m).forEach(function (k) { if (m[k] && m[k].espera) caixa('readwrite', function (o) { return o.delete(k.slice(6)); }).catch(function () {}); });
  }
  async function montar(m) {
    var n = {};
    for (var k of Object.keys(m)) {
      if (!m[k] || !m[k].espera) { n[k] = m[k]; continue; }
      var id = k.slice(6), b = await caixa('readonly', function (o) { return o.get(id); });
      if (b) n[k] = { b: b, por: m[k].por }; else A.recado('Uma foto se perdeu neste aparelho. Abra a compra e anexe de novo');
    }
    return n;
  }

  /* ---------- sincronização ---------- */
  function url(p) { return BASE + 'contas/' + sala + '/' + p + '.json'; }
  function atualizar() {
    var b = vazio(), n = vazio();
    TIPOS.forEach(function (t) { Object.assign(b[t], servidor && servidor[t]); });
    fila.forEach(function (m) { Object.keys(m).forEach(function (k) { var p = k.split('/'); if (p[0] === 'livro') b[p[1]][p[2]] = m[k]; }); });
    TIPOS.forEach(function (t) { Object.keys(b[t]).forEach(function (id) { var o = C.valida(t, id, b[t][id]); if (o) n[t][id] = o; }); });
    bruto = b; dados = n; desenhar();
    if ($('#dlg-pagar').open) atualizarPix();   // a chave pode chegar com a janela já aberta
  }
  function maisTarde(ms) { clearTimeout(espera); espera = setTimeout(ligar, ms); }
  function mudar(e) { estado = e; atualizar(); }
  function guardarServidor() { gravarLocal('servidor', servidor); }
  function ligar() {
    clearTimeout(espera);
    if (!sala || !aberta && !fila.length) return;
    var minha = ++vez;   // só a última tentativa vale: evita conexões repetidas
    if (fluxo) { fluxo.close(); fluxo = null; }
    fetch(url('livro'), { cache: 'no-store' }).then(function (r) {
      if (minha !== vez) return;
      if (r.status === 401 || r.status === 403) { sala = ''; gravarLocal('sala', ''); desenhar(); $('#dl-erro').textContent = 'A senha do grupo mudou. Entre de novo.'; return; }
      if (!r.ok) throw 0;
      return r.json().then(function (d) { if (minha !== vez) return; servidor = d || {}; guardarServidor(); mudar('ligado'); if (aberta) ouvir(); enviar(); });
    }).catch(function () { if (minha === vez) { mudar('sem-sinal'); maisTarde(8000); } });
  }
  function ouvir() {
    if (fluxo) fluxo.close();
    var f = fluxo = new EventSource(url('livro'));
    function chegou(ev) {
      if (f !== fluxo) return;
      var d = JSON.parse(ev.data), base = d.path.split('/').filter(Boolean), m = {}, ok = true;
      if (!base.length && ev.type === 'put') servidor = d.data || {};
      else {
        if (ev.type === 'put') m[''] = d.data; else m = d.data || {};
        Object.keys(m).forEach(function (k) {
          var p = base.concat(k.split('/').filter(Boolean));
          if (p.length === 2 && m[k]) { servidor[p[0]] = servidor[p[0]] || {}; servidor[p[0]][p[1]] = m[k]; } else ok = false;
        });
        if (!ok) return ligar();   // formato inesperado: relê tudo
      }
      guardarServidor(); estado = 'ligado'; atualizar();
    }
    f.addEventListener('put', chegou); f.addEventListener('patch', chegou);
    f.addEventListener('cancel', function () { if (f === fluxo) ligar(); });
    f.onerror = function () { f.close(); if (f !== fluxo) return; fluxo = null; mudar('sem-sinal'); maisTarde(3000); };
  }
  function enviar() {
    if (enviando || !fila.length || estado !== 'ligado') return;
    enviando = true;
    var m = fila[0], foi = function (ok) {
      fila.shift(); gravarLocal('fila', fila); largar(m);
      servidor = servidor || {};
      if (ok) Object.keys(m).forEach(function (k) {
        var p = k.split('/');
        if (p[0] !== 'livro') return;
        var t = servidor[p[1]] = servidor[p[1]] || {};
        if (!t[p[2]] || t[p[2]].v <= m[k].v) t[p[2]] = m[k];
      });
      guardarServidor();
      if (!ok) A.recado('Uma mudança nas contas não entrou: o registro mudou antes. Confira e refaça.');
      enviando = false; atualizar(); enviar();
    };
    montar(m).then(function (n) { return fetch(url('').replace('/.json', '.json') + '?print=silent', { method: 'PATCH', body: JSON.stringify(n) }); }).then(function (r) {
      if (r.ok) return foi(true);
      if (r.status !== 400 && r.status !== 401 && r.status !== 403) throw 0;
      // recusado: pode ser o reenvio de algo que já tinha chegado
      var k = Object.keys(m).find(function (x) { return x.indexOf('livro/') === 0; });
      return fetch(url(k), { cache: 'no-store' }).then(function (x) { if (!x.ok) throw 0; return x.json(); }).then(function (j) { foi(!!j && j.v === m[k].v && j.j === m[k].j); });
    }).catch(function () { enviando = false; mudar('sem-sinal'); maisTarde(5000); });
  }
  // base = versão que a pessoa estava vendo; se mudou nesse meio tempo, não grava por cima
  // vários pagamentos de uma vez: ou entram todos, ou nenhum
  function salvarAcertos(l, junto) {
    var m = Object.assign({}, junto);
    l.forEach(function (x) { m['livro/acertos/' + x.id] = { j: JSON.stringify(x.o), v: versao('acertos', x.id) + 1, de: x.de, para: x.para }; });
    fila.push(m); gravarLocal('fila', fila); atualizar(); enviar();
  }
  function salvar(tipo, id, obj, base, fixos, junto) {
    var v = versao(tipo, id), m = Object.assign({}, junto);
    if (base != null && base !== v) return false;
    m['livro/' + tipo + '/' + id] = Object.assign({ j: JSON.stringify(obj), v: v + 1 }, fixos);
    fila.push(m);
    if (!gravarLocal('fila', fila)) A.recado('Pouco espaço no aparelho: deixe o app aberto até a compra subir');
    atualizar(); enviar();
    return true;
  }
  function versao(tipo, id) { return bruto[tipo][id] ? bruto[tipo][id].v : 0; }

  /* ---------- fotos ---------- */
  var fotos = {};
  function lerB64(b) { return new Promise(function (ok, erro) { var f = new FileReader(); f.onload = function () { ok(f.result.split(',')[1]); }; f.onerror = erro; f.readAsDataURL(b); }); }
  function desenho(img, lado) {   // img: imagem ou canvas (página de PDF)
    var L = img.naturalWidth || img.width, H = img.naturalHeight || img.height, e = Math.min(1, lado / Math.max(L, H)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(L * e)); c.height = Math.max(1, Math.round(H * e));
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  async function reduzir(arq) {
    var u = URL.createObjectURL(arq), img = new Image();
    try {
      await new Promise(function (ok, erro) { img.onload = ok; img.onerror = erro; img.src = u; });
      return await encolher(img);
    } finally { URL.revokeObjectURL(u); }
  }
  async function encolher(img) {
      for (var lado = 2000, q = .7, k = 0; k < 12; k++, lado *= .9, q = Math.max(.5, q - .04)) {
        var c = desenho(img, lado);
        var b = await new Promise(function (r) { c.toBlob(r, 'image/jpeg', q); });
        if (b && b.size < 360000) {
          for (var m = 240, mini = ''; m > 60; m -= 30) { mini = desenho(img, m).toDataURL('image/jpeg', .5); if (mini.length < 4500) break; }
          return { b: b, mini: mini };
        }
      }
    throw new Error('grande');
  }
  /* PDF: cada página vira uma imagem e segue o caminho das fotos. O leitor (1,4 MB) só é baixado no primeiro PDF. */
  async function ehPdf(arq) {
    if (arq.type === 'application/pdf' || /\.pdf$/i.test(arq.name || '')) return true;
    if (/^image\//.test(arq.type)) return false;
    return new TextDecoder().decode(await arq.slice(0, 5).arrayBuffer()) === '%PDF-';
  }
  var leitor;
  function leitorPdf() {
    return leitor = leitor || new Promise(function (ok, erro) {
      var s = document.createElement('script'), p = 'pdfjs-3.11.174/';
      s.src = p + 'pdf.min.js';
      s.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = p + 'pdf.worker.min.js'; ok(window.pdfjsLib); };
      s.onerror = function () { s.remove(); leitor = null; var e = new Error('leitor'); e.name = 'SemLeitor'; erro(e); };
      document.head.appendChild(s);
    });
  }
  async function abrirPdf(arq) {
    var L = await leitorPdf();
    // isEvalSupported: false fecha a CVE-2024-4367 (PDF malicioso rodando código na página)
    return L.getDocument({ data: new Uint8Array(await arq.arrayBuffer()), isEvalSupported: false, enableXfa: false }).promise;
  }
  async function paginaPdf(doc, n) {
    var p = await doc.getPage(n), v = p.getViewport({ scale: 1 }), c = document.createElement('canvas');
    v = p.getViewport({ scale: 2000 / Math.max(v.width, v.height) });
    c.width = Math.ceil(v.width); c.height = Math.ceil(v.height);
    await p.render({ canvasContext: c.getContext('2d'), viewport: v, background: '#fff' }).promise;
    var r = await encolher(c);
    p.cleanup(); c.width = c.height = 0;   // devolve a memória (o iPhone tem pouca para canvas)
    return r;
  }
  async function abrirFoto(id) {
    if (fotos[id]) return fotos[id];
    var k = 'fotos/' + id, f = fila.find(function (m) { return m[k]; }), o = f && f[k];
    if (o && o.espera) o = { b: await caixa('readonly', function (x) { return x.get(id); }) };
    if (!o || !o.b) { var r = await fetch(url(k)); if (!r.ok) throw 0; o = await r.json(); }
    if (!o) throw 0;
    var t = atob(o.b), u = new Uint8Array(t.length);
    for (var i = 0; i < t.length; i++) u[i] = t.charCodeAt(i);
    return fotos[id] = URL.createObjectURL(new Blob([u], { type: 'image/jpeg' }));
  }

  /* ---------- tela ---------- */
  var pos = [0, 0];
  function mostrar(sim) {
    var mesma = sim === aberta, y = mesma ? 0 : pos[+sim];
    if (!mesma) pos[+aberta] = scrollY;
    aberta = sim;
    document.body.classList.toggle('nas-contas', sim);
    document.querySelectorAll('[data-tela]').forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.tela === 'contas') === sim); });
    scrollTo(0, y);   // cada tela volta para onde estava; tocar na aba já aberta sobe ao topo
    if (!sim) {
      if (fluxo) { fluxo.close(); fluxo = null; }
      clearTimeout(espera); vez++;
      if (fila.length && !enviando) maisTarde(3000);   // sai da tela, mas o que falta subir continua tentando
      return;
    }
    if (!dentro()) { if (fluxo) { fluxo.close(); fluxo = null; } return desenhar(); }
    atualizar(); ligar();
  }

  function desenhar() {
    if (!aberta) return;
    var tem = dentro(), eu = A.eu();
    $('#c-fechada').hidden = tem; $('#c-aberta').hidden = !tem; $('#lancar').hidden = $('#c-copiar').hidden = !tem;
    if (!tem) {
      $('#c-saldo').innerHTML = '<b>Contas do grupo</b><span>Quem pagou, quanto e como acertar.</span>'; $('#c-corpo').innerHTML = '';
      $('#dl-erro').textContent = '';
      var q = $('#form-login').elements.quem; q.innerHTML = '<option value="">Escolha</option>' + A.opcoes(COMPRAS.pessoas, eu || ''); if (!eu) q.value = '';
      return;
    }
    var s = C.saldos(dados.despesas, dados.acertos), plano = C.acerto(s), meu = eu ? s[eu] : null;
    var ids = Object.keys(dados.despesas).sort(function (a, b) { return dados.despesas[b].em - dados.despesas[a].em; });
    var vivas = ids.filter(function (id) { return !dados.despesas[id].cancelada; });
    var total = C.soma(vivas.map(function (id) { return dados.despesas[id].total; }));

    $('#c-saldo').innerHTML = !meu ? '<b>' + real(total) + '</b><span>Total do grupo até agora</span>' :
      (meu.saldo ? '<span>' + (meu.saldo > 0 ? 'Você tem a receber' : 'Você tem a pagar') + '</span><b class="' + (meu.saldo > 0 ? 'v-rec' : 'v-pag') + '">' + real(Math.abs(meu.saldo)) + '</b>' : '<b>' + (vivas.length ? 'Você está em dia' : 'Nada para acertar') + '</b>') +
      '<span>Você pagou ' + real(meu.pagou) + '. Sua parte é ' + real(meu.parte) + ' de ' + real(total) + '.</span>';

    var t = estado === 'sem-sinal' ? 'Sem conexão. ' + (fila.length ? 'O que você lançou sobe quando a internet voltar.' : 'Os valores podem estar desatualizados.') : estado === 'ligando' ? 'Abrindo as contas…' : '';
    $('#c-aviso').hidden = !t; $('#c-aviso').textContent = t;

    var h = '', pend = Object.keys(dados.acertos).sort(function (a, b) { return dados.acertos[b].em - dados.acertos[a].em; });
    var esperando = pend.filter(function (id) { return dados.acertos[id].status === 'pago' && dados.acertos[id].para === eu; });
    esperando = juntos(esperando);
    if (esperando.length) h += '<section class="c-sec destaque"><h2>Confirme o que recebeu</h2><ul class="itens">' + esperando.map(function (id) {
      var a = dados.acertos[id];
      return '<li class="c-lin">' + foto(a.quem) + '<span class="c-txt"><b>' + esc(GENTE[a.quem]) + ' pagou ' + real(valorLote(id)) + '</b><span class="meta">em ' + dia(a.em) + porQuem(id) + (a.comp ? '' : ', sem comprovante') + '</span>' + verComp(id, a) + '</span><button type="button" class="btn peq cheio" data-recebi="' + esc(id) + '">Recebi</button><button type="button" class="btn peq" data-nao="' + esc(id) + '">Não</button></li>';
    }).join('') + '</ul></section>';

    var credor = meu && meu.saldo > 0;
    var notas = ids.filter(function (id) { return dados.despesas[id].fotos.length && !dados.despesas[id].cancelada; });
    if (credor && !dados.pix[eu]) h += '<p class="c-dica">Cadastre sua chave Pix para o pessoal pagar você sem perguntar. <button type="button" class="link" data-pix>Cadastrar chave</button></p>';

    if (plano.length) {
      var meus = plano.filter(function (p) { return p.de === eu || p.para === eu; }), outros = plano.filter(function (p) { return meus.indexOf(p) < 0; });
      var linhas = function (l) {
        return l.map(function (p) {
          var m = p.de === eu ? 'pagar' : p.para === eu ? 'receber' : '';
          return '<li class="c-lin"><span class="fotos">' + foto(p.de) + foto(p.para) + '</span><span class="c-txt"><b>' + esc(Nome(p.de)) + ' → ' + esc(nome(p.para)) + '</b><span class="meta">' + real(p.valor) + '</span></span>' +
            (m ? '<button type="button" class="btn peq' + (m === 'pagar' ? ' cheio' : '') + '" data-' + m + '="' + p.de + ',' + p.para + ',' + p.valor + '">' + (m === 'pagar' ? 'Pagar' : 'Já recebi') + '</button>' : '') + '</li>';
        }).join('');
      };
      h += '<section class="c-sec"><h2>Acerto</h2><p class="g-nota">' + (plano.length === 1 ? 'Um pagamento zera' : plano.length + ' pagamentos zeram') + ' tudo. Melhor acertar no fim, depois da última compra.</p><ul class="itens">' + linhas(meus) + '</ul>' + (outros.length ? meus.length ? '<details><summary>' + (outros.length === 1 ? 'Ver o pagamento entre os outros' : 'Ver os ' + outros.length + ' pagamentos entre os outros') + '</summary><ul class="itens">' + linhas(outros) + '</ul></details>' : '<ul class="itens">' + linhas(outros) + '</ul>' : '') + '</section>';
    } else if (vivas.length) h += '<section class="c-sec"><h2>Acerto</h2><p class="g-nota">Tudo certo, ninguém deve nada.</p></section>';

    // filtro por dia só na lista de compras; saldo e acerto continuam com tudo
    var dias = A.unicos(ids.map(function (id) { return dia(dados.despesas[id].em); }));
    if (dias.length < 2 || dias.indexOf(diaC) < 0) diaC = '';
    var doDia = diaC ? ids.filter(function (id) { return dia(dados.despesas[id].em) === diaC; }) : ids;
    h += '<section class="c-sec"><h2>Compras</h2>' + (dias.length > 1 ? '<div class="filtros c-dias" role="group" aria-label="Filtrar pelo dia da compra">' + dias.map(function (x) { return '<button type="button" data-dia-c="' + x + '" aria-pressed="' + (x === diaC) + '">' + x + '</button>'; }).join('') + '</div>' : '') +
      (diaC ? '<p class="g-nota">Compras de ' + diaC + ': ' + real(C.soma(doDia.map(function (id) { return dados.despesas[id].cancelada ? 0 : dados.despesas[id].total; }))) + '. O acerto e os saldos continuam com todas.</p>' : '') + (ids.length ? '<ul class="itens">' + doDia.map(function (id) {
      var d = dados.despesas[id], c = C.cotas(id, d), q = Object.keys(c).filter(function (p) { return c[p]; }).length;
      return '<li data-ids="' + esc(id) + '"><button type="button" class="c-lin c-desp' + (d.cancelada ? ' feito' : '') + '" data-ver-desp="' + esc(id) + '">' + (C.pagos(d).length > 1 ? '<span class="fotos">' + C.pagos(d).slice(0, 3).map(function (x) { return foto(x.p); }).join('') + '</span>' : foto(C.pagos(d)[0].p)) + '<span class="c-txt"><span class="nome">' + esc(d.nome) + '</span><span class="meta">' + esc(quemPagou(d)) + ', ' + dia(d.em) + '. ' + (d.cancelada ? 'Cancelada' : q === C.ORDEM.length ? 'Para todos' : 'Para ' + (q === 1 ? '1 pessoa' : q + ' pessoas')) + (d.fotos.length > 1 ? '. Com ' + d.fotos.length + ' fotos' : d.fotos.length ? '. Com nota' : '') + '</span></span><span class="c-val"><b>' + real(d.total) + '</b>' +
        (eu && !d.cancelada ? '<span class="meta">sua parte ' + real(c[eu] || 0) + '</span>' : '') + '</span></button></li>';
    }).join('') + '</ul>' : '<p class="vazio">Nenhuma compra lançada. Comprou algo para o grupo? Toque em “Lançar compra”.</p>') + '</section>';

    if (notas.length) h += '<section class="c-sec"><h2>Notas</h2><ul class="c-notas">' + notas.map(function (id) {
      var d = dados.despesas[id];
      return '<li data-ids="nota-' + esc(id) + '"><button type="button" data-ver-desp="' + esc(id) + '"><span class="c-nota">' + (d.fotos[0].mini ? '<img alt="" src="' + d.fotos[0].mini + '">' : '') + (d.fotos.length > 1 ? '<span class="c-qtd">' + d.fotos.length + ' fotos</span>' : '') + '</span><b>' + esc(d.nome) + '</b><span class="meta">' + real(d.total) + '</span></button></li>';
    }).join('') + '</ul></section>';

    var max = Math.max.apply(null, C.ORDEM.map(function (p) { return Math.abs(s[p].saldo); })) || 1;
    if (vivas.length) h += '<section class="c-sec"><h2>Saldo de cada um</h2><ul class="c-saldos">' + C.ORDEM.slice().sort(function (a, b) { return s[b].saldo - s[a].saldo; }).map(function (p) {
      var v = s[p].saldo, w = Math.abs(v) / max * 50;
      return '<li data-ids="saldo-' + p + '">' + foto(p) + '<span class="c-quem">' + esc(Nome(p)) + '</span><span class="c-barra" aria-hidden="true"><i class="' + (v < 0 ? 'deve' : '') + '" style="width:' + w.toFixed(1) + '%"></i></span><span class="c-num' + (v > 0 ? ' v-rec' : v < 0 ? ' v-pag' : '') + '">' + (v > 0 ? 'recebe ' : v < 0 ? 'paga ' : '') + real(Math.abs(v)) + '</span></li>';
    }).join('') + '</ul></section>';

    var feitos = juntos(pend.filter(function (id) { var a = dados.acertos[id]; return !(a.status === 'pago' && a.para === eu); }));
    if (feitos.length) h += '<section class="c-sec"><h2>Pagamentos</h2><ul class="itens">' + feitos.map(function (id) {
      var a = dados.acertos[id], st = { pago: 'Aguardando', confirmado: 'Recebido', cancelado: 'Cancelado' }[a.status], volta = a.status === 'pago' && a.quem === eu || a.status === 'confirmado' && a.para === eu, tag = volta ? 'button' : 'div';
      return '<li data-ids="' + esc(id) + '"><' + tag + (volta ? ' type="button" data-nao="' + esc(id) + '"' : '') + ' class="c-lin c-desp' + (a.status === 'cancelado' ? ' feito' : '') + '"><span class="fotos">' + foto(a.quem) + foto(a.para) + '</span><span class="c-txt"><span class="nome">' + esc(Nome(a.quem)) + ' → ' + esc(nome(a.para)) + '</span><span class="meta">' + dia(a.em) + porQuem(id) + '</span></span><span class="c-val"><b>' + real(valorLote(id)) + '</b><span class="selo s-' + a.status + '">' + st + '</span></span>' +
        (volta ? '<span class="so-leitor">. Toque para ' + (a.status === 'pago' ? 'anexar o comprovante ou ' : '') + 'desfazer</span><svg class="seta" viewBox="0 0 8 14" aria-hidden="true"><path d="M1 1l6 6-6 6"/></svg>' : '') + '</' + tag + '>' + (a.de === eu || a.quem === eu || a.para === eu ? verComp(id, a) : '') + '</li>';
    }).join('') + '</ul></section>';
    if (credor && dados.pix[eu] && !(dados.pix[eu].nome && dados.pix[eu].cidade)) h += '<p class="c-dica">Falta o seu nome completo no Pix. É por ele que quem paga confere se está certo. <button type="button" class="link" data-pix>Completar</button></p>';
    if (eu && dados.pix[eu]) h += '<p class="c-dica">Sua chave Pix termina em <b>' + esc(dados.pix[eu].chave.slice(-4)) + '</b>, ' + (dados.pix[eu].trocada ? 'trocada' : 'cadastrada') + ' em ' + dia(dados.pix[eu].em) + '. Não foi você? Troque abaixo e avise o grupo.</p>';
    if (eu) h += '<div class="c-fim"><button type="button" class="link" data-pix>' + (dados.pix[eu] ? 'Mudar minha chave Pix' : 'Cadastrar minha chave Pix') + '</button><button type="button" class="link" data-sair>Sair das contas neste celular</button></div>';
    A.manter($('#c-corpo'), function () { A.trocar($('#c-corpo'), h); });
  }

  /* ---------- rascunho: o que foi digitado e fotografado fica no aparelho até lançar ---------- */
  function guardarRascunho() {
    if (!form || !form.nova || form.salvo || !$('#dlg-desp').open) return;
    var f = $('#form-desp').elements;
    var r = { id: form.id, nome: f.nome.value, total: f.total.value, pagou: f.pagou.value, outros: form.outros, partes: form.partes, quem: marcados($('#dd-gente')), itens: marcados($('#dd-lista')), fotos: form.fotos.map(function (x) { return { id: x.id, mini: x.mini }; }) };
    gravarLocal('rascunho', r.nome.trim() || r.total.trim() || r.fotos.length || r.outros.length || r.partes.length ? r : null);
  }
  function tirarFotos(l) { l.forEach(function (x) { caixa('readwrite', function (o) { return o.delete(x.id); }).catch(function () {}); }); }
  function jogarRascunho() { var r = ler('rascunho', null); if (r) tirarFotos(r.fotos || []); gravarLocal('rascunho', null); }
  async function trazerFotos(r, meu) {
    var perdeu = 0;
    for (var x of r.fotos || []) {
      var b = await caixa('readonly', function (o) { return o.get(x.id); }).catch(function () {});
      if (form !== meu) return;
      if (b) meu.fotos.push({ id: x.id, mini: x.mini, b64: b }); else perdeu++;
    }
    meu.preparando = 0; desenharFotos(); guardarRascunho();
    if (perdeu) $('#dd-foto-e').textContent = 'A foto da nota não ficou guardada. Anexe de novo.';
  }
  function retrato() { var r = conferir(), f = $('#form-desp').elements; return JSON.stringify([f.nome.value, f.total.value, r.d, form.fotos.map(function (x) { return x.id; }), marcados($('#dd-lista'))]); }

  /* ---------- lançar / editar ---------- */
  function abrirForm(id) {
    A.comigo(function () {
      var d = id ? dados.despesas[id] : null, f = $('#form-desp').elements, r = id ? null : ler('rascunho', null);
      form = { id: id || novoId(), nova: !id, base: id ? versao('despesas', id) : 0, antes: d, fotos: d ? d.fotos.slice() : [], preparando: 0, partes: [], outros: d ? C.pagos(d).slice(1).map(function (x) { return { p: x.p, valor: (x.valor / 100).toFixed(2).replace('.', ',') }; }) : [], todos: d ? d.partes[0].quem.slice() : C.ORDEM.slice() };
      if (r) { form.id = r.id; form.outros = r.outros || []; form.partes = r.partes || []; form.todos = (r.quem || C.ORDEM).filter(function (p) { return GENTE[p]; }); form.preparando = (r.fotos || []).length ? 1 : 0; }
      avisoDuplo = ''; $('#dd-rasc').hidden = !r; $('#dlg-desp [data-fechar]').textContent = id ? 'Cancelar' : 'Fechar';
      $('#dd-t').textContent = id ? 'Editar compra' : 'Lançar compra';
      f.nome.value = d ? d.nome : ''; f.total.value = d ? (d.total / 100).toFixed(2).replace('.', ',') : '';
      f.pagou.innerHTML = A.opcoes(COMPRAS.pessoas, d ? C.pagos(d)[0].p : A.eu());
      if (r) { f.nome.value = r.nome; f.total.value = r.total; f.pagou.value = GENTE[r.pagou] ? r.pagou : A.eu(); }
      if (d) form.partes = d.partes.slice(1).map(function (p) { return { nome: p.nome || '', valor: (p.valor / 100).toFixed(2).replace('.', ','), quem: p.quem.slice() }; });
      $('#dd-foto').value = ''; $('#dd-foto-e').textContent = ''; desenharFotos();
      A.fichas($('#dd-gente'), form.todos);
      desenharOutros(); desenharPartes(); desenharItens(d ? d.itens || [] : r ? r.itens || [] : []); $('#dd-itens').open = false;
      $('#dd-erro').textContent = ''; conferir();
      $('#dlg-desp').showModal(); $('#dlg-desp').scrollTop = 0;
      form.inicio = retrato();
      if (r && form.preparando) trazerFotos(r, form);
    });
  }
  function desenharFotos() {
    var n = form.fotos.length;
    $('#dd-fotos').innerHTML = form.fotos.map(function (x, k) { return '<li><img alt="Foto ' + (k + 1) + ' da nota" src="' + x.mini + '"><button type="button" class="link" data-tiraf="' + k + '" aria-label="Tirar foto ' + (k + 1) + '">Tirar</button></li>'; }).join('');
    $('#dd-anexo').hidden = n >= 4 && !form.preparando; $('#dd-foto').disabled = !!form.preparando;
    $('#dd-foto-t').textContent = form.preparando ? 'Preparando a nota…' : n ? 'Mais uma foto ou PDF (' + n + ' de 4)' : 'Foto ou PDF da nota fiscal';
  }
  function desenharOutros() {
    $('#dd-pagaram').innerHTML = form.outros.map(function (o, k) {
      return '<fieldset class="parte" data-outro="' + k + '"><legend>Também pagou</legend><div class="dupla"><label class="campo">Quem<select data-o="p"><option value="">Escolha</option>' + A.opcoes(COMPRAS.pessoas, o.p) + '</select></label><label class="campo">Quanto (R$)<input data-o="valor" inputmode="decimal" placeholder="180,00" autocomplete="off" value="' + esc(o.valor) + '"></label></div><button type="button" class="link" data-tirao="' + k + '">Tirar esta pessoa</button></fieldset>';
    }).join('');
    form.outros.forEach(function (o, k) { $('#dd-pagaram').children[k].querySelector('select').value = o.p; });
    $('#dd-mais').hidden = form.outros.length >= C.ORDEM.length - 1;
  }
  function desenharPartes() {
    $('#dd-partes').innerHTML = form.partes.map(function (p, k) {
      return '<fieldset class="parte" data-parte="' + k + '"><legend>Parte separada</legend><div class="dupla"><label class="campo">O que é<input data-p="nome" maxlength="40" placeholder="Vinho" autocomplete="off" value="' + esc(p.nome) + '"></label><label class="campo">Valor (R$)<input data-p="valor" inputmode="decimal" placeholder="80,00" autocomplete="off" value="' + esc(p.valor) + '"></label></div><p class="c-rot">Só para</p><div class="gente"></div><button type="button" class="link" data-tira="' + k + '">Tirar esta parte</button></fieldset>';
    }).join('');
    form.partes.forEach(function (p, k) { A.fichas($('#dd-partes').children[k].querySelector('.gente'), p.quem); });
  }
  function desenharItens(sim) {
    var it = A.dados().itens, eu = A.eu(), l = Object.keys(it).filter(function (id) { return !it[id].ok || sim.indexOf(id) >= 0; });
    l.sort(function (a, b) { var m = function (id) { return String(it[id].resp || '').split(',').indexOf(eu) >= 0 ? 0 : 1; }; return m(a) - m(b) || it[a].nome.localeCompare(it[b].nome, 'pt-BR'); });
    $('#dd-lista').innerHTML = l.map(function (id) { return '<label class="c-item"><input type="checkbox" value="' + esc(id) + '"' + (sim.indexOf(id) >= 0 ? ' checked' : '') + '><span>' + esc(it[id].nome) + ' <span class="meta-l">' + esc(A.nomeOca(it[id])) + '</span></span></label>'; }).join('') || '<p class="ajuda">Tudo da lista já foi comprado.</p>';
  }
  function marcados(el) { return Array.prototype.map.call(el.querySelectorAll(':checked'), function (x) { return x.value; }); }
  // lê o formulário e diz o que falta; a primeira parte é sempre "o resto"
  function conferir() {
    var f = $('#form-desp').elements, total = C.lerValor(f.total.value), r = { erro: '' }, extras = [];
    form.partes.forEach(function (p, k) {
      var el = $('#dd-partes').children[k];
      p.nome = el.querySelector('[data-p=nome]').value; p.valor = el.querySelector('[data-p=valor]').value; p.quem = marcados(el.querySelector('.gente'));
      var v = C.lerValor(p.valor);
      if (!v) r.erro = r.erro || 'Preencha o valor da parte separada, por exemplo 80,00.';
      else if (!p.quem.length) r.erro = r.erro || 'Escolha para quem é a parte separada.';
      extras.push({ nome: p.nome.trim(), valor: v || 0, quem: p.quem });
    });
    var pg = [{ p: f.pagou.value, valor: 0 }], erroPg = '';
    form.outros.forEach(function (o, k) {
      var el = $('#dd-pagaram').children[k];
      o.p = el.querySelector('[data-o=p]').value; o.valor = el.querySelector('[data-o=valor]').value;
      var v = C.lerValor(o.valor);
      if (!o.p) erroPg = erroPg || 'Escolha quem mais pagou.';
      else if (pg.some(function (x) { return x.p === o.p; })) erroPg = erroPg || GENTE[o.p] + ' está duas vezes em quem pagou.';
      else if (!v) erroPg = erroPg || 'Digite quanto ' + GENTE[o.p] + ' pagou, por exemplo 180,00.';
      pg.push({ p: o.p, valor: v || 0 });
    });
    pg[0].valor = (total || 0) - C.soma(pg.map(function (x) { return x.valor; }));
    if (!erroPg && total && pg[0].valor <= 0) erroPg = 'Os valores de quem também pagou chegam ao total. Não sobra nada para ' + GENTE[pg[0].p] + '.';
    r.erro = erroPg || r.erro;
    $('#dd-pagou-t').textContent = form.outros.length ? 'Quem pagou o resto' : 'Quem pagou';
    $('#dd-quanto').textContent = form.outros.length && total && !erroPg ? pg.map(function (x) { return GENTE[x.p] + ' pagou ' + real(x.valor); }).join('. ') + '.' : '';
    var quem = marcados($('#dd-gente')), resto = (total || 0) - C.soma(extras.map(function (p) { return p.valor; }));
    if (!total) r.erro = 'Digite o total da compra, por exemplo 480,00.';
    else if (resto < 0) r.erro = 'As partes separadas somam mais que o total.';
    else if (resto > 0 && !quem.length) r.erro = r.erro || 'Escolha entre quem dividir.';
    $('#dd-divide').textContent = form.partes.length ? 'O resto divide entre' : 'Divide entre';
    r.d = { total: total, pagadores: pg, partes: [{ valor: Math.max(0, resto), quem: quem }].concat(extras) };
    var txt = '';
    if (!r.erro) {
      var c = C.cotas(form.id, r.d), g = {};
      Object.keys(c).forEach(function (p) { if (c[p]) (g[c[p]] = g[c[p]] || []).push(p); });
      var vs = Object.keys(g).map(Number).sort(function (a, b) { return b - a; });
      txt = vs.length === 2 && vs[0] - vs[1] === 1 && !form.partes.length ? 'Cerca de ' + real(vs[1]) + ' para cada um.' : vs.length === 1 ? real(vs[0]) + ' para cada um.' :
        vs.slice(0, 5).map(function (v) { return A.junta(g[v].map(function (p) { return GENTE[p]; })) + ': ' + real(v); }).join('. ') + '.';
    } else if (total) txt = r.erro;
    $('#dd-previa').textContent = txt;
    return r;
  }
  $('#form-desp').addEventListener('input', function () { conferir(); guardarRascunho(); });
  $('#form-desp').addEventListener('change', function () { conferir(); guardarRascunho(); });
  $('#form-desp').addEventListener('click', function () { setTimeout(guardarRascunho, 0); });   // tirar parte, foto ou pagador
  $('#dd-zero').addEventListener('click', function () { jogarRascunho(); form = null; $('#dlg-desp').close(); abrirForm(null); });
  $('#dlg-desp').addEventListener('close', function () {
    if (form && form.nova && !form.salvo && ler('rascunho', null)) A.recado('Rascunho guardado. Ele volta em “Lançar compra”');
  });
  $('#dlg-desp').addEventListener('cancel', function (ev) {
    if (!form || form.nova || form.avisado || retrato() === form.inicio) return;
    ev.preventDefault(); form.avisado = 1; $('#dd-erro').textContent = 'Há mudanças não salvas. Toque em Salvar, ou volte de novo para descartar.'; $('#dd-erro').scrollIntoView({ block: 'nearest' });
  });
  $('#dd-separar').addEventListener('click', function () { form.partes.push({ nome: '', valor: '', quem: [] }); desenharPartes(); conferir(); $('#dd-partes').lastChild.querySelector('input').focus(); });
  $('#dd-mais').addEventListener('click', function () { conferir(); form.outros.push({ p: '', valor: '' }); desenharOutros(); conferir(); $('#dd-pagaram').lastChild.querySelector('select').focus(); });
  $('#dd-pagaram').addEventListener('click', function (ev) { var b = ev.target.closest('[data-tirao]'); if (!b) return; conferir(); form.outros.splice(+b.dataset.tirao, 1); desenharOutros(); conferir(); $('#dd-mais').focus(); });
  $('#dd-partes').addEventListener('click', function (ev) { var b = ev.target.closest('[data-tira]'); if (!b) return; conferir(); form.partes.splice(+b.dataset.tira, 1); desenharPartes(); conferir(); });
  $('#dd-todos').addEventListener('click', function () { var tudo = marcados($('#dd-gente')).length < C.ORDEM.length; A.fichas($('#dd-gente'), tudo ? C.ORDEM : []); conferir(); });
  $('#dd-foto').addEventListener('change', async function () {
    var arqs = Array.from(this.files), meu = form, falhou = 0, senha = 0, semLeitor = 0, sobrou = 0;
    this.value = '';   // deixa escolher a mesma foto de novo
    if (!arqs.length) return;
    $('#dd-foto-e').textContent = ''; meu.preparando = 1; desenharFotos();
    async function juntar(x) {
      var nova = { id: novoId(), mini: x.mini, b64: await lerB64(x.b) };
      if (form !== meu) return;
      meu.fotos.push(nova);
      if (meu.nova) await caixa('readwrite', function (o) { return o.put(nova.b64, nova.id); }).catch(function () {});
      if (form === meu) { desenharFotos(); guardarRascunho(); }
    }
    for (var a of arqs) {
      if (meu.fotos.length >= 4) { sobrou = 1; break; }
      var doc = null;
      try {
        if (await ehPdf(a)) {
          doc = await abrirPdf(a);
          for (var n = 1; n <= doc.numPages && form === meu; n++) {
            if (meu.fotos.length >= 4) { sobrou = 1; break; }
            await juntar(await paginaPdf(doc, n));
          }
        } else await juntar(await reduzir(a));
      } catch (e) { if (e && e.name === 'PasswordException') senha = 1; else if (e && e.name === 'SemLeitor') semLeitor = 1; else falhou++; }
      if (doc) doc.destroy();
      if (form !== meu) return;
    }
    meu.preparando = 0; desenharFotos();
    $('#dd-foto-e').textContent = (falhou ? 'Não consegui abrir ' + (falhou === 1 ? 'um arquivo' : falhou + ' arquivos') + '. Tente outra foto ou PDF. ' : '') + (senha ? 'Este PDF tem senha. Tire a senha ou anexe uma foto da tela. ' : '') + (semLeitor ? 'Para abrir PDF é preciso internet. Tente de novo quando a conexão voltar. ' : '') + (sobrou ? 'Cabem até 4 fotos ou páginas de PDF por compra. O que passou ficou de fora.' : '');
  });
  $('#dd-fotos').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-tiraf]'); if (!b || form.preparando) return;
    var fora = form.fotos.splice(+b.dataset.tiraf, 1); if (form.nova) tirarFotos(fora); $('#dd-foto-e').textContent = ''; desenharFotos(); $('#dd-foto').focus();
  });
  $('#form-desp').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    var f = this.elements, r = conferir(), nm = f.nome.value.trim(), erro = $('#dd-erro'), bot = this.querySelector('[type=submit]');
    if (!nm) { erro.textContent = 'Diga o que foi a compra.'; f.nome.focus(); return; }
    if (r.erro) { erro.textContent = r.erro; return; }
    if (form.preparando) { erro.textContent = 'A nota ainda está sendo preparada. Espere um instante e salve.'; return; }
    var igual = form.nova && Object.keys(dados.despesas).some(function (id) { var d = dados.despesas[id]; return !d.cancelada && d.total === r.d.total && mesmos(C.pagos(d), r.d.pagadores); }), quemS = r.d.pagadores.map(function (x) { return x.p; }), marca = r.d.total + quemS.join();
    if (igual && avisoDuplo !== marca) { avisoDuplo = marca; erro.textContent = 'Já existe uma compra de ' + real(r.d.total) + ' paga por ' + A.junta(quemS.map(function (p) { return GENTE[p]; })) + '. Se for outra, toque em Salvar de novo.'; return; }
    bot.disabled = true;
    try {
      var agora = Date.now(), a = form.antes, itens = marcados($('#dd-lista')), junto = {}, eu = A.eu(), minhas = form.fotos;
      for (var x of minhas) if (x.b64) junto['fotos/' + x.id] = await esperar(x.id, x.b64, eu);
      var sairam = a ? a.fotos.filter(function (y) { return !minhas.some(function (z) { return z.id === y.id; }); }) : [];
      sairam.forEach(function (y) { junto['fotos/' + y.id] = null; });
      var mexeu = sairam.length || Object.keys(junto).length;
      var d = { nome: nm, total: r.d.total, partes: r.d.partes, itens: itens, fotos: minhas.map(function (y) { return { id: y.id, mini: y.mini }; }), em: a ? a.em : agora,
        hist: a ? a.hist.concat({ em: agora, t: 'mudou' + (a.total !== r.d.total ? ' o total de ' + real(a.total) + ' para ' + real(r.d.total) : mesmos(C.pagos(a), r.d.pagadores) ? mexeu ? ' as fotos da nota' : ' a compra' : ' quem pagou') }).slice(-30) : [] };
      if (r.d.pagadores.length > 1) d.pagadores = r.d.pagadores; else d.pagou = f.pagou.value;
      if (!salvar('despesas', form.id, d, form.base, { por: eu }, junto)) { largar(junto); erro.textContent = 'Esta compra mudou agora há pouco. Feche e abra de novo para ver.'; return; }
      A.comprar(itens, quemS.join());
      form.salvo = 1; if (form.nova) gravarLocal('rascunho', null);   // as fotos seguem na fila
      $('#dlg-desp').close();
      A.recado(form.nova ? 'Lançado: ' + nm + ', ' + real(d.total) : 'Compra atualizada');
    } finally { bot.disabled = false; }
  });

  /* ---------- detalhe ---------- */
  var vendo = null;
  function abrirDetalhe(id) {
    var d = dados.despesas[id], c = C.cotas(id, d), it = A.dados().itens;
    vendo = { id: id, base: versao('despesas', id) };
    $('#dv-t').textContent = d.nome;
    var h = '<p class="c-grande">' + real(d.total) + '</p><p class="ajuda">' + esc(quemPagou(d)) + ' em ' + dia(d.em) + (!C.pagos(d).some(function (x) { return x.p === d.por; }) ? ', lançada por ' + esc(nome(d.por)) : '') + '.' + (d.cancelada ? ' Cancelada, não entra na conta.' : '') + '</p>';
    if (d.fotos.length) h += '<ul class="c-abrir' + (d.fotos.length === 1 ? ' uma' : '') + '">' + d.fotos.map(function (x, k) {
      return '<li><button type="button" data-nota="' + k + '" aria-label="Abrir ' + (d.fotos.length > 1 ? 'foto ' + (k + 1) + ' de ' + d.fotos.length + ' da nota' : 'a nota') + '"><img alt="" src="' + x.mini + '"></button></li>';
    }).join('') + '</ul><p class="ajuda">Toque na foto para ampliar.</p>';
    if (C.pagos(d).length > 1) h += '<h3 class="c-sub">Quem pagou</h3><ul class="c-cotas">' + C.pagos(d).map(function (x) { return '<li>' + foto(x.p) + '<span>' + esc(Nome(x.p)) + '</span><b>' + real(x.valor) + '</b></li>'; }).join('') + '</ul><h3 class="c-sub">Parte de cada um</h3>';
    d.partes.slice(1).forEach(function (p) { h += '<p class="ajuda">Parte separada' + (p.nome ? ', ' + esc(p.nome) : '') + ': ' + real(p.valor) + ' para ' + esc(A.junta(p.quem.map(nome))) + '.</p>'; });
    h += '<ul class="c-cotas">' + C.ORDEM.filter(function (p) { return c[p]; }).map(function (p) { return '<li>' + foto(p) + '<span>' + esc(Nome(p)) + '</span><b>' + real(c[p]) + '</b></li>'; }).join('') + '</ul>';
    var ns = (d.itens || []).filter(function (x) { return it[x]; }).map(function (x) { return it[x].nome; });
    if (ns.length) h += '<p class="ajuda">Da lista: ' + esc(A.junta(ns)) + '.</p>';
    (d.hist || []).forEach(function (x) { h += '<p class="ajuda">' + dia(x.em) + ': ' + esc(Nome(d.por)) + ' ' + esc(x.t) + '.</p>'; });
    $('#dv-corpo').innerHTML = h;
    var minha = d.por === A.eu();
    if (!minha) $('#dv-corpo').insertAdjacentHTML('beforeend', '<p class="ajuda">Só ' + esc(GENTE[d.por]) + ', que lançou, pode alterar.</p>');
    $('#dv-cancelar').hidden = !minha; $('#dv-editar').hidden = !minha || d.cancelada; $('#dv-cancelar').textContent = d.cancelada ? 'Reativar' : 'Cancelar compra';
    $('#dlg-ver').showModal(); $('#dlg-ver').scrollTop = 0;
    if (d.fotos.length === 1) abrirFoto(d.fotos[0].id).then(function (u) { var im = $('#dv-corpo .c-abrir img'); if (vendo.id === id && im) im.src = u; }).catch(function () {});
  }
  $('#dv-corpo').addEventListener('click', function (ev) { var b = ev.target.closest('[data-nota]'); if (b) abrirNota(vendo.id, +b.dataset.nota); });

  /* ---------- nota em tela cheia: dois dedos ampliam, um dedo arrasta ou passa para a próxima ---------- */
  var nota = null, palco = $('#nt-palco'), im = $('#nt-img'), dedos = {}, gesto = null, toque = null;
  function abrirNota(id, k) { abrirImagens(dados.despesas[id].fotos, dados.despesas[id].nome, k, 'Nota de '); }
  function abrirImagens(l, nome, k, antes) { nota = { fotos: l, nome: nome, k: k || 0, antes: antes || '' }; dedos = {}; $('#dlg-nota').showModal(); verNota(k || 0); }
  function verNota(k) {
    var x = nota.fotos[k], n = nota.fotos.length, minha = nota;
    nota.k = k; nota.z = 1; nota.x = nota.y = 0;
    $('#nt-t').textContent = nota.nome + (n > 1 ? ', ' + (k + 1) + ' de ' + n : '');
    $('#nt-antes').hidden = $('#nt-depois').hidden = n < 2; $('#nt-antes').disabled = !k; $('#nt-depois').disabled = k === n - 1;
    im.alt = nota.antes + nota.nome + (n > 1 ? ', foto ' + (k + 1) : ''); im.src = x.mini || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; $('#nt-erro').textContent = 'Abrindo a foto…'; porNota();
    abrirFoto(x.id).then(function (u) { if (nota === minha && nota.k === k) { im.src = u; $('#nt-erro').textContent = ''; } })
      .catch(function () { if (nota === minha && nota.k === k) $('#nt-erro').textContent = navigator.onLine === false ? 'Sem internet. A foto inteira abre quando a conexão voltar.' : 'A foto não abriu. Ela pode ainda estar subindo do celular de quem lançou.'; });
  }
  function porNota() {
    var W = palco.clientWidth, H = palco.clientHeight, p = (im.naturalWidth || 3) / (im.naturalHeight || 4), w = Math.min(W, H * p), h = w / p;
    im.style.width = w + 'px'; im.style.height = h + 'px';
    nota.z = Math.min(8, Math.max(1, nota.z));
    var mx = Math.max(0, (w * nota.z - W) / 2), my = Math.max(0, (h * nota.z - H) / 2);
    nota.x = Math.min(mx, Math.max(-mx, nota.x)); nota.y = Math.min(my, Math.max(-my, nota.y));
    im.style.transform = 'translate(-50%,-50%) translate(' + nota.x + 'px,' + nota.y + 'px) scale(' + nota.z + ')';
    $('#nt-menos').disabled = nota.z <= 1; $('#nt-mais').disabled = nota.z >= 8;
  }
  // amplia mantendo parado o ponto (px, py), medido a partir do centro do palco
  function ampliar(z, px, py) { z = Math.min(8, Math.max(1, z)); var f = z / nota.z; nota.x = px - (px - nota.x) * f; nota.y = py - (py - nota.y) * f; nota.z = z; porNota(); }
  function passar(d) { var k = nota.k + d; if (k >= 0 && k < nota.fotos.length) verNota(k); }
  function lugar(ev) { var r = palco.getBoundingClientRect(); return { x: ev.clientX - r.left - r.width / 2, y: ev.clientY - r.top - r.height / 2 }; }
  function comecar() {
    var l = Object.keys(dedos).map(function (i) { return dedos[i]; });
    gesto = l.length ? { n: l.length, a: l[0], x: nota.x, y: nota.y, z: nota.z } : null;
    if (l.length > 1) { gesto.dist = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) || 1; gesto.mx = (l[0].x + l[1].x) / 2; gesto.my = (l[0].y + l[1].y) / 2; }
  }
  palco.addEventListener('pointerdown', function (ev) {
    if (Object.keys(dedos).length > 1) return;
    try { palco.setPointerCapture(ev.pointerId); } catch (e) {}
    var p = dedos[ev.pointerId] = lugar(ev);
    if (Object.keys(dedos).length === 1) nota.um = { p: p, t: Date.now(), z: nota.z }; else nota.um = null;
    comecar();
  });
  palco.addEventListener('pointermove', function (ev) {
    if (!dedos[ev.pointerId] || !gesto) return;
    dedos[ev.pointerId] = lugar(ev);
    var l = Object.keys(dedos).map(function (i) { return dedos[i]; });
    if (l.length > 1) {
      var z = Math.min(8, Math.max(1, gesto.z * Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) / gesto.dist)), f = z / gesto.z;
      nota.z = z; nota.x = (l[0].x + l[1].x) / 2 - (gesto.mx - gesto.x) * f; nota.y = (l[0].y + l[1].y) / 2 - (gesto.my - gesto.y) * f;
    } else { nota.x = gesto.x + l[0].x - gesto.a.x; nota.y = gesto.y + l[0].y - gesto.a.y; }
    porNota();
  });
  function soltar(ev) {
    var p = dedos[ev.pointerId]; if (!p) return;
    delete dedos[ev.pointerId]; comecar();
    var u = nota.um; if (!u || ev.type !== 'pointerup') return;
    nota.um = null;
    var dx = p.x - u.p.x, dy = p.y - u.p.y;
    if (u.z === 1 && Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) return passar(dx < 0 ? 1 : -1);
    if (Math.hypot(dx, dy) > 10 || Date.now() - u.t > 350) { toque = null; return; }
    if (toque && Date.now() - toque.t < 350 && Math.hypot(p.x - toque.x, p.y - toque.y) < 40) { toque = null; ampliar(nota.z > 1 ? 1 : 3, p.x, p.y); }
    else toque = { t: Date.now(), x: p.x, y: p.y };
  }
  palco.addEventListener('pointerup', soltar); palco.addEventListener('pointercancel', soltar);
  palco.addEventListener('wheel', function (ev) { ev.preventDefault(); var p = lugar(ev); ampliar(nota.z * Math.exp(-ev.deltaY / 300), p.x, p.y); }, { passive: false });
  $('#dlg-nota').addEventListener('gesturestart', function (ev) { ev.preventDefault(); });   // Safari: não amplia a página inteira
  $('#nt-mais').addEventListener('click', function () { ampliar(nota.z * 1.6, 0, 0); });
  $('#nt-menos').addEventListener('click', function () { ampliar(nota.z / 1.6, 0, 0); });
  $('#nt-antes').addEventListener('click', function () { passar(-1); });
  $('#nt-depois').addEventListener('click', function () { passar(1); });
  $('#dlg-nota').addEventListener('keydown', function (ev) { if (ev.key === 'ArrowLeft') passar(-1); else if (ev.key === 'ArrowRight') passar(1); });
  im.addEventListener('load', function () { if (nota) porNota(); });
  addEventListener('resize', function () { if ($('#dlg-nota').open) porNota(); });

  $('#dv-editar').addEventListener('click', function () { $('#dlg-ver').close(); abrirForm(vendo.id); });
  $('#dv-cancelar').addEventListener('click', function () {
    var id = vendo.id, base = vendo.base;
    A.comigo(function () {
      var a = dados.despesas[id], n = a.fotos.length, fs = n === 1 ? 'a foto' : 'as ' + n + ' fotos';
      function gravar() {
        var junto = {}, some = !a.cancelada && n;   // cancelar apaga as fotos; reativar traz a compra, não as fotos
        if (some) a.fotos.forEach(function (x) { junto['fotos/' + x.id] = null; });
        var d = Object.assign({}, a, { cancelada: !a.cancelada, fotos: some ? [] : a.fotos, hist: a.hist.concat({ em: Date.now(), t: a.cancelada ? 'reativou a compra' : 'cancelou a compra' + (some ? ' e apagou ' + fs + ' da nota' : '') }).slice(-30) });
        if ($('#dlg-ver').open) $('#dlg-ver').close();
        A.recado(salvar('despesas', id, d, base, { por: a.por }, junto) ? (d.cancelada ? 'Compra cancelada' + (some ? ' e ' + (n === 1 ? 'foto apagada' : 'fotos apagadas') : '') + '. Ela continua no histórico' : 'Compra reativada') : 'Esta compra mudou. Abra de novo');
      }
      if (a.cancelada || !n) return gravar();
      A.menu('Cancelar ' + a.nome + '?', 'Dá para reativar a compra depois, mas ' + fs + ' da nota ' + (n === 1 ? 'é apagada' : 'são apagadas') + ' de vez.', [['Cancelar e apagar ' + fs, '', gravar]]);
    });
  });

  /* ---------- pagar, confirmar, Pix ---------- */
  var pagando = null;
  /* um Pix por várias pessoas: um registro para cada dívida, todos com o mesmo grupo (g) e com quem pagou (quem) */
  function lote(id) { var a = dados.acertos[id]; return a.g ? Object.keys(dados.acertos).filter(function (x) { var b = dados.acertos[x]; return b.g === a.g && b.status === a.status && b.para === a.para; }).sort(function (x, y) { return (dados.acertos[y].de === a.quem) - (dados.acertos[x].de === a.quem) || C.ORDEM.indexOf(dados.acertos[x].de) - C.ORDEM.indexOf(dados.acertos[y].de); }) : [id]; }
  function juntos(ids) { return ids.filter(function (id) { return lote(id)[0] === id; }); }
  function valorLote(id) { return C.soma(lote(id).map(function (x) { return dados.acertos[x].valor; })); }
  function porQuem(id) { var a = dados.acertos[id], l = lote(id); return l.length > 1 || a.de !== a.quem ? ', por ' + esc(A.junta(l.map(function (x) { return nome(dados.acertos[x].de); }))) : ''; }
  function deve(p) { return Math.max(0, -C.saldos(dados.despesas, dados.acertos)[p].saldo); }
  function extras() { return Array.prototype.map.call($('#dp-gente').querySelectorAll(':checked'), function (x) { return x.value; }); }
  function somarExtras(ev) {
    var l = extras(), cabe = C.saldos(dados.despesas, dados.acertos)[pagando.para].saldo, v = $('#form-pagar').elements.valor, t = pagando.meu + C.soma(l.map(function (p) { return pagando.dividas[p]; }));
    $('#dp-erro').textContent = '';
    if (t > cabe && ev) { ev.target.checked = false; $('#dp-erro').textContent = GENTE[pagando.para] + ' só tem ' + real(cabe) + ' a receber. Com mais essa pessoa passaria disso.'; return; }
    pagando.sugerido = t; v.value = (t / 100).toFixed(2).replace('.', ','); v.readOnly = !!l.length;
    $('#dp-soma').textContent = l.length ? 'Você: ' + real(pagando.meu) + '. ' + l.map(function (p) { return GENTE[p] + ': ' + real(pagando.dividas[p]); }).join('. ') + '. Todos ficam em dia com o grupo; entre vocês, acertem por fora.' : '';
    atualizarPix();
  }
  $('#dp-gente').addEventListener('change', somarExtras);
  // o comprovante aparece só para quem pagou, por quem pagou e para quem recebeu
  function verComp(id, a) { return a.comp ? '<button type="button" class="link c-comp" data-comp="' + esc(id) + '">Ver comprovante</button>' : ''; }
  async function umaImagem(a) {   // de um PDF, a primeira página
    var x, doc;
    if (await ehPdf(a)) { doc = await abrirPdf(a); try { x = await paginaPdf(doc, 1); } finally { doc.destroy(); } } else x = await reduzir(a);
    return { id: novoId(), mini: x.mini, b64: await lerB64(x.b) };
  }
  function porque(e) { return e && e.name === 'PasswordException' ? 'Este PDF tem senha. Anexe uma foto da tela.' : e && e.name === 'SemLeitor' ? 'Para abrir PDF é preciso internet.' : 'Não consegui abrir o arquivo. Tente uma foto da tela.'; }
  function desenharComp() {
    var c = pagando.comp;
    $('#dp-mini').innerHTML = c ? '<li><img alt="Comprovante anexado" src="' + c.mini + '"><button type="button" class="link" data-tirac>Tirar</button></li>' : '';
    $('#dp-anexo').hidden = !!c; $('#dp-comp').disabled = !!pagando.preparando;
    $('#dp-comp-t').textContent = pagando.preparando ? 'Preparando o comprovante…' : 'Anexar comprovante (opcional)';
  }
  $('#dp-comp').addEventListener('change', async function () {
    var a = this.files[0], meu = pagando; this.value = '';
    if (!a) return;
    $('#dp-erro').textContent = ''; meu.preparando = 1; desenharComp();
    try { meu.comp = await umaImagem(a); } catch (e) { if (pagando === meu) $('#dp-erro').textContent = porque(e); }
    meu.preparando = 0; if (pagando === meu) desenharComp();
  });
  $('#dp-mini').addEventListener('click', function (ev) { if (!ev.target.closest('[data-tirac]')) return; pagando.comp = null; desenharComp(); $('#dp-comp').focus(); });
  var compDe = '';   // pagamento já marcado que vai receber o comprovante
  $('#c-comp').addEventListener('change', async function () {
    var a = this.files[0], id = compDe, x; this.value = '';
    if (!a) return;
    A.recado('Preparando o comprovante…');
    try { x = await umaImagem(a); } catch (e) { return A.recado(porque(e)); }
    mudarAcerto(id, 'pago', 'Comprovante anexado', x);
  });
  function abrirPagar(de, para, valor) {
    pagando = { de: de, para: para, sugerido: valor, meu: valor, dividas: {} };
    var l = C.ORDEM.filter(function (p) { return p !== de && p !== para && (pagando.dividas[p] = deve(p)); });
    $('#dp-gente').innerHTML = l.map(function (p) { return '<label><input type="checkbox" value="' + p + '">' + foto(p) + '<span>' + esc(GENTE[p]) + ' <small>' + real(pagando.dividas[p]) + '</small></span></label>'; }).join('');
    $('#dp-mais').hidden = !l.length; $('#dp-mais').open = false; $('#dp-soma').textContent = ''; $('#form-pagar').elements.valor.readOnly = false;
    $('#dp-t').textContent = 'Pagar ' + GENTE[para];
    $('#form-pagar').elements.valor.value = (valor / 100).toFixed(2).replace('.', ',');
    $('#dp-erro').textContent = ''; atualizarPix(); desenharComp(); $('#dlg-pagar').showModal();
  }
  var TIPO = { celular: 'celular', cpf: 'CPF', email: 'e-mail', aleatoria: 'aleatória' };
  // os campos de celular dos bancos esperam DDD e número, sem o +55
  function chaveLimpa(k) { return k.tipo === 'celular' ? k.chave.slice(3) : k.chave; }
  function chaveBonita(k) { var c = chaveLimpa(k); return k.tipo === 'celular' ? c.replace(/^(..)(.{5})/, '($1) $2-') : k.tipo === 'cpf' ? c.replace(/^(...)(...)(...)/, '$1.$2.$3-') : c; }
  function copiarPix(b, t, sim, antes) {
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = sim; setTimeout(function () { b.textContent = antes; }, 3000); }, function () { $('#dp-erro').textContent = 'Não deu para copiar neste navegador.'; });
  }
  function atualizarPix() {
    var v = C.lerValor($('#form-pagar').elements.valor.value), k = dados.pix[pagando.para];
    $('#dp-copiar').hidden = !k; $('#dp-codigo').hidden = !k || !v || !k.nome || !k.cidade;
    $('#dp-chave').innerHTML = k ? 'Chave Pix (' + TIPO[k.tipo] + ')<b>' + esc(chaveBonita(k)) + '</b>' : '';
    $('#dp-ajuda').textContent = k ? 'No app do seu banco, faça um Pix para essa chave' + (v ? ' no valor de ' + real(v) : '') + ' e confira o nome antes de confirmar' + (k.nome ? ': ' + k.nome : '') + '.' + (k.trocada ? ' Atenção: a chave de ' + GENTE[pagando.para] + ' foi trocada em ' + dia(k.em) + '. Se não souber por quê, confirme antes.' : '') : GENTE[pagando.para] + ' ainda não cadastrou a chave Pix. Combine direto e depois marque aqui.';
    return v;
  }
  $('#form-pagar').addEventListener('input', atualizarPix);
  $('#dp-copiar').addEventListener('click', function () {
    var k = dados.pix[pagando.para]; copiarPix(this, chaveLimpa(k), 'Chave copiada', 'Copiar chave Pix');
  });
  $('#dp-codigo').addEventListener('click', function () {
    var v = atualizarPix(), k = dados.pix[pagando.para]; copiarPix(this, C.pix(k.chave, k.nome, k.cidade, v), 'Código copiado', 'Copiar código com o valor');
  });
  $('#form-pagar').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    var v = atualizarPix();
    if (!v) { $('#dp-erro').textContent = 'Digite o valor que você pagou.'; return; }
    if (v > pagando.sugerido) { $('#dp-erro').textContent = 'O valor é maior que os ' + real(pagando.sugerido) + ' do acerto.'; return; }
    if (pagando.preparando) { $('#dp-erro').textContent = 'O comprovante ainda está sendo preparado. Espere um instante.'; return; }
    var pg = pagando, c = pg.comp, mais = extras();
    if (mais.length && (mais.some(function (p) { return deve(p) !== pg.dividas[p]; }) || deve(pg.de) < pg.meu)) { $('#dp-erro').textContent = 'As contas mudaram agora há pouco. Feche e abra de novo para ver os valores.'; return; }
    $('#dlg-pagar').close();
    A.comigo(async function () {
      var junto = {}, o = { valor: v, status: 'pago', em: Date.now() };
      if (c) { junto['fotos/' + c.id] = await esperar(c.id, c.b64, pg.de); o.comp = c.id; }
      if (mais.length) {
        o.quem = pg.de; o.g = novoId();
        salvarAcertos([pg.de].concat(mais).map(function (p) { return { id: novoId(), o: Object.assign({}, o, { valor: p === pg.de ? pg.meu : pg.dividas[p] }), de: p, para: pg.para }; }), junto);
      } else salvar('acertos', novoId(), o, null, { de: pg.de, para: pg.para }, junto);
      A.recado('Marcado como pago' + (mais.length ? ' por você e ' + A.junta(mais.map(function (p) { return GENTE[p]; })) : '') + '. ' + GENTE[pg.para] + ' confirma quando receber');
    });
  });
  function mudarAcerto(id, st, txt, novo) {
    A.comigo(async function () {
      var a = dados.acertos[id], junto = {}, o, ids = a && lote(id), antes = ids && ids.map(function (x) { return versao('acertos', x); }).join();
      if (!a) return;
      // quem recebe pode confirmar enquanto o comprovante é preparado: ele entra sem voltar o estado
      o = { valor: a.valor, status: novo && a.status === 'confirmado' ? 'confirmado' : st, em: a.em };
      if (novo && a.status === 'cancelado') return A.recado('Esse pagamento foi desfeito');
      if (novo) { junto['fotos/' + novo.id] = await esperar(novo.id, novo.b64, a.quem); o.comp = novo.id; } else if (a.comp && st !== 'cancelado') o.comp = a.comp;
      if (a.comp && a.comp !== o.comp) junto['fotos/' + a.comp] = null;   // trocado ou desfeito: a imagem antiga sai do banco
      if (ids.map(function (x) { return versao('acertos', x); }).join() !== antes) return A.recado('Esse pagamento mudou agora há pouco');
      salvarAcertos(ids.map(function (x) { var b = dados.acertos[x], n = Object.assign({}, o, { valor: b.valor }); if (b.g) n.g = b.g; if (b.quem !== b.de) n.quem = b.quem; return { id: x, o: n, de: b.de, para: b.para }; }), junto);
      A.recado(txt);
    });
  }
  function abrirPix() {
    A.comigo(function () {
      var k = dados.pix[A.eu()], f = $('#form-pix').elements;
      f.tipo.value = k ? k.tipo : 'celular'; f.chave.value = k ? k.chave : ''; f.nome.value = k ? k.nome : ''; f.cidade.value = k ? k.cidade : ''; $('#dx-erro').textContent = '';
      $('#dlg-pix').showModal();
    });
  }
  $('#form-pix').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = this.elements, c = C.normalizarPix(f.tipo.value, f.chave.value);
    if (!c) { $('#dx-erro').textContent = { celular: 'Digite o celular com DDD, por exemplo 11 91234-5678.', cpf: 'Esse CPF não confere.', email: 'Esse e-mail não parece certo.', aleatoria: 'A chave aleatória tem 36 caracteres, com traços.' }[f.tipo.value]; return; }
    var a = dados.pix[A.eu()], o = { tipo: f.tipo.value, chave: c, em: Date.now(), nome: C.letras(f.nome.value, 25), cidade: C.letras(f.cidade.value, 15) };
    if (a && a.chave === c) { o.em = a.em; if (!a.trocada) o.mesma = 1; }   // só completou o nome: não é troca de chave
    $('#dlg-pix').close();
    salvar('pix', A.eu(), o);
    A.recado('Chave Pix salva');
  });

  /* ---------- cliques ---------- */
  $('#c-corpo').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'), d = b && b.dataset, p;
    if (!b) return;
    if (d.diaC) { diaC = diaC === d.diaC ? '' : d.diaC; desenhar(); }
    else if (d.verDesp) abrirDetalhe(d.verDesp);
    else if (d.pagar) { p = d.pagar.split(','); abrirPagar(p[0], p[1], +p[2]); }
    else if (d.receber) {
      p = d.receber.split(',');
      A.menu('Já recebeu de ' + GENTE[p[0]] + '?', 'Isso marca ' + real(+p[2]) + ' como recebido e tira do acerto.', [['Sim, recebi ' + real(+p[2]), '', function () {
        A.comigo(function () { salvar('acertos', novoId(), { valor: +p[2], status: 'confirmado', em: Date.now() }, null, { de: p[0], para: p[1] }); A.recado('Recebimento registrado'); });
      }]]);
    }
    else if (d.comp) { p = dados.acertos[d.comp]; abrirImagens([{ id: p.comp, mini: '' }], 'Comprovante de ' + GENTE[p.quem]); }
    else if (d.recebi) mudarAcerto(d.recebi, 'confirmado', 'Recebimento confirmado');
    else if (d.nao) {
      p = dados.acertos[d.nao];
      var meu = p.status === 'pago' && p.quem === A.eu(), volta = real(valorLote(d.nao)) + ' de ' + A.junta(lote(d.nao).map(function (x) { return GENTE[dados.acertos[x].de]; })) + ' para ' + GENTE[p.para] + ' voltam para o acerto' + (p.comp ? ', e o comprovante é apagado' : '') + '.';
      A.menu(meu ? 'Pagamento para ' + GENTE[p.para] : 'Desfazer este pagamento?', meu ? real(valorLote(d.nao)) + ', aguardando confirmação.' : volta, (meu ? [[p.comp ? 'Trocar comprovante' : 'Anexar comprovante', 'Foto ou PDF', function () { compDe = d.nao; $('#c-comp').click(); }]] : []).concat([['Desfazer pagamento', meu ? volta : '', function () { mudarAcerto(d.nao, 'cancelado', 'Pagamento desfeito; o valor voltou para o acerto'); }]]));
    }
    else if ('pix' in d) abrirPix();
    else if ('sair' in d) A.menu('Sair das contas?', 'Para voltar, é só digitar a senha do grupo.', [['Sair', '', sair]]);
  });
  $('#lancar').addEventListener('click', function () { abrirForm(null); });
  $('#c-copiar').addEventListener('click', function () {
    var s = C.saldos(dados.despesas, dados.acertos), ids = Object.keys(dados.despesas).filter(function (id) { return !dados.despesas[id].cancelada; }).sort(function (a, b) { return dados.despesas[a].em - dados.despesas[b].em; });
    var t = '*Contas do Réveillon*\nTotal: ' + real(C.soma(ids.map(function (id) { return dados.despesas[id].total; }))) + '\n\n*Compras*\n' + ids.map(function (id) { var d = dados.despesas[id]; return '▫️ ' + d.nome + ': ' + real(d.total) + ' (' + A.junta(C.pagos(d).map(function (x) { return GENTE[x.p] + (C.pagos(d).length > 1 ? ' ' + real(x.valor) : ''); })) + ')'; }).join('\n') +
      '\n\n*Acerto*\n' + (C.acerto(s).map(function (p) { return '▫️ ' + GENTE[p.de] + ' paga ' + real(p.valor) + ' para ' + GENTE[p.para]; }).join('\n') || 'Ninguém deve nada');
    A.copiar(t, 'Resumo copiado, é só colar no WhatsApp');
  });
  document.querySelectorAll('[data-tela]').forEach(function (b) { b.addEventListener('click', function () { mostrar(b.dataset.tela === 'contas'); history.replaceState(null, '', b.dataset.tela === 'contas' ? '#contas' : location.pathname + location.search); }); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && aberta && !enviando) ligar(); });
  window.addEventListener('online', ligar);
  A.aoTrocarEu(function () { if (aberta) mostrar(true); });
  if (location.hash === '#contas') mostrar(true); else if (fila.length) ligar();   // lançou sem internet e fechou o app: sobe agora
})();
