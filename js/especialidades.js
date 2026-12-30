/*
  Seis interacciones, una por especialidad. Todos los datos son sintéticos.
  Cada función recibe su contenedor .viz y funciona con mouse, toque y teclado.
*/
(function () {
  'use strict';

  var I = window.Iso, A = window.Auto;
  var fmt = new Intl.NumberFormat('es-SV', { maximumFractionDigits: 1 });

  function rango(id, etiqueta, valor) {
    return '<label class="sr" for="' + id + '">' + etiqueta + '</label>' +
      '<input type="range" id="' + id + '" min="0" max="100" value="' + valor + '" style="--v:' + valor + '%">';
  }
  function serie(semilla) {
    var s = semilla;
    return function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }

  var viz = {
    // Dispersión acostada sobre el piso. La ventana levanta sus puntos y recalcula la recta.
    analitica: function (caja) {
      var az = serie(97), pts = [], i, L = 520, H = 300, V = 150, LADO = 11;
      for (i = 0; i < 90; i++) {
        var x = az(), y = .5 + .42 * Math.sin(x * 4.4 - 1.2) + (az() - .5) * .3;
        pts.push([x * L, H - Math.max(.03, Math.min(.97, y)) * H]);
      }
      pts.sort(function (a, b) { return (a[1] - a[0]) - (b[1] - b[0]); });
      var formas = pts.map(function (q) { return I.cuadro(q[0], q[1], LADO, 3); }), guias = '';
      for (i = 0; i <= 4; i++) guias += I.linea([-14, i * H / 4], [L + 14, i * H / 4]);
      caja.innerHTML = '<svg class="iso" viewBox="' + I.marco([[0, 0], [L, 0, 30], [0, H], [L, H]], 22) + '" aria-hidden="true">' + guias +
        '<path class="ventana"/>' + formas.map(function (f) { return I.sombra(f, 5); }).join('') + formas.map(function () { return I.g('gris'); }).join('') +
        '<path class="recta"/></svg>' + rango('r-analitica', 'Mover la ventana de análisis', 30) + '<p class="mono" aria-live="polite"></p>';
      var cubos = caja.querySelectorAll('.prisma'), recta = caja.querySelector('.recta'), ven = caja.querySelector('.ventana'), p = caja.querySelector('p'), antes = [];
      return function (v) {
        var a = v / 100 * (L - V), dentro = function (q) { return q[0] >= a && q[0] <= a + V; }, d = pts.filter(dentro), n = d.length;
        var mx = 0, my = 0, sxy = 0, sxx = 0;
        d.forEach(function (q) { mx += q[0] / n; my += q[1] / n; });
        d.forEach(function (q) { sxy += (q[0] - mx) * (q[1] - my); sxx += Math.pow(q[0] - mx, 2); });
        var b = sxx ? sxy / sxx : 0;
        ven.setAttribute('d', I.piso([[a, -14], [a + V, -14], [a + V, H + 14], [a, H + 14]]));
        pts.forEach(function (q, k) {
          var si = dentro(q);
          if (antes[k] === si) return;
          antes[k] = si; I.color(cubos[k], si ? 'claro' : 'gris'); I.alzar(cubos[k], formas[k], si ? 15 : 7);
        });
        recta.setAttribute('d', I.une([I.P(a, my + b * (a - mx), 16), I.P(a + V, my + b * (a + V - mx), 16)]));
        p.innerHTML = '<b>' + n + '</b> puntos, tendencia ' + (b < -.12 ? 'al alza' : b > .12 ? 'a la baja' : 'estable');
      };
    },

    // Distribución por tramos con un límite: los tramos de la cola son la exposición.
    riesgo: function (caja) {
      var N = 16, PASO = 25, LADO = 21, ALTO = 190, dens = [], formas = [], i;
      for (i = 0; i < N; i++) { var x = (i + .5) / N; dens.push(Math.pow(x, 1.6) * Math.exp(-x * 6.2)); formas.push(I.cuadro(0, i * PASO, LADO, 5)); }
      var tot = dens.reduce(function (a, b) { return a + b; }), max = Math.max.apply(null, dens), fin = (N - .5) * PASO;
      caja.innerHTML = '<svg class="iso" viewBox="' + I.marco([[-50, -12], [50, -12], [0, 5 * PASO, ALTO], [-50, fin], [50, fin]], 8) + '" aria-hidden="true">' +
        I.linea([-26, -PASO], [-26, fin + 12]) + I.linea([26, -PASO], [26, fin + 12]) +
        formas.map(function (f) { return I.sombra(f, 9); }).join('') + formas.map(function () { return I.g('gris'); }).join('') + '<path class="limite"/></svg>' +
        rango('r-riesgo', 'Mover el límite de pérdida', 52) + '<p class="mono" aria-live="polite"></p>';
      var svg = caja.querySelector('svg'), barras = [].slice.call(caja.querySelectorAll('.prisma')), plano = caja.querySelector('.limite'), p = caja.querySelector('p');
      var ir = I.animador(dens.map(function () { return 2; }), function (h) { h.forEach(function (a, k) { I.alzar(barras[k], formas[k], a); }); });
      I.alVer(svg, function () { ir(dens.map(function (d) { return 2 + d / max * ALTO; })); });
      return function (v) {
        var k = Math.round(v / 100 * N), y = (v / 100 * N - .5) * PASO, cola = 0;
        barras.forEach(function (b, j) { I.color(b, j >= k ? 'lima' : 'gris'); if (j >= k) cola += dens[j]; });
        plano.setAttribute('d', I.une([I.P(-42, y), I.P(42, y), I.P(42, y, 120), I.P(-42, y, 120)]) + 'Z');
        svg.insertBefore(plano, barras[k] || null);
        p.innerHTML = '<b>' + fmt.format(cola / tot * 100) + ' %</b> de los casos supera el límite';
      };
    },

    // El mismo conjunto, reordenado según la dimensión elegida.
    bi: function (caja) {
      var dim = { Zona: [['Centro', 84], ['Occidente', 61], ['Oriente', 47], ['Norte', 28]], Canal: [['Agencia', 96], ['Digital', 72], ['Teléfono', 34], ['Aliados', 18]], Trimestre: [['T1', 41], ['T2', 53], ['T3', 58], ['T4', 68]] };
      var PASO = 76, LADO = 56, ESC = 1.9, formas = [0, 1, 2, 3].map(function (i) { return I.cuadro(0, i * PASO, LADO, 14); });
      caja.innerHTML = '<svg class="iso" viewBox="' + I.marco([[-150, 0], [30, 0, 176], [-150, 3 * PASO], [60, 3 * PASO]], 8) + '" aria-hidden="true">' +
        [-.5, .5, 1.5, 2.5, 3.5].map(function (k) { return I.linea([-150, k * PASO], [58, k * PASO]); }).join('') +
        formas.map(function (f) { return I.sombra(f, 20); }).join('') +
        formas.map(function (_, i) { return I.texto(-LADO / 2 - 26, i * PASO + 6, '', 'end', 'nombre'); }).join('') +
        formas.map(function () { return I.g('gris'); }).join('') + formas.map(function (_, i) { return '<text class="valor" text-anchor="middle" x="' + I.P(0, i * PASO)[0].toFixed(1) + '"></text>'; }).join('') + '</svg>' +
        '<div class="fichas" role="group" aria-label="Ver por">' + Object.keys(dim).map(function (k) { return '<button type="button">' + k + '</button>'; }).join('') + '</div><p class="sr" aria-live="polite"></p>';
      var svg = caja.querySelector('svg'), col = caja.querySelectorAll('.prisma'), nom = caja.querySelectorAll('.nombre'), val = caja.querySelectorAll('.valor'), bots = caja.querySelectorAll('button'), p = caja.querySelector('p');
      var visto = false, actual, ir = I.animador([0, 0, 0, 0], function (h) {
        h.forEach(function (v, i) {
          I.alzar(col[i], formas[i], v * ESC);
          val[i].textContent = Math.round(v); val[i].setAttribute('y', (I.P(0, i * PASO, v * ESC)[1] + 6).toFixed(1));
        });
      });
      function ver(k) {
        actual = dim[k].map(function (d) { return d[1]; });
        var max = Math.max.apply(null, actual);
        dim[k].forEach(function (d, i) { nom[i].textContent = d[0]; I.color(col[i], d[1] === max ? 'lima' : 'gris'); val[i].classList.toggle('oscuro', d[1] === max); });
        bots.forEach(function (b) { b.setAttribute('aria-pressed', b.textContent === k); });
        p.textContent = dim[k].map(function (d) { return d.join(' '); }).join(', ');
        if (visto) ir(actual);
      }
      bots.forEach(function (b) { b.addEventListener('click', function () { ver(b.textContent); }); });
      ver('Zona');
      I.alVer(svg, function () { visto = true; ir(actual); });
      A.pasos(caja, 3200, function () { var k = Object.keys(dim), n = [].findIndex.call(bots, function (b) { return b.getAttribute('aria-pressed') === 'true'; }); ver(k[(n + 1) % k.length]); });
    },

    // Flujo que se ejecuta paso a paso: cada estación se levanta al completarse.
    automatizacion: function (caja) {
      var pasos = ['Recibir', 'Validar', 'Calcular', 'Reportar', 'Archivar'], PASO = 124, R = 46, reloj;
      var formas = pasos.map(function (_, i) { return I.hexagono(i * PASO, 0, R); }).reverse();
      caja.innerHTML = '<svg class="iso" viewBox="' + I.marco([[-R, -R], [4 * PASO + R, -R, 24], [-20, 96], [4 * PASO + 100, 96]], 4) + '" aria-hidden="true">' +
        I.linea([-70, 0], [4 * PASO + 80, 0]) + I.linea([-50, 96], [4 * PASO + 100, 96]) + '<path class="avance"/>' + formas.map(function (f) { return I.sombra(f, 15); }).join('') +
        formas.map(function () { return I.g('gris'); }).join('') + pasos.map(function (s, i) { return I.texto(i * PASO - 34, 78, s); }).join('') + '</svg>' +
        '<ol class="sr">' + pasos.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>' +
        '<div class="fichas"><button type="button">Ejecutar proceso</button></div><p class="mono" aria-live="polite">En espera</p>';
      var hex = caja.querySelectorAll('.prisma'), av = caja.querySelector('.avance'), tx = caja.querySelectorAll('text'), b = caja.querySelector('button'), p = caja.querySelector('p');
      var ir = I.animador([14, 14, 14, 14, 14, 0], function (h) {
        formas.forEach(function (f, j) { I.alzar(hex[j], f, h[4 - j]); });
        av.setAttribute('d', I.une([I.P(0, 0), I.P(h[5] * PASO, 0)]));
      });
      function estado(n) {
        pasos.forEach(function (_, i) { I.color(hex[4 - i], i < n ? 'lima' : 'gris'); tx[i].classList.toggle('ok', i < n); });
        ir([0, 1, 2, 3, 4].map(function (i) { return i < n ? 30 : 14; }).concat(Math.max(0, n - 1)));
      }
      estado(0);
      function ejecutar() {
        clearInterval(reloj);
        var n = 0;
        estado(0); p.textContent = 'En curso';
        reloj = setInterval(function () {
          estado(++n);
          if (n === 5) { clearInterval(reloj); p.innerHTML = '<b>5 de 5</b> pasos completados, sin intervención'; }
        }, 480);
      }
      b.addEventListener('click', ejecutar);
      A.pasos(caja, 5400, ejecutar);
    },

    // Registros sucios que pasan a un solo formato.
    gestion: function (caja) {
      var sucio = [['3/1/26', 'ana  LOPEZ', '1,250.5'], ['2026-01-04', 'Luis Mejía', '$ 980'], ['04-ene-26', 'LUIS MEJIA', '980.00'], ['5.1.2026', 'marta ruiz ', '2310']];
      var limpio = [['2026-01-03', 'Ana López', '1,250.50'], ['2026-01-04', 'Luis Mejía', '980.00'], ['2026-01-04', 'Luis Mejía', '980.00'], ['2026-01-05', 'Marta Ruiz', '2,310.00']];
      caja.innerHTML = '<table class="tabla"><thead><tr><th>Fecha</th><th>Titular</th><th>Monto</th></tr></thead><tbody>' +
        sucio.map(function (f, i) { return '<tr' + (i === 2 ? ' class="dup"' : '') + '>' + f.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table><div class="fichas" style="margin-top:12px"><button type="button" aria-pressed="false">Normalizar</button></div><p class="mono" aria-live="polite">4 registros, 3 formatos de fecha distintos</p>';
      var tabla = caja.querySelector('table'), celdas = caja.querySelectorAll('td'), b = caja.querySelector('button'), p = caja.querySelector('p');
      p.textContent = '4 registros, cada fecha en un formato distinto';
      function alternar() {
        var on = b.getAttribute('aria-pressed') !== 'true', datos = on ? limpio : sucio;
        b.setAttribute('aria-pressed', on);
        tabla.classList.toggle('limpia', on);
        celdas.forEach(function (c, i) { c.textContent = datos[Math.floor(i / 3)][i % 3]; });
        p.innerHTML = on ? '<b>3 registros únicos</b>, 1 duplicado detectado' : '4 registros, cada fecha en un formato distinto';
      }
      b.addEventListener('click', alternar);
      A.pasos(caja, 3600, alternar);
    },

    // Relaciones entre palabras, como las que busca un modelo de lenguaje.
    ia: function (caja) {
      var pal = ['La', 'mora', 'subió', 'porque', 'creció', 'la', 'cartera', 'nueva'];
      var rel = { 1: [2, 6], 2: [1, 3], 3: [2, 4], 4: [3, 6], 6: [4, 7, 1], 7: [6], 0: [1], 5: [6] };
      caja.innerHTML = '<div class="frase"><svg aria-hidden="true"></svg><div role="group" aria-label="Elige una palabra para ver con cuáles se relaciona">' +
        pal.map(function (w) { return '<button type="button" aria-pressed="false">' + w + '</button>'; }).join('') + '</div></div><p class="mono" aria-live="polite"></p>';
      var marco = caja.querySelector('.frase'), svg = caja.querySelector('svg'), bots = caja.querySelectorAll('button'), p = caja.querySelector('p'), act = 1;
      function trazo(d) { return '<path d="' + d + '" fill="none" stroke="#B2D235" stroke-width="2"/>'; }
      function ver(k) {
        act = k;
        var m = marco.getBoundingClientRect();
        function pos(j) { var r = bots[j].getBoundingClientRect(); return [r.left - m.left + r.width / 2, r.top - m.top + 6, r.bottom - m.top - 6]; }
        svg.innerHTML = rel[k].map(function (j) {
          var a = pos(k), b = pos(j);
          // Palabras en líneas distintas: la unión va por el espacio entre ambas.
          if (Math.abs(a[1] - b[1]) > 10) {
            var s = a[1] < b[1] ? a : b, i = s === a ? b : a, y = (s[2] + i[1]) / 2;
            return trazo('M' + s[0] + ' ' + s[2] + 'C' + s[0] + ' ' + (y + 8) + ' ' + i[0] + ' ' + (y - 8) + ' ' + i[0] + ' ' + i[1]);
          }
          var alto = Math.min(a[1], b[1]) - 26 - Math.min(50, Math.abs(a[0] - b[0]) * .25);
          return trazo('M' + a[0] + ' ' + a[1] + 'C' + a[0] + ' ' + alto + ' ' + b[0] + ' ' + alto + ' ' + b[0] + ' ' + b[1]);
        }).join('');
        bots.forEach(function (b, j) { b.setAttribute('aria-pressed', j === k); b.classList.toggle('rel', rel[k].indexOf(j) > -1); });
        p.innerHTML = '<b>' + pal[k] + '</b> se conecta con ' + rel[k].map(function (j) { return pal[j]; }).join(', ');
      }
      bots.forEach(function (b, k) {
        b.addEventListener('click', function () { ver(k); });
        b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') ver(k); });
      });
      new ResizeObserver(function () { ver(act); }).observe(marco);
      A.pasos(caja, 2000, function () { ver((act + 1) % pal.length); });
    }
  };

  document.querySelectorAll('[data-esp]').forEach(function (art) {
    var pinta = viz[art.dataset.esp](art.querySelector('.viz')), r = art.querySelector('input');
    if (!pinta) return;
    function fija(v) { r.style.setProperty('--v', v + '%'); pinta(v); }
    r.addEventListener('input', function () { fija(+r.value); });
    fija(+r.value);
    A.vaiven(art.querySelector('.viz'), r, art.dataset.esp === 'riesgo' ? 12 : 0, art.dataset.esp === 'riesgo' ? 85 : 100, 13000, fija);
  });
})();
