/*
  Piezas isométricas en SVG para los gráficos.
  Piso: el eje x sube hacia la derecha, el eje y baja hacia la derecha, z es la altura.
*/
window.Iso = (function () {
  'use strict';

  var C = Math.cos(Math.PI / 6), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function P(x, y, z) { return [(x + y) * C, (y - x) / 2 - (z || 0)]; }
  function une(pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(''); }
  function piso(pts, z) { return une(pts.map(function (p) { return P(p[0], p[1], z); })) + 'Z'; }

  // Contornos sobre el piso, centrados en (x, y).
  function cuadro(x, y, lado, radio) {
    var m = lado / 2 - radio, pts = [];
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(function (s, q) {
      for (var i = 0; i <= 4; i++) {
        var a = (q + i / 4) * Math.PI / 2;
        pts.push([x + s[0] * m + Math.cos(a) * radio, y + s[1] * m + Math.sin(a) * radio]);
      }
    });
    return pts;
  }
  function hexagono(x, y, r) {
    var pts = [];
    for (var i = 0; i < 6; i++) { var a = Math.PI * (3 / 4 + 1 / 6 + i / 3); pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); }
    return pts;
  }

  // Caras visibles de un prisma: izquierda, centro, derecha y tapa.
  function caras(pts, alto) {
    var d = ['', '', ''];
    pts.forEach(function (a, i) {
      var b = pts[(i + 1) % pts.length], nx = b[1] - a[1], ny = a[0] - b[0], n = Math.hypot(nx, ny);
      if (!n || ny - nx < n * .01) return;
      var lado = (nx + ny) / n * Math.SQRT1_2;
      d[lado < -.5 ? 0 : lado > .5 ? 2 : 1] += une([P(a[0], a[1]), P(b[0], b[1]), P(b[0], b[1], alto), P(a[0], a[1], alto)]) + 'Z';
    });
    return d.concat(piso(pts, alto));
  }
  function g(clase, extra) { return '<g class="prisma ' + clase + '"' + (extra || '') + '><path class="ci"/><path class="cc"/><path class="cd"/><path class="ct"/></g>'; }
  function alzar(el, pts, alto) { caras(pts, Math.max(0, alto)).forEach(function (d, i) { el.children[i].setAttribute('d', d); }); }
  function color(el, c) { if (el.dataset.c !== c) { el.dataset.c = c; el.setAttribute('class', 'prisma ' + c); } }
  function sombra(pts, k) { return '<path class="sombra" d="' + piso(pts.map(function (p) { return [p[0] - k, p[1] - k]; })) + '"/>'; }
  function linea(a, b, clase) { return '<path class="' + (clase || 'guia') + '" d="' + une([P(a[0], a[1], a[2]), P(b[0], b[1], b[2])]) + '"/>'; }

  // Texto acostado sobre el piso, en la dirección del eje x.
  function texto(x, y, t, ancla, clase) {
    var p = P(x, y);
    return '<text class="acostado ' + (clase || '') + '" text-anchor="' + (ancla || 'start') + '" transform="matrix(' + C.toFixed(3) + ' -.5 ' + C.toFixed(3) + ' .5 ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')">' + t + '</text>';
  }

  // viewBox que contiene los puntos dados, con margen.
  function marco(pts, m) {
    var q = pts.map(function (p) { return P(p[0], p[1], p[2]); }), xs = q.map(function (p) { return p[0]; }), ys = q.map(function (p) { return p[1]; });
    var x = Math.min.apply(null, xs) - m, y = Math.min.apply(null, ys) - m;
    return [x, y, Math.max.apply(null, xs) + m - x, Math.max.apply(null, ys) + m - y].map(Math.round).join(' ');
  }

  // Lleva un arreglo de valores de su estado actual a otro; una llamada nueva reemplaza a la anterior.
  function animador(inicial, pinta) {
    var act = inicial.slice(), cuadroId;
    pinta(act);
    return function (meta) {
      cancelAnimationFrame(cuadroId);
      if (quieto) { act = meta.slice(); pinta(act); return; }
      var de = act.slice(), t0 = performance.now();
      (function paso(t) {
        var q = Math.max(0, Math.min(1, (t - t0) / 750)), e = 1 - Math.pow(1 - q, 4);
        act = de.map(function (v, i) { return v + (meta[i] - v) * e; });
        pinta(act);
        if (q < 1) cuadroId = requestAnimationFrame(paso);
      })(t0);
    };
  }

  function alVer(el, fn) {
    if (quieto || !window.IntersectionObserver) { fn(); return; }
    var o = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { o.disconnect(); fn(); } }, { threshold: .25 });
    o.observe(el);
  }

  return { P: P, C: C, une: une, piso: piso, cuadro: cuadro, hexagono: hexagono, g: g, alzar: alzar, color: color, sombra: sombra, linea: linea, texto: texto, marco: marco, animador: animador, alVer: alVer };
})();
