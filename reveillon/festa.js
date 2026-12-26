/* Fogos de verdade: uma ocasião toda comprada solta alguns; a lista inteira, um show. Quem pediu menos movimento no celular vê só o aviso. */
window.Festa = (function () {
  var A = window.App, $ = A.$, tela = null, pinta, fim = 0, proximo = 0, faiscas = [], ultimo = 0;
  function parado() { return matchMedia('(prefers-reduced-motion:reduce)').matches; }
  function estoura() {
    var cores = document.documentElement.classList.contains('escuro') ? A.CORES : A.CORES_CLARO, cor = cores[Math.floor(Math.random() * cores.length)];
    var x = innerWidth * (.15 + Math.random() * .7), y = innerHeight * (.12 + Math.random() * .4), n = 46, forca = Math.min(innerWidth, 620) * (.42 + Math.random() * .25);
    for (var k = 0; k < n; k++) {
      var a = k / n * 2 * Math.PI, v = forca * (k % 2 ? 1 : .62) * (.92 + Math.random() * .16);
      faiscas.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, dura: 1 + Math.random() * .5, cor: cor });
    }
  }
  function quadro(agora) {
    if (!tela) return;
    var dt = Math.min(.05, (agora - ultimo) / 1000 || .016); ultimo = agora;
    if (agora < fim && agora >= proximo) { estoura(); proximo = agora + 260 + Math.random() * 320; }
    pinta.clearRect(0, 0, innerWidth, innerHeight);
    faiscas = faiscas.filter(function (f) {
      f.t += dt; if (f.t >= f.dura) return false;
      var freio = Math.pow(.14, dt); f.vx *= freio; f.vy = f.vy * freio + 130 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      pinta.globalAlpha = Math.min(1, (f.dura - f.t) * 1.8); pinta.strokeStyle = pinta.fillStyle = f.cor;
      pinta.beginPath(); pinta.moveTo(f.x, f.y); pinta.lineTo(f.x - f.vx * .06, f.y - f.vy * .06); pinta.stroke();
      pinta.beginPath(); pinta.arc(f.x, f.y, 2.4, 0, 7); pinta.fill();
      return true;
    });
    if (agora < fim || faiscas.length) requestAnimationFrame(quadro); else apagar();
  }
  function apagar() { if (tela) tela.remove(); tela = null; faiscas = []; }
  function soltar(ms) {
    if (parado() || document.hidden) return;
    var agora = performance.now(); fim = Math.max(fim, agora + ms);
    if (tela) return;
    var d = Math.min(2, devicePixelRatio || 1);
    tela = document.createElement('canvas'); tela.id = 'festa'; tela.setAttribute('aria-hidden', 'true');
    tela.width = innerWidth * d; tela.height = innerHeight * d; pinta = tela.getContext('2d'); pinta.scale(d, d); pinta.lineWidth = 2.6; pinta.lineCap = 'round';
    document.body.appendChild(tela); proximo = 0; ultimo = agora; requestAnimationFrame(quadro);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { fim = 0; apagar(); } });

  function show(ms) { soltar(ms); var c = $('.ceu'); c.classList.add('show'); setTimeout(function () { c.classList.remove('show'); }, ms); }
  // junta ao "Queijo comprado / Desfazer" que já está na tela, para não perder o desfazer
  function avisar(t) {
    setTimeout(function () {
      var r = $('#recado');
      if (!r.hidden && !r.querySelector('button').hidden) { var e = r.querySelector('span'); e.textContent += (/!$/.test(e.textContent) ? ' ' : '. ') + t; } else A.recado(t);
    }, 0);
  }

  var antes = null, leu = false, abriu = false;
  A.aoDesenhar(function () {
    var it = A.dados().itens, oc = A.dados().ocasioes || {}, ids = Object.keys(it), agora = { ok: {}, cheias: {}, tudo: ids.length > 0 && ids.every(function (id) { return it[id].ok; }) }, l = Banco.lido() > 0;
    ids.forEach(function (id) { if (it[id].ok) agora.ok[id] = 1; });
    Object.keys(oc).forEach(function (o) { var x = ids.filter(function (id) { return it[id].oca === o; }); agora.cheias[o] = x.length > 0 && x.every(function (id) { return it[id].ok; }); });
    var a = antes, mesma = leu === l; antes = agora; leu = l;
    if (l && !abriu) { abriu = true; if (agora.tudo && A.aberta()) show(4000); return; }   // abriu com tudo pronto
    if (!a || !mesma || !(A.aberta() || A.mercado())) return;
    var novos = ids.filter(function (id) { return agora.ok[id] && !a.ok[id]; });   // só compra faz festa; apagar o último item, não
    if (!novos.length) return;
    if (agora.tudo && !a.tudo) { show(8000); avisar('A lista está completa!'); return; }
    var c = Object.keys(agora.cheias).filter(function (o) { return agora.cheias[o] && !a.cheias[o] && novos.some(function (id) { return it[id].oca === o; }); });
    if (c.length) { soltar(1900); avisar(A.junta(c.map(function (o) { return oc[o].nome; })) + (c.length > 1 ? ' completas!' : ': tudo comprado!')); }
  });
  return { soltar: soltar };
})();
