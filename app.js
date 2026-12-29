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
    'natural': { n: 'Natural', f: '#87332D', t: '#FFFFFD', d: 'Frutal y dulce: frutos rojos, miel y chocolate.' },
    'oscuro': { n: 'Oscuro', f: '#171919', t: '#FFFFFD', d: 'Profundo e intenso: cacao, tabaco y cedro.' }
  };
  var test = $('#form-test');
  if (test) test.addEventListener('change', function () {
    var v = $$('input:checked', test).map(function (i) { return i.value; }), res = $('.res');
    if (v.length < 3) { $('.res p').textContent = v.length === 1 ? 'Vas bien. Faltan dos preguntas.' : 'Una más y te digo cuál es.'; return; }
    var c = {}; v.forEach(function (x) { c[x] = (c[x] || 0) + 1; });
    /* Si hay empate manda el sabor, que es la primera pregunta. */
    var g = v.reduce(function (a, b) { return c[b] > c[a] ? b : a; }), k = CAFES[g];
    res.style.setProperty('--rf', k.f); res.style.setProperty('--rt', k.t);
    $('.res strong').textContent = 'Lo tuyo es el ' + k.n + '.'; $('.res p').textContent = k.d;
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
    var pinta = function () {
      var t = $('input[name=tam]:checked', ped).value, m = $('input[name=mol]:checked', ped).value, z = $('#zona').value.trim();
      var l = Object.keys(cant).filter(function (k) { return cant[k]; }).map(function (k) { return '• ' + cant[k] + ' × ' + (k === 'cajita' ? 'Clásico 250 g en cajita' : CAFES[k].n + ' ' + t); });
      Object.keys(cant).forEach(function (k) { $('output[data-c="' + k + '"]').textContent = cant[k]; });
      var msg = l.length ? 'Hola, KaPHi. Quiero pedir:\n' + l.join('\n') + '\n' + m + (z ? '\nZona: ' + z : '') + '\n¿Me confirman el precio y la entrega?' : '';
      pre.textContent = msg || 'Elige al menos un café y aquí aparece tu mensaje.';
      enviar.href = wa(msg || 'Hola, KaPHi. Quiero pedir café. ¿Me ayudan a elegir?');
      enviar.lastChild.textContent = msg ? 'Enviar por WhatsApp' : 'Pedir ayuda por WhatsApp';
      try { localStorage.setItem('kaphi-pedido', JSON.stringify({ c: cant, t: t, m: m, f: Date.now() })); } catch (err) { /* nada que hacer */ }
      var tot = Object.keys(cant).reduce(function (a, k) { return a + cant[k]; }, 0);
      if (barra) { var u = !cant.cajita ? 'bolsa' : cant.cajita === tot ? 'cajita' : 'paquete'; $('span', barra).textContent = tot + ' ' + u + (tot === 1 ? '' : 's'); barra.hidden = !tot || enPedido; }
      sumas.forEach(function (b) { var q = cant[b.dataset.suma]; b.textContent = q ? 'Sumar otra (' + q + ')' : 'Sumar al pedido'; });
    };
    var suma = function (k, d) { cant[k] = Math.max(0, Math.min(99, cant[k] + d)); pinta(); };
    ped.addEventListener('click', function (e) { var b = e.target.closest('button[data-d]'); if (b) suma(b.dataset.c, +b.dataset.d); });
    sumas.forEach(function (b) { b.hidden = false; b.addEventListener('click', function () { suma(b.dataset.suma, 1); }); });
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

  /* ── Portada: montaje en bucle que se carga después de la foto y se puede pausar. ── */
  var hv = $('#vertido'), ca = navigator.connection || {};
  if (hv) {
    var esc = hv.parentNode, otra = $('.otra'), alto = false;
    var rotula = function () { otra.textContent = hv.paused ? 'Ver el video' : 'Pausar'; otra.hidden = false; };
    var sirve = function () { if (!hv.src) hv.src = hv.dataset.srcHero; var p = hv.play(); if (p) p.catch(rotula); };
    hv.addEventListener('playing', function () { esc.classList.add('sirve'); rotula(); });
    otra.addEventListener('click', function () { alto = !hv.paused; if (alto) { hv.pause(); rotula(); } else sirve(); });
    /* Fuera de pantalla se detiene; al volver sigue, salvo que la persona lo haya pausado. */
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { if (!hv.src) return; if (!en[0].isIntersecting) hv.pause(); else if (!alto) sirve(); }).observe(esc);
    if (quieto || ca.saveData || /2g/.test(ca.effectiveType || '')) { alto = true; rotula(); }
    else if (document.readyState === 'complete') setTimeout(sirve, 400);
    else addEventListener('load', function () { setTimeout(sirve, 400); });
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
