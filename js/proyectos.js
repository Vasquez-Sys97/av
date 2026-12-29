/* Visuales interactivos de los proyectos. Todos los datos son sintéticos. */
(function () {
  'use strict';

  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var pct = new Intl.NumberFormat('es-SV', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  function camino(vals, max, w, h) {
    return vals.map(function (v, i) { return (i ? 'L' : 'M') + (i / 11 * w).toFixed(1) + ' ' + (h - v / max * h).toFixed(1); }).join('');
  }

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
  })();

  /* ----- Matriz de cosechas ----- */
  (function () {
    var c = document.getElementById('viz-cosechas');
    var factor = [.8, .9, .85, 1.05, 1.65, 1.3, .95, .8];
    var datos = factor.map(function (f, i) {
      return MESES.slice(0, 12 - i).map(function (_, m) { return f * 7.2 * (1 - Math.exp(-(m + .4) / 5.5)) + Math.sin(i * 3 + m * 1.7) * .12 + .12; });
    });
    var MAX = 11;
    c.innerHTML = '<div><div class="matriz" role="group" aria-label="Cosechas por mes de colocación">' +
      datos.map(function (fila, i) {
        var s = '<button type="button" aria-pressed="false">' + MESES[i] + '</button>';
        for (var m = 0; m < 12; m++) {
          s += m < fila.length ? '<span class="cel" data-i="' + i + '" data-m="' + m + '" style="--c:rgba(0,176,154,' + (.1 + fila[m] / MAX * .95).toFixed(2) + ')"></span>' : '<span></span>';
        }
        return s;
      }).join('') + '<span></span>' + MESES.map(function (_, m) { return '<span class="eje">' + (m + 1) + '</span>'; }).join('') +
      '</div><p class="mono" style="margin-top:6px">Meses desde la colocación</p></div>' +
      '<svg viewBox="0 0 600 130" aria-hidden="true">' + datos.map(function () { return '<path fill="none" stroke-linejoin="round"/>'; }).join('') + '<line x1="0" x2="600" stroke="#F5F5F5" stroke-dasharray="4 5"/></svg>' +
      '<div class="control"><label for="r-cos">Alerta desde <output for="r-cos"></output></label><input type="range" id="r-cos" min="10" max="100" value="65"></div>' +
      '<p class="mono" aria-live="polite"></p>';
    var cels = c.querySelectorAll('.cel'), bots = c.querySelectorAll('button'), rutas = c.querySelectorAll('path');
    var linea = c.querySelector('line'), r = c.querySelector('input'), out = c.querySelector('output'), p = c.querySelector('p[aria-live]'), sel = 4;
    datos.forEach(function (d, i) { rutas[i].setAttribute('d', camino(d, MAX, 600, 130)); });
    function pinta() {
      var corte = r.value / 10;
      out.textContent = pct.format(corte) + ' %';
      r.style.setProperty('--v', (r.value - 10) / .9 + '%');
      linea.setAttribute('y1', 130 - corte / MAX * 130); linea.setAttribute('y2', 130 - corte / MAX * 130);
      cels.forEach(function (x) {
        x.classList.toggle('alerta', datos[x.dataset.i][x.dataset.m] >= corte);
        x.style.opacity = +x.dataset.i === sel ? 1 : .6;
      });
      bots.forEach(function (b, i) { b.setAttribute('aria-pressed', i === sel); });
      rutas.forEach(function (q, i) { q.setAttribute('stroke', i === sel ? '#B2D235' : '#4a4a4a'); q.setAttribute('stroke-width', i === sel ? 4 : 1.5); });
      var mes = datos[sel].findIndex(function (v) { return v >= corte; });
      p.innerHTML = 'La cosecha de <b>' + MESES[sel] + '</b> ' + (mes < 0 ? 'no llega al nivel de alerta' : 'cruza la alerta en el mes <b>' + (mes + 1) + '</b>');
    }
    r.addEventListener('input', pinta);
    bots.forEach(function (b, i) { b.addEventListener('click', function () { sel = i; pinta(); }); });
    c.querySelector('.matriz').addEventListener('pointerover', function (e) {
      if (e.target.dataset.i && +e.target.dataset.i !== sel) { sel = +e.target.dataset.i; pinta(); }
    });
    pinta();
  })();

  /* ----- Tablero con filtro cruzado ----- */
  (function () {
    var c = document.getElementById('viz-tablero');
    var base = { Consumo: [420, 14, 4.8], Vivienda: [610, 6, 2.1], Empresa: [350, 19, 3.6], Agro: [140, 5, 5.9] };
    var nombres = Object.keys(base);
    var saldo = nombres.map(function (n, i) { return MESES.map(function (_, m) { return base[n][0] + base[n][1] * m + Math.sin(m * .9 + i * 2) * base[n][0] * .045; }); });
    c.innerHTML = '<div class="fichas" role="group" aria-label="Filtrar por producto">' + ['Todos'].concat(nombres).map(function (n) { return '<button type="button">' + n + '</button>'; }).join('') + '</div>' +
      '<div class="kpis" aria-live="polite"><div><strong></strong><span>Saldo de diciembre, en miles</span></div><div><strong></strong><span>Índice de mora</span></div></div>' +
      '<svg viewBox="0 0 600 192" role="img" aria-label="Tendencia mensual del saldo"><path class="area" fill="#B2D235" opacity=".1"/><path class="ln" fill="none" stroke="#B2D235" stroke-width="4" stroke-linejoin="round"/><circle r="7" fill="#F5F5F5" cx="600"/></svg><p class="mono ejes" aria-hidden="true"><span>ene</span><span>dic</span></p>' +
      '<div class="barras">' + nombres.map(function (n) { return '<div class="barra"><span>' + n + '</span><i></i><span></span></div>'; }).join('') + '</div>';
    var bots = c.querySelectorAll('button'), k = c.querySelectorAll('strong'), ln = c.querySelector('.ln'), area = c.querySelector('.area'), pto = c.querySelector('circle'), filas = c.querySelectorAll('.barra');
    var act = null, meta, cuadro, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var total = saldo.reduce(function (s, x) { return s + x[11]; }, 0);

    function dibuja(d) {
      var min = Math.min.apply(null, d.s), max = Math.max.apply(null, d.s), piso = min - (max - min) * .5;
      var l = camino(d.s.map(function (v) { return v - piso; }), (max - piso) * 1.05, 600, 190);
      ln.setAttribute('d', l); area.setAttribute('d', l + 'L600 190L0 190Z');
      pto.setAttribute('cy', 190 - (d.s[11] - piso) / ((max - piso) * 1.05) * 190);
      k[0].textContent = Math.round(d.s[11]).toLocaleString('es-SV');
      k[1].textContent = pct.format(d.mora) + ' %';
    }
    function elegir(i) {
      var idx = i ? [i - 1] : [0, 1, 2, 3], peso = 0;
      var s = MESES.map(function (_, m) { return idx.reduce(function (a, j) { return a + saldo[j][m]; }, 0); });
      idx.forEach(function (j) { peso += base[nombres[j]][2] * saldo[j][11]; });
      meta = { s: s, mora: peso / s[11] };
      bots.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); });
      filas.forEach(function (f, j) {
        var parte = saldo[j][11] / total;
        f.children[1].style.transform = 'scaleX(' + parte / .5 + ')';
        f.children[2].textContent = Math.round(parte * 100) + '%';
        f.classList.toggle('max', i === j + 1);
      });
      cancelAnimationFrame(cuadro);
      if (!act || quieto) { act = meta; dibuja(act); return; }
      var de = act, t0 = performance.now();
      (function paso(t) {
        var q = Math.max(0, Math.min(1, (t - t0) / 600)), e = 1 - Math.pow(1 - q, 4);
        act = { s: de.s.map(function (v, m) { return v + (meta.s[m] - v) * e; }), mora: de.mora + (meta.mora - de.mora) * e };
        dibuja(act);
        if (q < 1) cuadro = requestAnimationFrame(paso);
      })(t0);
    }
    bots.forEach(function (b, i) { b.addEventListener('click', function () { elegir(i); }); });
    elegir(0);
  })();
})();
