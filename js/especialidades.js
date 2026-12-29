/*
  Seis interacciones, una por especialidad. Todos los datos son sintéticos.
  Cada función recibe su contenedor .viz y funciona con mouse, toque y teclado.
*/
(function () {
  'use strict';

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
    // Ventana móvil sobre una dispersión: recalcula la recta con los puntos incluidos.
    analitica: function (caja) {
      var az = serie(97), pts = [], i;
      for (i = 0; i < 90; i++) {
        var x = az(), y = .5 + .42 * Math.sin(x * 4.4 - 1.2) + (az() - .5) * .3;
        pts.push([x * 600, 230 - Math.max(.03, Math.min(.97, y)) * 220]);
      }
      caja.innerHTML = '<svg viewBox="0 0 600 236" aria-hidden="true"><rect y="0" width="170" height="236" fill="#B2D235" opacity=".09"/>' +
        pts.map(function (p) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4"/>'; }).join('') +
        '<line stroke="#B2D235" stroke-width="3"/></svg>' + rango('r-analitica', 'Mover la ventana de análisis', 30) + '<p class="mono" aria-live="polite"></p>';
      var circ = caja.querySelectorAll('circle'), linea = caja.querySelector('line'), rect = caja.querySelector('rect'), p = caja.querySelector('p');
      function pinta(v) {
        var a = v / 100 * 430, d = pts.filter(function (q) { return q[0] >= a && q[0] <= a + 170; }), n = d.length;
        var mx = 0, my = 0, sxy = 0, sxx = 0;
        d.forEach(function (q) { mx += q[0] / n; my += q[1] / n; });
        d.forEach(function (q) { sxy += (q[0] - mx) * (q[1] - my); sxx += Math.pow(q[0] - mx, 2); });
        var b = sxx ? sxy / sxx : 0;
        rect.setAttribute('x', a);
        pts.forEach(function (q, k) { circ[k].setAttribute('fill', q[0] >= a && q[0] <= a + 170 ? '#F5F5F5' : '#4a4a4a'); });
        linea.setAttribute('x1', a); linea.setAttribute('x2', a + 170);
        linea.setAttribute('y1', my + b * (a - mx)); linea.setAttribute('y2', my + b * (a + 170 - mx));
        p.innerHTML = '<b>' + n + '</b> puntos, tendencia ' + (b < -.12 ? 'al alza' : b > .12 ? 'a la baja' : 'estable');
      }
      return pinta;
    },

    // Distribución con un límite: el área de la cola es la exposición.
    riesgo: function (caja) {
      function f(x) { return Math.pow(x, 1.6) * Math.exp(-x * 6.2) * 9.4; }
      var M = 200, tot = 0, acum = [0], i;
      for (i = 1; i <= M; i++) { tot += f((i - .5) / M); acum.push(tot); }
      function area(a, b) {
        var s = 'M' + a * 400 + ' 200';
        for (var k = 0; k <= 60; k++) { var x = a + (b - a) * k / 60; s += 'L' + (x * 400).toFixed(1) + ' ' + (200 - f(x) * 300).toFixed(1); }
        return s + 'L' + b * 400 + ' 200Z';
      }
      caja.innerHTML = '<svg viewBox="0 0 400 204" aria-hidden="true"><path fill="#2b2b2b" d="' + area(0, 1) + '"/><path class="cola" fill="#B2D235"/>' +
        '<line y1="0" y2="200" stroke="#F5F5F5" stroke-width="2"/></svg>' + rango('r-riesgo', 'Mover el límite de pérdida', 52) + '<p class="mono" aria-live="polite"></p>';
      var cola = caja.querySelector('.cola'), linea = caja.querySelector('line'), p = caja.querySelector('p');
      return function (v) {
        var x = v / 100;
        cola.setAttribute('d', area(x, 1));
        linea.setAttribute('x1', x * 400); linea.setAttribute('x2', x * 400);
        p.innerHTML = '<b>' + fmt.format((1 - acum[Math.round(x * M)] / tot) * 100) + ' %</b> de los casos supera el límite';
      };
    },

    // El mismo conjunto, reordenado según la dimensión elegida.
    bi: function (caja) {
      var dim = { Zona: [['Centro', 84], ['Occidente', 61], ['Oriente', 47], ['Norte', 28]], Canal: [['Agencia', 96], ['Digital', 72], ['Teléfono', 34], ['Aliados', 18]], Trimestre: [['T1', 41], ['T2', 53], ['T3', 58], ['T4', 68]] };
      caja.innerHTML = '<div class="barras">' + [0, 1, 2, 3].map(function () { return '<div class="barra"><span></span><i></i><span></span></div>'; }).join('') + '</div>' +
        '<div class="fichas" role="group" aria-label="Ver por" style="margin-top:20px">' + Object.keys(dim).map(function (k) { return '<button type="button">' + k + '</button>'; }).join('') + '</div>';
      var filas = caja.querySelectorAll('.barra'), bots = caja.querySelectorAll('button');
      function ver(k) {
        var max = Math.max.apply(null, dim[k].map(function (d) { return d[1]; }));
        dim[k].forEach(function (d, j) {
          filas[j].children[0].textContent = d[0]; filas[j].children[2].textContent = d[1];
          filas[j].children[1].style.transform = 'scaleX(' + d[1] / 100 + ')';
          filas[j].classList.toggle('max', d[1] === max);
        });
        bots.forEach(function (b) { b.setAttribute('aria-pressed', b.textContent === k); });
      }
      bots.forEach(function (b) { b.addEventListener('click', function () { ver(b.textContent); }); });
      ver('Zona');
    },

    // Flujo que se ejecuta paso a paso.
    automatizacion: function (caja) {
      var pasos = ['Recibir', 'Validar', 'Calcular', 'Reportar', 'Archivar'], reloj;
      caja.innerHTML = '<ol class="tuberia">' + pasos.map(function (s) { return '<li><b></b>' + s + '</li>'; }).join('') + '</ol>' +
        '<div class="fichas"><button type="button">Ejecutar proceso</button></div><p class="mono" aria-live="polite">En espera</p>';
      var li = caja.querySelectorAll('li'), b = caja.querySelector('button'), p = caja.querySelector('p');
      b.addEventListener('click', function () {
        clearInterval(reloj);
        var n = 0;
        li.forEach(function (x) { x.classList.remove('ok'); });
        p.textContent = 'En curso';
        reloj = setInterval(function () {
          li[n++].classList.add('ok');
          if (n === li.length) { clearInterval(reloj); p.innerHTML = '<b>5 de 5</b> pasos completados, sin intervención'; }
        }, 480);
      });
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
      b.addEventListener('click', function () {
        var on = b.getAttribute('aria-pressed') !== 'true', datos = on ? limpio : sucio;
        b.setAttribute('aria-pressed', on);
        tabla.classList.toggle('limpia', on);
        celdas.forEach(function (c, i) { c.textContent = datos[Math.floor(i / 3)][i % 3]; });
        p.innerHTML = on ? '<b>3 registros únicos</b>, 1 duplicado detectado' : '4 registros, cada fecha en un formato distinto';
      });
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
    }
  };

  document.querySelectorAll('[data-esp]').forEach(function (art) {
    var pinta = viz[art.dataset.esp](art.querySelector('.viz')), r = art.querySelector('input');
    if (!pinta) return;
    r.addEventListener('input', function () { r.style.setProperty('--v', r.value + '%'); pinta(+r.value); });
    pinta(+r.value);
  });
})();
