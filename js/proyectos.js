/* Visuales interactivos de los proyectos. Todos los datos son sintéticos. */
(function () {
  'use strict';

  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var pct = new Intl.NumberFormat('es-SV', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  var I = window.Iso, A = window.Auto;

  /* ----- PDF2MD: comparador entre la página y su Markdown ----- */
  (function () {
    var c = document.getElementById('viz-pdf');
    c.innerHTML = '<div class="hoja" style="--y:45%">' +
      '<div class="pdf"><strong>Informe de ejemplo</strong><p>Este documento es ficticio. Muestra cómo se ve una página antes de la conversión.</p><p>El texto seleccionable se extrae y se organiza por páginas, para poder buscarlo y reutilizarlo.</p><p>Si un archivo falla, el proceso informa el error y continúa con los demás.</p><small>Página 1</small></div>' +
      '<div class="md" aria-hidden="true"><b># informe_de_ejemplo</b>\n\n<b>## Página 1</b>\n\nInforme de ejemplo\n\nEste documento es ficticio. Muestra cómo se ve una página antes de la conversión.\n\nEl texto seleccionable se extrae y se organiza por páginas, para poder buscarlo y reutilizarlo.\n\nSi un archivo falla, el proceso informa el error y continúa con los demás.</div></div>' +
      '<div class="control"><label for="r-pdf">PDF a Markdown</label><input type="range" id="r-pdf" min="0" max="100" value="45" style="--v:45%"></div>' +
      '<p class="mono">Ilustración del resultado, con un documento ficticio</p>';
    var hoja = c.querySelector('.hoja'), r = c.querySelector('input');
    function poner(v) { r.value = v; r.style.setProperty('--v', v + '%'); hoja.style.setProperty('--y', v + '%'); }
    r.addEventListener('input', function () { poner(+r.value); });
    hoja.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse') {
        var b = hoja.getBoundingClientRect();
        poner(Math.round(Math.max(0, Math.min(1, (e.clientY - b.top) / b.height)) * 100));
      }
    });
    A.vaiven(c, r, 4, 96, 12000, poner);
  })();

  /* ----- Matriz de cosechas: la altura de cada pieza es la mora ----- */
  (function () {
    var c = document.getElementById('viz-cosechas');
    var factor = [.8, .9, .85, 1.05, 1.65, 1.3, .95, .8];
    var datos = factor.map(function (f, i) {
      return MESES.slice(0, 12 - i).map(function (_, m) { return f * 7.2 * (1 - Math.exp(-(m + .4) / 5.5)) + Math.sin(i * 3 + m * 1.7) * .12 + .12; });
    });
    var PASO = 34, LADO = 23, ESC = 6.4, celdas = [];
    datos.forEach(function (f, i) { f.forEach(function (v, m) { celdas.push({ i: i, m: m, v: v, f: I.cuadro(m * PASO, i * PASO, LADO, 6) }); }); });
    celdas.sort(function (a, b) { return (a.i - a.m) - (b.i - b.m); });
    c.innerHTML = '<svg class="iso" viewBox="' + I.marco([[-78, 0], [11.6 * PASO, -.5 * PASO, 64], [0, 8.7 * PASO], [12.3 * PASO, 1.2 * PASO]], 6) + '" aria-hidden="true">' +
      datos.map(function (_, i) { return I.linea([-62, (i + .5) * PASO], [(11.6 - i) * PASO, (i + .5) * PASO]) + I.texto(-26, i * PASO + 5, MESES[i], 'end', 'fila'); }).join('') +
      I.linea([-62, -.5 * PASO], [11.6 * PASO, -.5 * PASO]) + MESES.map(function (_, m) { return I.texto((m + .3) * PASO, (Math.min(7, 11 - m) + 1.3) * PASO, m + 1, 'middle'); }).join('') +
      celdas.map(function (x) { return I.sombra(x.f, 8); }).join('') + celdas.map(function (_, k) { return I.g('gris', ' data-k="' + k + '"'); }).join('') + '</svg>' +
      '<p class="mono">Altura: mora de la cosecha. Números: meses desde la colocación.</p>' +
      '<div class="fichas juntas" role="group" aria-label="Cosechas por mes de colocación">' + datos.map(function (_, i) { return '<button type="button">' + MESES[i] + '</button>'; }).join('') + '</div>' +
      '<div class="control"><label for="r-cos">Alerta desde <output for="r-cos"></output></label><input type="range" id="r-cos" min="10" max="100" value="65"></div>' +
      '<p class="mono" aria-live="polite"></p>';
    var svg = c.querySelector('svg'), piezas = c.querySelectorAll('.prisma'), filas = c.querySelectorAll('.fila'), bots = c.querySelectorAll('button');
    var r = c.querySelector('input'), out = c.querySelector('output'), p = c.querySelector('p[aria-live]'), sel = 4;
    function pinta(k) {
      var corte = r.value / 10, x = celdas[k];
      out.textContent = pct.format(corte) + ' %';
      r.style.setProperty('--v', (r.value - 10) / .9 + '%');
      celdas.forEach(function (d, j) { I.color(piezas[j], d.v >= corte ? (d.i === sel ? 'lima' : 'oliva') : (d.i === sel ? 'verde' : 'gris')); });
      bots.forEach(function (b, i) { b.setAttribute('aria-pressed', i === sel); filas[i].classList.toggle('ok', i === sel); });
      var mes = datos[sel].findIndex(function (v) { return v >= corte; });
      p.innerHTML = 'La cosecha de <b>' + MESES[sel] + '</b> ' + (mes < 0 ? 'no llega al nivel de alerta' : 'cruza la alerta en el mes <b>' + (mes + 1) + '</b>') + (x ? '. Mes ' + (x.m + 1) + ': ' + pct.format(x.v) + ' %' : '');
    }
    r.addEventListener('input', function () { pinta(); });
    bots.forEach(function (b, i) { b.addEventListener('click', function () { sel = i; pinta(); }); });
    svg.addEventListener('pointerover', function (e) {
      var q = e.target.closest('.prisma');
      if (q) { sel = celdas[q.dataset.k].i; pinta(q.dataset.k); }
    });
    var ir = I.animador([0], function (h) { celdas.forEach(function (d, j) { I.alzar(piezas[j], d.f, 1 + d.v * ESC * h[0]); }); });
    I.alVer(svg, function () { ir([1]); });
    pinta();

    // Automático: cada cosecha madura mes a mes, de 1 a 12, y luego sigue la próxima.
    var CRECE = 2200, PAUSA = 1500, reloj = CRECE, mesVisto = -1;
    function madura(meses) { celdas.forEach(function (d, j) { if (d.i === sel) I.alzar(piezas[j], d.f, 1 + d.v * ESC * Math.max(0, Math.min(1, meses - d.m))); }); }
    A.registrar(c, function (dt) {
      reloj += dt;
      if (reloj > CRECE + PAUSA) { madura(12); sel = (sel + 1) % datos.length; reloj = 0; mesVisto = -1; }
      var n = datos[sel].length, meses = Math.min(1, reloj / CRECE) * n, m = Math.min(n - 1, Math.floor(meses));
      if (mesVisto === n) return;
      madura(meses);
      if (m !== mesVisto) { mesVisto = m; pinta(celdas.findIndex(function (d) { return d.i === sel && d.m === m; })); }
      if (meses >= n) mesVisto = n;
    }, function () { if (reloj < CRECE) { madura(12); reloj = CRECE; } });
  })();

  /* ----- Tablero con filtro cruzado: anillo por producto y saldo por mes ----- */
  (function () {
    var c = document.getElementById('viz-tablero');
    var base = { Consumo: [420, 14, 4.8], Vivienda: [610, 6, 2.1], Empresa: [350, 19, 3.6], Agro: [140, 5, 5.9] };
    var nombres = Object.keys(base), tonos = ['lima', 'verde', 'claro', 'medio'];
    var saldo = nombres.map(function (n, i) { return MESES.map(function (_, m) { return base[n][0] + base[n][1] * m + Math.sin(m * .9 + i * 2) * base[n][0] * .045; }); });
    var total = saldo.reduce(function (s, x) { return s + x[11]; }, 0);

    /* Anillo: elipse isométrica (relación 1 a raíz de 3), con las paredes que ve el observador. */
    var RE = 146, RI = 80, K = 1 / Math.sqrt(3), GROSOR = 34, ang = -1.9;
    var arcos = saldo.map(function (s) { var a = ang; ang += s[11] / total * Math.PI * 2; return [a, ang]; });
    function pto(a, r, z) { return [r * Math.cos(a), r * Math.sin(a) * K - z]; }
    function curva(a, b, r, z) { var n = Math.max(2, Math.ceil(Math.abs(b - a) / .06)), s = []; for (var i = 0; i <= n; i++) s.push(pto(a + (b - a) * i / n, r, z)); return s; }
    // Tramos del arco que quedan al frente (signo 1) o al fondo (signo -1).
    function tramos(a, b, signo) {
      var s = [];
      for (var k = -2; k < 4; k++) { var de = Math.max(a, k * Math.PI), hasta = Math.min(b, (k + 1) * Math.PI); if (hasta > de && (k % 2 ? -1 : 1) === signo) s.push([de, hasta]); }
      return s;
    }
    function pared(a, b, r, z, signo) { return tramos(a, b, signo).map(function (t) { return I.une(curva(t[0], t[1], r, z).concat(curva(t[1], t[0], r, z + GROSOR))) + 'Z'; }).join(''); }
    function corte(a, z) { return I.une([pto(a, RI, z), pto(a, RE, z), pto(a, RE, z + GROSOR), pto(a, RI, z + GROSOR)]) + 'Z'; }
    var orden = [0, 1, 2, 3].sort(function (a, b) { return Math.sin((arcos[a][0] + arcos[a][1]) / 2) - Math.sin((arcos[b][0] + arcos[b][1]) / 2); });

    var PASO = 25, LADO = 19, ALTO = 128, formas = MESES.map(function (_, m) { return I.cuadro(m * PASO, 0, LADO, 5); });
    c.innerHTML = '<div class="fichas" role="group" aria-label="Filtrar por producto">' + ['Todos'].concat(nombres).map(function (n, i) { return '<button type="button">' + (i ? '<i class="' + tonos[i - 1] + '" aria-hidden="true"></i>' : '') + n + '</button>'; }).join('') + '</div>' +
      '<div class="kpis" aria-live="polite"><div><strong></strong><span>Saldo de diciembre, en miles</span></div><div><strong></strong><span>Índice de mora</span></div></div>' +
      '<div class="dos"><svg class="iso anillo" viewBox="-172 -152 330 256" role="img" aria-label="Participación en el saldo de diciembre: ' + nombres.map(function (n, i) { return n + ' ' + Math.round(saldo[i][11] / total * 100) + ' %'; }).join(', ') + '">' +
      '<ellipse class="sombra" cx="-20" cy="2" rx="' + RE + '" ry="' + RE * K + '"/><ellipse class="hueco" rx="' + RI + '" ry="' + RI * K + '"/>' +
      orden.map(function (j) { return '<path class="dentro ' + tonos[j] + '"/>'; }).join('') +
      '<g class="gris prisma"><path class="cc" d="M-34 0V-24H34V0A34 ' + 34 * K + ' 0 0 1 -34 0Z"/><ellipse class="ct" cy="-24" rx="34" ry="' + 34 * K + '"/></g>' +
      orden.map(function (j) { return '<g class="prisma gajo" data-j="' + j + '"><path class="ci"/><path class="cd"/><path class="ct"/><text class="valor" text-anchor="middle">' + Math.round(saldo[j][11] / total * 100) + '%</text></g>'; }).join('') + '</svg>' +
      '<svg class="iso" viewBox="' + I.marco([[-34, 0], [11 * PASO, -20, ALTO], [-20, 40], [11 * PASO + 30, 50]], 6) + '" role="img" aria-label="Saldo mensual, de enero a diciembre">' +
      I.linea([-34, 16], [11 * PASO + 34, 16]) + I.linea([-34, -18], [11 * PASO + 34, -18]) + formas.map(function (f) { return I.sombra(f, 7); }).join('') +
      MESES.map(function (_, m) { return I.g('claro', ' data-m="' + (11 - m) + '"'); }).join('') + I.texto(-10, 36, 'ene') + I.texto(11 * PASO - 10, 36, 'dic') + '</svg></div><p class="mono lectura"></p>';
    var bots = c.querySelectorAll('button'), k = c.querySelectorAll('strong'), gajos = c.querySelectorAll('.gajo'), dentro = c.querySelectorAll('.dentro'), cols = c.querySelectorAll('[data-m]'), lee = c.querySelector('.lectura');
    var sel = 0, serie, visto = false, meta;

    // Estado animado: 12 saldos, mora, altura de los 4 gajos y tope de la escala.
    var ir = I.animador([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, total], function (e) {
      cols.forEach(function (q) { I.alzar(q, formas[q.dataset.m], e[q.dataset.m] / e[17] * ALTO); });
      k[0].textContent = Math.round(e[11]).toLocaleString('es-SV');
      k[1].textContent = pct.format(e[12]) + ' %';
      orden.forEach(function (j, n) {
        var a = arcos[j][0] + .012, b = arcos[j][1] - .012, z = e[13 + j], q = gajos[n].children, t = pto((a + b) / 2, (RE + RI) / 2, z + GROSOR);
        dentro[n].setAttribute('d', pared(a, b, RI, z, -1));
        q[0].setAttribute('d', (Math.cos(a) > 0 ? '' : corte(a, z)) + (Math.cos(b) > 0 ? corte(b, z) : ''));
        q[1].setAttribute('d', pared(a, b, RE, z, 1));
        q[2].setAttribute('d', I.une(curva(a, b, RE, z + GROSOR).concat(curva(b, a, RI, z + GROSOR))) + 'Z');
        q[3].setAttribute('x', t[0].toFixed(1)); q[3].setAttribute('y', (t[1] + 6).toFixed(1));
      });
    });
    function leer(m) { lee.textContent = (sel ? nombres[sel - 1] : 'Todos') + ', ' + MESES[m] + ': ' + Math.round(serie[m]).toLocaleString('es-SV') + ' miles'; }
    function elegir(i) {
      var idx = i ? [i - 1] : [0, 1, 2, 3], peso = 0;
      sel = i;
      serie = MESES.map(function (_, m) { return idx.reduce(function (a, j) { return a + saldo[j][m]; }, 0); });
      idx.forEach(function (j) { peso += base[nombres[j]][2] * saldo[j][11]; });
      meta = serie.concat(peso / serie[11], nombres.map(function (_, j) { return i === j + 1 ? 24 : 0; }), Math.max.apply(null, serie));
      bots.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); });
      orden.forEach(function (j, n) {
        gajos[n].setAttribute('class', 'prisma gajo ' + tonos[j] + (i && i !== j + 1 ? ' tenue' : ''));
        dentro[n].classList.toggle('tenue', !!i && i !== j + 1);
      });
      cols.forEach(function (q) { I.color(q, i ? tonos[i - 1] : 'claro'); });
      leer(11);
      if (visto) ir(meta);
    }
    bots.forEach(function (b, i) { b.addEventListener('click', function () { elegir(i); }); });
    gajos.forEach(function (q) { q.addEventListener('click', function () { var j = +q.dataset.j + 1; elegir(sel === j ? 0 : j); }); });
    cols.forEach(function (q) { q.addEventListener('pointerover', function () { leer(+q.dataset.m); }); });
    elegir(0);
    I.alVer(c.querySelector('.dos'), function () { visto = true; ir(meta); });
    A.pasos(c, 3200, function () { elegir((sel + 1) % 5); });
  })();
})();
