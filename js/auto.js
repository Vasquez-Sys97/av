/*
  Movimiento automático de los gráficos.
  Solo avanza con el gráfico en pantalla. Si el visitante lo toca, cede el control y retoma después.
  Con movimiento reducido no se activa nada.
*/
window.Auto = (function () {
  'use strict';

  var activo = !matchMedia('(prefers-reduced-motion: reduce)').matches && !!window.IntersectionObserver;
  var lista = [], pausado = false, cuadro = 0, antes = 0;
  var ESPERA = 4000;

  function libre(x, t) { return x.visible && !x.encima && t > x.hasta && !x.caja.querySelector(':focus-visible'); }
  function ciclo(t) {
    var dt = Math.min(50, t - antes);
    antes = t; cuadro = 0;
    lista.forEach(function (x) { if (libre(x, t)) x.tick(dt); });
    arranca();
  }
  function arranca() {
    if (!cuadro && !pausado && lista.some(function (x) { return x.visible; })) cuadro = requestAnimationFrame(ciclo);
  }
  var ojo = activo && new IntersectionObserver(function (es) {
    es.forEach(function (e) { lista.forEach(function (x) { if (x.caja === e.target) x.visible = e.isIntersecting; }); });
    arranca();
  }, { threshold: .3 });

  // tick(ms) avanza el gráfico; alTomar() se llama cuando el visitante toma el control.
  function registrar(caja, tick, alTomar) {
    if (!activo) return;
    var x = { caja: caja, tick: tick, visible: false, encima: false, hasta: 0 }, voces = caja.querySelectorAll('[aria-live]');
    // Los cambios automáticos no se anuncian a lectores de pantalla; los del visitante sí.
    function voz(v) { voces.forEach(function (p) { p.setAttribute('aria-live', v); }); }
    function tomar(e) {
      if (!e.isTrusted) return;
      x.hasta = performance.now() + ESPERA;
      voz('polite');
      if (alTomar) alTomar();
    }
    voz('off');
    ['input', 'click', 'keydown'].forEach(function (n) { caja.addEventListener(n, tomar, true); });
    caja.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { x.encima = true; tomar(e); } });
    caja.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { x.encima = false; x.hasta = performance.now() + 1200; voz('off'); } });
    lista.push(x); ojo.observe(caja);
  }

  // Ejecuta fn cada cierto tiempo.
  function pasos(caja, cada, fn) {
    var acum = cada * .6;
    registrar(caja, function (dt) { acum += dt; if (acum >= cada) { acum = 0; fn(); } }, function () { acum = 0; });
  }

  // Mueve un control deslizante de ida y vuelta, siempre desde donde lo dejó el visitante.
  function vaiven(caja, control, min, max, periodo, fija) {
    var medio = (min + max) / 2, amp = (max - min) / 2, u = null, puesto;
    registrar(caja, function (dt) {
      if (u === null || Math.abs(control.value - puesto) > 1) u = Math.acos(Math.max(-1, Math.min(1, (medio - control.value) / amp)));
      u += dt / periodo * Math.PI * 2;
      puesto = medio - amp * Math.cos(u);
      control.value = puesto;
      fija(puesto);
    });
  }

  // Botón para detener todo el movimiento de los gráficos.
  var botones = document.querySelectorAll('.pausa');
  botones.forEach(function (b) {
    b.hidden = !activo;
    b.addEventListener('click', function () {
      pausado = !pausado;
      botones.forEach(function (o) { o.textContent = pausado ? 'Reanudar movimiento' : 'Pausar movimiento'; });
      cancelAnimationFrame(cuadro); cuadro = 0; antes = performance.now();
      arranca();
    });
  });

  return { registrar: registrar, pasos: pasos, vaiven: vaiven };
})();
