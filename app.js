/* KaPHi 1240: medición de WhatsApp y herramientas de la página. Todo el contenido se lee sin JavaScript. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var TEL = '584167031428';
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function wa(texto) { return 'https://wa.me/' + TEL + '?text=' + encodeURIComponent(texto); }

  /* ── Medición ──
     Cada enlace a wa.me lleva data-origen. La tabla web_eventos acepta: flotante, nav, hero, contacto,
     catalogo, otro y cafes:<texto en minúsculas>. Solo se guarda desde el dominio real, no en local ni previews. */
  var URL_EV = 'https://jtjtrcfrarpnkezyactf.supabase.co/rest/v1/web_eventos';
  var KEY_EV = 'sb_publishable_06bZXj57wxg6ODaJ7-XPPA_aaG8yc2e';
  window.kaphiEventos = window.kaphiEventos || [];
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    if (!a) return;
    var origen = a.dataset.origen || 'otro';
    window.kaphiEventos.push({ evento: 'whatsapp_click', origen: origen });
    document.dispatchEvent(new CustomEvent('kaphi:whatsapp', { detail: { origen: origen } }));
    if (!/(^|\.)kaphi1240\.com$/.test(location.hostname)) return;
    try {
      fetch(URL_EV, {
        method: 'POST', keepalive: true,
        headers: { apikey: KEY_EV, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ evento: 'whatsapp_click', origen: origen, pagina: location.pathname.slice(0, 200) })
      }).catch(function () {});
      if (typeof window.va === 'function') window.va('event', { name: 'whatsapp_click', data: { origen: origen } });
    } catch (err) { /* medir nunca frena el clic */ }
  }, true);

  /* ── Altímetro ── */
  var alti = $('.alti b');
  if (alti) {
    var pend = false;
    var mide = function () {
      pend = false;
      var h = document.documentElement;
      var p = Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight));
      alti.textContent = Math.round(p * 1240).toLocaleString('de-DE') + ' m';
    };
    addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(mide); } }, { passive: true });
    mide();
  }

  /* ── Menú de celular: se cierra al elegir, al tocar fuera o con Escape. ── */
  var menu = $('.menu');
  if (menu) {
    document.addEventListener('click', function (e) { if (menu.open && (!menu.contains(e.target) || e.target.closest('nav a'))) menu.open = false; });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });
  }

  /* ── El chigüire habla ── */
  var ch = $('.chigui'), globo = $('.globo');
  if (ch) {
    var frases = ['Tranquilo. Ya va colando.', '¿Apurado? Yo no.', 'El café espera. El jefe también.', 'Otra tacita y seguimos.', 'A 1.240 metros nadie corre.'], n = 0, reloj;
    ch.addEventListener('click', function () {
      globo.textContent = frases[n++ % frases.length];
      globo.classList.add('si'); clearTimeout(reloj);
      reloj = setTimeout(function () { globo.classList.remove('si'); }, 3200);
    });
  }

  /* ── Test ── */
  var CAFES = {
    'clásico': { n: 'Clásico', f: '#346639', t: '#FFFFFD', d: 'Limpio y brillante: cítrico, caramelo y un toque floral.' },
    'natural': { n: 'Natural', f: '#E6DDCB', t: '#171919', d: 'Frutal y dulce: frutos rojos, miel y chocolate.' },
    'oscuro': { n: 'Oscuro', f: '#171919', t: '#FFFFFD', d: 'Profundo e intenso: cacao, tabaco y cedro.' }
  };
  var foto = function (k, ch) { return '/img/' + (k === 'cajita' ? 'caja-kaphi-clasico' : 'bolsa-kaphi-' + (k === 'natural' ? 'kraft' : 'blanca')) + (ch ? '-240' : '') + '.webp'; };
  var test = $('#form-test');
  if (test) test.addEventListener('change', function () {
    var v = $$('input:checked', test).map(function (i) { return i.value; }), res = $('.res');
    if (v.length < 3) { $('.res p').textContent = v.length === 1 ? 'Vas bien. Faltan dos preguntas.' : 'Una más y te digo cuál es.'; return; }
    var c = {}; v.forEach(function (x) { c[x] = (c[x] || 0) + 1; });
    /* Si hay empate manda el sabor, que es la primera pregunta. */
    var g = v.reduce(function (a, b) { return c[b] > c[a] ? b : a; }), k = CAFES[g];
    res.style.setProperty('--rf', k.f); res.style.setProperty('--rt', k.t);
    $('.res strong').textContent = 'Lo tuyo es el ' + k.n + '.'; $('.res p').textContent = k.d;
    var im = $('.res img'); im.src = foto(g); im.hidden = false; res.classList.remove('sale'); void res.offsetWidth; res.classList.add('sale');
    var b = $('.res .btn'); b.hidden = false; b.dataset.cafe = g; b.textContent = 'Sumar ' + k.n + ' a mi pedido';
  });

  /* ── Pedido ── */
  var ped = $('#form-pedido');
  if (ped) {
    var cant = { 'clásico': 0, 'cajita': 0, 'natural': 0, 'oscuro': 0 }, bolsas = Object.keys(CAFES), enviar = $('.ticket .btn'), pre = $('.ticket pre'), barra = $('.barra'), sumas = $$('[data-suma]'), enPedido = false;
    /* El pedido se recuerda dos semanas en este teléfono. La zona no se guarda. */
    try {
      var g0 = JSON.parse(localStorage.getItem('kaphi-pedido') || 'null');
      if (g0 && Date.now() - g0.f < 12096e5) {
        Object.keys(cant).forEach(function (k) { cant[k] = Math.max(0, Math.min(99, parseInt(g0.c[k], 10) || 0)); });
        $$('input[name=tam],input[name=mol]', ped).forEach(function (i) { if (i.value === g0.t || i.value === g0.m) i.checked = true; });
      }
    } catch (err) { /* sin almacenamiento, el pedido empieza vacío */ }
    /* La mesa muestra lo que lleva el pedido: una bolsa por unidad, con su tamaño, hasta ocho. */
    var mesa = $('.mesa'), TOPE = 8;
    var sirve = function (t) {
      var ks = []; Object.keys(cant).forEach(function (k) { for (var i = 0; i < cant[k]; i++) ks.push(k); });
      var sobra = ks.length - TOPE; ks = ks.slice(0, TOPE);
      mesa.classList.toggle('vacia', !ks.length);
      if (!ks.length) ks = ['clásico', 'natural', 'oscuro'];
      var hay = $$('img', mesa), van = ks.map(function (k, i) { return k + i; });
      hay.forEach(function (m) { if (van.indexOf(m.dataset.k) < 0) m.remove(); });
      ks.forEach(function (k, i) {
        var m = $('img[data-k="' + k + i + '"]', mesa);
        if (!m) { m = new Image(); m.alt = ''; m.width = 240; m.height = k === 'cajita' ? 314 : 404; m.src = foto(k, true); m.dataset.k = k + i; m.style.setProperty('--g', ((i * 37) % 9 - 4) + 'deg'); }
        m.className = k === 'cajita' ? 'cj' : ''; if (mesa.children[i] !== m) mesa.insertBefore(m, mesa.children[i] || null);
      });
      mesa.style.setProperty('--n', ks.length); mesa.dataset.t = t;
      if (sobra > 0) mesa.dataset.mas = '+' + sobra; else delete mesa.dataset.mas;
    };
    var pinta = function () {
      var t = $('input[name=tam]:checked', ped).value, m = $('input[name=mol]:checked', ped).value, z = $('#zona').value.trim();
      var l = Object.keys(cant).filter(function (k) { return cant[k]; }).map(function (k) { return '• ' + cant[k] + ' × ' + (k === 'cajita' ? 'Clásico 250 g en cajita' : CAFES[k].n + ' ' + t); });
      Object.keys(cant).forEach(function (k) { $('output[data-c="' + k + '"]').textContent = cant[k]; });
      var msg = l.length ? 'Hola, KaPHi. Quiero pedir:\n' + l.join('\n') + '\n' + m + (z ? '\nZona: ' + z : '') + '\n¿Me confirman el precio y la entrega?' : '';
      pre.textContent = msg || 'Elige al menos un café y aquí aparece tu mensaje.';
      enviar.href = wa(msg || 'Hola, KaPHi. Quiero pedir café. ¿Me ayudan a elegir?');
      enviar.lastChild.textContent = msg ? 'Enviar por WhatsApp' : 'Pedir ayuda por WhatsApp';
      sirve(t);
      try { localStorage.setItem('kaphi-pedido', JSON.stringify({ c: cant, t: t, m: m, f: Date.now() })); } catch (err) { /* nada que hacer */ }
      var tot = Object.keys(cant).reduce(function (a, k) { return a + cant[k]; }, 0);
      if (barra) { var u = !cant.cajita ? 'bolsa' : cant.cajita === tot ? 'cajita' : 'paquete'; $('span', barra).textContent = tot + ' ' + u + (tot === 1 ? '' : 's'); barra.hidden = !tot || enPedido; }
      sumas.forEach(function (b) { var q = cant[b.dataset.suma]; b.textContent = q ? 'Sumar otra (' + q + ')' : 'Sumar al pedido'; });
    };
    var suma = function (k, d) { cant[k] = Math.max(0, Math.min(99, cant[k] + d)); pinta(); };
    ped.addEventListener('click', function (e) { var b = e.target.closest('button[data-d]'); if (b) suma(b.dataset.c, +b.dataset.d); });
    /* La bolsa vuela desde su foto hasta la barra del pedido. */
    var vuela = function (b) {
      var o = $('.bol img', b.closest('.cafe')), d = barra && barra.getBoundingClientRect();
      if (quieto || !o || !o.animate || !d || !d.width) return;
      var r = o.getBoundingClientRect(), c = o.cloneNode(); c.className = 'vuela'; c.alt = '';
      c.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px'; document.body.appendChild(c);
      var dx = d.left + 40 - r.left - r.width / 2, dy = d.top + d.height / 2 - r.top - r.height / 2;
      c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx * .4 + 'px,' + (dy * .3 - 70) + 'px) scale(.6) rotate(-10deg)', opacity: 1, offset: .45 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.08) rotate(14deg)', opacity: .5 }], { duration: 760, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = function () { c.remove(); };
    };
    sumas.forEach(function (b) { b.hidden = false; b.addEventListener('click', function () { suma(b.dataset.suma, 1); vuela(b); }); });
    /* Dentro del pedido sobran la barra y el botón flotante: el mensaje ya tiene su propio botón. */
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) {
      enPedido = en[0].isIntersecting; document.body.classList.toggle('en-pedido', enPedido); pinta();
    }, { rootMargin: '-35% 0px -35% 0px' }).observe($('#pedido'));
    ped.addEventListener('input', pinta);
    ped.addEventListener('submit', function (e) { e.preventDefault(); });
    var ir = function () { $('#pedido').scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' }); };
    var rb = $('.res .btn'); if (rb) rb.addEventListener('click', function () { if (!cant[rb.dataset.cafe]) suma(rb.dataset.cafe, 1); enviar.dataset.origen = 'cafes:test'; ir(); });
    var cb = $('#calc-pedir'); if (cb) cb.addEventListener('click', function () {
      var c = cb.dataset, ks = bolsas.filter(function (x) { return cant[x]; }), n = +c.n;
      /* Reparte las bolsas del mes entre los cafés ya elegidos. */
      if (!ks.length) ks = ['clásico'];
      ks.forEach(function (k, i) { cant[k] = Math.floor(n / ks.length) + (i < n % ks.length ? 1 : 0); });
      $('input[name=tam][value="' + c.tam + '"]', ped).checked = true; enviar.dataset.origen = 'cafes:calculadora'; pinta(); ir();
    });
    pinta();
  }

  /* ── Calculadora ── agua por gramo de café: puntos de partida, se ajustan al gusto. */
  var calc = $('#form-calc');
  if (calc) {
    var cuenta = function () {
      var met = $('input[name=met]:checked', calc), tz = +$('#tazas').value, r = +met.dataset.r, ml = +met.dataset.ml;
      var g = ml / r, dia = g * tz, mes = dia * 30;
      var tam = mes <= 500 ? 250 : mes <= 1500 ? 500 : 1000, nb = Math.max(1, Math.ceil(mes / tam)), et = tam === 1000 ? '1 kg' : tam + ' g';
      $('#tz').textContent = tz + (tz === 1 ? ' taza' : ' tazas');
      $('#o-g').textContent = Math.round(dia) + ' g'; $('#o-ml').textContent = Math.round(ml * tz).toLocaleString('de-DE') + ' ml';
      $('#o-b').textContent = nb + (nb === 1 ? ' bolsa' : ' bolsas') + ' de ' + et;
      $('#o-r').textContent = Math.floor(250 / g);
      var b = $('#calc-pedir'); b.dataset.tam = et; b.dataset.n = nb;
      $$('.recetas article').forEach(function (a) { a.hidden = a.dataset.met !== met.value; });
    };
    calc.addEventListener('input', cuenta); cuenta();
  }

  /* ── Consumo de un local ── 18 g por espresso doble y 4,33 semanas al mes. */
  var local = $('#form-local');
  if (local) {
    var gasto = function () {
      var c = +$('#cafes-dia').value, d = +$('input[name=dias]:checked', local).value, kg = Math.ceil(c * 18 * d * 4.33 / 1000);
      $('#cd').textContent = c + ' cafés'; $('#o-kg').textContent = kg + ' kg';
      $('#pedir-local').href = wa('Hola, KaPHi. Tengo un restaurante o cafetería y quiero una propuesta de café.\nServimos unos ' + c + ' cafés al día, ' + d + ' días a la semana.\nCalculo unos ' + kg + ' kg al mes.');
    };
    local.addEventListener('input', gasto); local.addEventListener('submit', function (e) { e.preventDefault(); }); gasto();
  }

  /* ── Consumo de una oficina ── 10 g por taza de colador y 22 días de trabajo. */
  var ofi = $('#form-oficina');
  if (ofi) {
    var toma = function () {
      var n = +$('#gente').value, t = +$('input[name=tz-of]:checked', ofi).value, kg = (n * t * 220 / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 });
      $('#og').textContent = n + ' personas'; $('#of-kg').textContent = kg + ' kg';
      $('#pedir-oficina').href = wa('Hola, KaPHi. Quiero café para una oficina.\nSomos ' + n + ' personas y tomamos ' + t + (t === 1 ? ' taza' : ' tazas') + ' al día cada una.\nCalculo unos ' + kg + ' kg al mes. ¿Me ayudan con una propuesta?');
    };
    ofi.addEventListener('input', toma); ofi.addEventListener('submit', function (e) { e.preventDefault(); }); toma();
  }

  /* ── Cronómetro ── Guarda la hora en que termina cada paso: sigue exacto aunque el teléfono se bloquee. */
  var fc = $('#form-crono');
  if (fc) {
    var FASES = {
      Colador: [['Moja el café con un poco de agua y espera.', 30], ['Vierte el resto despacio, en círculos, y deja que cuele.', 150]],
      V60: [['Moja el café con el doble de su peso en agua y espera.', 30], ['Vierte el resto en círculos, en dos o tres tandas.', 150]],
      Greca: [['Fuego bajo y tapa abierta. Si burbujea antes, retírala.', 240]],
      Prensa: [['Vierte toda el agua, remueve suave, tapa y espera.', 240], ['Baja el émbolo despacio.', 20]]
    };
    var irB = $('#cr-ir'), cero = $('#cr-cero'), fase = $('.fase'), hora = $('.hora'), nivel = $('.nivel'), pas = [], nf = -1, fin = 0, resta = 0, tic = 0, luz = null;
    var reloj2 = function (s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
    var suma2 = function (a) { return a.reduce(function (x, f) { return x + f[1]; }, 0); };
    var dibuja = function (q) {
      var tot = suma2(pas), van = nf < 0 ? 0 : suma2(pas.slice(0, nf)) + pas[nf][1] - q;
      hora.textContent = reloj2(nf < 0 ? tot : q); nivel.style.transform = 'translate(' + (quieto ? 0 : -((van * 9) % 120)) + 'px,' + (150 - 138 * van / tot).toFixed(1) + 'px)';
    };
    var apaga = function () { clearInterval(tic); tic = 0; if (luz) { luz.release().catch(function () {}); luz = null; } };
    var limpia = function () {
      apaga(); nf = -1; resta = 0; pas = FASES[$('input[name=cf]:checked', fc).value];
      fase.textContent = 'Ten el café molido y el agua caliente.'; irB.textContent = 'Empezar'; cero.hidden = true; dibuja(0);
    };
    var late = function () {
      var q = (fin - Date.now()) / 1000;
      while (q <= 0) {
        if (nf === pas.length - 1) { apaga(); dibuja(0); nf = -2; fase.textContent = 'Listo. Sirve y tómate tu tiempo.'; irB.textContent = 'Hacer otro'; cero.hidden = true; if (navigator.vibrate) navigator.vibrate([200, 100, 200]); return; }
        nf++; fin += pas[nf][1] * 1000; q = (fin - Date.now()) / 1000; fase.textContent = pas[nf][0]; if (navigator.vibrate) navigator.vibrate(200);
      }
      dibuja(q);
    };
    var arranca = function () {
      if (nf < 0) { nf = 0; resta = pas[0][1]; fase.textContent = pas[0][0]; }
      fin = Date.now() + resta * 1000; irB.textContent = 'Pausar'; cero.hidden = false; tic = setInterval(late, 200); late();
      if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { if (tic) luz = l; else l.release(); }).catch(function () {});
    };
    irB.addEventListener('click', function () {
      if (tic) { resta = (fin - Date.now()) / 1000; apaga(); irB.textContent = 'Seguir'; } else { if (nf === -2) limpia(); arranca(); }
    });
    cero.addEventListener('click', function () { limpia(); irB.focus(); });
    var mideC = function () {
      var m = $('input[name=cf]:checked', fc), n = +$('#cr-tz').value, ml = +m.dataset.ml;
      $('#cr-n').textContent = n + (n === 1 ? ' taza' : ' tazas'); $('#cr-g').textContent = Math.round(ml / +m.dataset.r * n) + ' g'; $('#cr-ml').textContent = (ml * n).toLocaleString('de-DE') + ' ml';
    };
    fc.addEventListener('input', function (e) { mideC(); if (e.target.name === 'cf') limpia(); });
    fc.addEventListener('submit', function (e) { e.preventDefault(); });
    irB.hidden = false; mideC(); limpia();
  }

  /* ── El viaje del vaso ──
     El vaso de la portada recorre las .parada según el scroll. Sin JavaScript o con movimiento reducido
     no se mueve, y cada parada muestra su propia foto. */
  var viaje = $('.viaje'), taza = $('.taza');
  if (viaje && !quieto) {
    var fijos = $$('.parada', viaje), granos = $$('.grano', viaje), pts = [], ahora = null, meta = 0, corre = false, px = 0, py = 0, mx = 0, my = 0;
    var mideV = function () {
      var antes = taza.style.transform; taza.style.transform = 'none';
      pts = [taza].concat(fijos).map(function (e) {
        var r = e.getBoundingClientRect(), y = r.top + scrollY + r.height / 2;
        return { x: r.left + r.width / 2, y: y, k: Math.max(y, innerHeight / 2), w: r.width, r: +(e.dataset.r || -5) };
      });
      /* La última parada llega cuando su sección ya se ve completa. */
      var u = pts.length - 1; pts[u].k = Math.max(pts[u - 1].k + 200, Math.min(pts[u].k, viaje.getBoundingClientRect().bottom + scrollY - innerHeight / 2 - 40));
      taza.style.transform = antes;
    };
    var pon = function () {
      var y = ahora + innerHeight / 2, i = 0;
      while (i < pts.length - 2 && y > pts[i + 1].k) i++;
      var a = pts[i], b = pts[i + 1], t = Math.max(0, Math.min(1, (y - a.k) / (b.k - a.k)));
      /* En una columna el vaso espera en su parada antes de seguir. */
      if (i && innerWidth <= 820) t = Math.max(0, (t - .38) / .62);
      var s = t * t * (3 - 2 * t), o = pts[0];
      var x = a.x + (b.x - a.x) * s - Math.sin(Math.PI * t) * innerWidth * .05, yy = a.y + (b.y - a.y) * s;
      var rot = a.r + (b.r - a.r) * s + Math.sin(2 * Math.PI * t) * 13;
      taza.style.transform = 'translate3d(' + (x - o.x + px * 10).toFixed(1) + 'px,' + (yy - o.y + py * 8).toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + ((a.w + (b.w - a.w) * s) / o.w).toFixed(3) + ')';
      /* En una columna el segundo tramo cruza texto: ahí el vaso se desvanece. */
      taza.style.opacity = i && innerWidth <= 820 ? Math.max(.06, 1 - 1.5 * Math.sin(Math.PI * t)).toFixed(2) : 1;
      granos.forEach(function (g) { var p = +g.dataset.p; g.style.transform = 'translate3d(' + (px * p * 34).toFixed(1) + 'px,' + (((ahora - g.parentNode.offsetParent.offsetTop) * -p * .22) + py * p * 26).toFixed(1) + 'px,0) rotate(' + (ahora * p * .12).toFixed(1) + 'deg)'; });
    };
    var paso = function () {
      ahora += (meta - ahora) * .16; px += (mx - px) * .08; py += (my - py) * .08;
      var listo = Math.abs(meta - ahora) < .4 && Math.abs(mx - px) + Math.abs(my - py) < .01;
      if (listo) ahora = meta;
      pon(); corre = !listo; if (corre) requestAnimationFrame(paso);
    };
    var anda = function () { meta = Math.min(scrollY, viaje.offsetHeight); if (!corre) { corre = true; requestAnimationFrame(paso); } };
    var arma = function () { mideV(); ahora = meta = Math.min(scrollY, viaje.offsetHeight); pon(); };
    document.documentElement.classList.add('viaja'); arma();
    addEventListener('scroll', anda, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(arma).observe(viaje); else addEventListener('resize', arma);
    if (matchMedia('(hover:hover)').matches) viaje.addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; anda(); });
    /* Al tocarlo se agita y saltan granos. */
    $('.pista').hidden = false;
    taza.addEventListener('click', function () {
      if (!taza.animate) return;
      $('img', taza).animate([{ transform: 'none' }, { transform: 'rotate(-13deg) translateY(-7%)' }, { transform: 'rotate(11deg) translateY(2%)' }, { transform: 'rotate(-8deg) translateY(-4%)' }, { transform: 'rotate(5deg)' }, { transform: 'none' }], { duration: 760, easing: 'ease-in-out' });
      var r = taza.getBoundingClientRect(), cx = r.left + r.width / 2 - 26, cy = r.top + r.height * .2;
      for (var i = 0; i < 9; i++) (function (i) {
        var g = new Image(); g.src = '/img/grano-cafe.webp'; g.alt = ''; g.className = 'salta'; document.body.appendChild(g);
        var dx = (i - 4) * r.width * .2 + (Math.random() - .5) * 60, up = r.height * (.35 + Math.random() * .4), gi = (Math.random() - .5) * 900;
        g.animate([{ transform: 'translate(' + cx + 'px,' + cy + 'px) scale(.3)', easing: 'cubic-bezier(.2,.7,.5,1)' }, { transform: 'translate(' + (cx + dx * .6) + 'px,' + (cy - up) + 'px) rotate(' + gi * .5 + 'deg)', offset: .4, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translate(' + (cx + dx) + 'px,' + (innerHeight + 90) + 'px) rotate(' + gi + 'deg)' }], { duration: 1300 + Math.random() * 500 }).onfinish = function () { g.remove(); };
      })(i);
    });
  }

  /* ── Videos: se descargan al acercarse; con ahorro de datos o movimiento reducido queda la foto. ── */
  var vs = $$('video[data-src]'), con = navigator.connection || {}, bps = $$('.pausa'), parado = quieto || con.saveData || /2g/.test(con.effectiveType || '');
  function toca(v) { if (!v.src) v.src = v.dataset.src; var p = v.play(); if (p) p.catch(function () {}); }
  if (vs.length && 'IntersectionObserver' in window) {
    var vis = [];
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        var i = vis.indexOf(x.target);
        if (x.isIntersecting) { if (i < 0) vis.push(x.target); if (!parado) toca(x.target); } else { if (i >= 0) vis.splice(i, 1); x.target.pause(); }
      });
    }, { rootMargin: '120px' });
    vs.forEach(function (v) { io.observe(v); });
    var rot = function () { bps.forEach(function (b) { b.hidden = false; b.textContent = parado ? 'Ver los videos' : 'Pausar los videos'; }); };
    bps.forEach(function (b) { b.addEventListener('click', function () { parado = !parado; rot(); vis.forEach(function (v) { if (parado) v.pause(); else toca(v); }); }); });
    rot();
    var alt = $('.altura');
    if (alt) new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { alt.classList.add('va'); o.disconnect(); } }, { threshold: .35 }).observe(alt);
  }
})();
