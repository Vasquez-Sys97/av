/*
  Navegación, criterio del hero y coreografía de scroll (GSAP + ScrollTrigger).
  El HTML es visible por defecto: si GSAP no carga o hay movimiento reducido, no se oculta nada.
*/
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var campo = window.Campo;

  $('#anio').textContent = new Date().getFullYear();

  /* ----- Proyectos por completar: visibles solo en local o con ?borradores ----- */
  if (/^(localhost|127\.0\.0\.1|)$/.test(location.hostname) || /[?&]borradores/.test(location.search)) {
    $$('[data-borrador]').forEach(function (a) { a.hidden = false; });
  }

  /* ----- Menú móvil ----- */
  var nav = $('#nav'), menuBtn = $('#menu-btn');
  function menu(abrir) {
    nav.classList.toggle('abierto', abrir);
    menuBtn.setAttribute('aria-expanded', abrir);
    menuBtn.textContent = abrir ? 'Cerrar' : 'Menú';
    document.body.style.overflow = abrir ? 'hidden' : '';
    $('main').inert = abrir;
  }
  menuBtn.addEventListener('click', function () { menu(!nav.classList.contains('abierto')); });
  $('#menu').addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('abierto')) { menu(false); menuBtn.focus(); } });
  matchMedia('(min-width: 900px)').addEventListener('change', function () { menu(false); });

  /* ----- Progreso y sección activa ----- */
  var progreso = $('#progreso'), enCola = false;
  function alDesplazar() {
    enCola = false;
    var max = document.documentElement.scrollHeight - innerHeight;
    progreso.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
    nav.classList.toggle('fija', scrollY > innerHeight * .6);
  }
  addEventListener('scroll', function () { if (!enCola) { enCola = true; requestAnimationFrame(alDesplazar); } }, { passive: true });
  alDesplazar();

  var enlaces = $$('#menu a');
  var vigia = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var a = enlaces.filter(function (x) { return x.hash === '#' + e.target.id; })[0];
      if (a) { if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    });
  }, { rootMargin: '-50% 0px -50% 0px' });
  $$('main > section').forEach(function (s) { vigia.observe(s); });

  /* ----- Criterio del hero ----- */
  var rango = $('#criterio-rango');
  function mostrarCriterio() {
    var c = campo.estado.criterio;
    rango.style.setProperty('--v', c * 100 + '%');
    $('#criterio-n').textContent = campo.contar(c).toLocaleString('es-SV');
    campo.pedir();
  }
  if (campo) {
    $('#criterio').hidden = false;
    $('#criterio-total').textContent = 'de ' + campo.total.toLocaleString('es-SV') + ' puntos sintéticos en orden';
    campo.estado.criterio = rango.value / 100;
    mostrarCriterio();
    rango.addEventListener('input', function () {
      if (window.gsap) gsap.killTweensOf(campo.estado, 'criterio');
      campo.estado.criterio = rango.value / 100;
      mostrarCriterio();
    });
  }

  /* ----- Sin animación: estado final legible ----- */
  if (quieto || !window.gsap || !window.ScrollTrigger) {
    $('#retrato').style.setProperty('--p', '100%');
    if (campo) {
      var fin = $('#contacto');
      new IntersectionObserver(function (es) {
        campo.estado.anillo = es[0].isIntersecting ? 1 : 0; campo.pedir();
      }).observe(fin);
      // Detrás del perfil el campo estorbaría la lectura.
      new IntersectionObserver(function (es) {
        campo.estado.alfa = es[0].isIntersecting ? 0 : 1; campo.pedir();
      }, { rootMargin: '-30% 0px -30% 0px' }).observe($('#perfil'));
    }
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'expo.out', duration: 1.2 });

  /* Entrada: el titular sube tras su máscara mientras el ruido se ordena. */
  gsap.from('h1 .linea > span', { yPercent: 115, duration: 1.4, stagger: .11, delay: .1 });
  gsap.from('[data-hero]', { autoAlpha: 0, y: 24, stagger: .08, delay: .55, clearProps: 'all' });
  if (campo) {
    gsap.from(campo.estado, { criterio: 0, duration: 2.6, ease: 'power3.inOut', onUpdate: mostrarCriterio });

    /* Al salir del hero el criterio termina de ordenar los datos y el campo se apaga. */
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .6 }, onUpdate: campo.pedir })
      .fromTo(campo.estado, { avance: 0 }, { avance: 1, ease: 'none', duration: .6 }, 0)
      .fromTo(campo.estado, { alfa: 1 }, { alfa: 0, ease: 'none', duration: .45, immediateRender: false }, .45);

    /* En el cierre, los mismos puntos se reúnen alrededor de la idea final. */
    gsap.timeline({ scrollTrigger: { trigger: '.contacto', start: 'top 85%', end: 'top 5%', scrub: .6 }, onUpdate: campo.pedir })
      .fromTo(campo.estado, { alfa: 0 }, { alfa: 1, ease: 'none', duration: .5, immediateRender: false }, 0)
      .fromTo(campo.estado, { anillo: 0 }, { anillo: 1, ease: 'power2.inOut', duration: 1, immediateRender: false }, 0);
  }

  /* El titular se separa por líneas al salir. */
  gsap.utils.toArray('h1 .linea').forEach(function (l, i) {
    gsap.to(l, { xPercent: [-6, 9, -3][i], ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  });

  /* Retrato: de puntos a fotografía. */
  gsap.fromTo('#retrato', { '--p': '0%' }, { '--p': '100%', ease: 'none', scrollTrigger: { trigger: '#retrato', start: 'top 55%', end: '+=70%', scrub: .4 } });

  /* Títulos y manifiesto se dividen en palabras; el texto completo queda para lectores de pantalla. */
  function palabras(el) {
    var txt = el.textContent, voz = document.createElement('span'), vista = document.createElement('span');
    voz.className = 'sr'; voz.textContent = txt;
    vista.setAttribute('aria-hidden', 'true');
    txt.split(' ').forEach(function (w, i) {
      if (i) vista.append(' ');
      var s = document.createElement('span');
      s.style.display = 'inline-block'; s.textContent = w; vista.append(s);
    });
    el.replaceChildren(voz, vista);
    return vista.children;
  }
  gsap.fromTo(palabras($('#manifiesto')), { opacity: .22 }, { opacity: 1, stagger: .1, ease: 'none', duration: .3, scrollTrigger: { trigger: '#manifiesto', start: 'top 78%', end: 'bottom 50%', scrub: .3 } });
  $$('[data-titulo]').forEach(function (h) {
    gsap.from(palabras(h), { yPercent: 60, rotation: 4, opacity: 0, transformOrigin: '0 100%', stagger: .06, scrollTrigger: { trigger: h, start: 'top 84%' } });
  });

  /* Entradas escalonadas. */
  $$('.mezcla > div').forEach(function (d) { gsap.from(d, { opacity: 0, y: 32, clearProps: 'all', scrollTrigger: { trigger: d, start: 'top 90%' } }); });
  $$('.esp').forEach(function (e) { gsap.from(e.children, { opacity: 0, y: 44, stagger: .12, clearProps: 'all', scrollTrigger: { trigger: e, start: 'top 80%' } }); });
  $$('.flujo > div').forEach(function (d) {
    gsap.from(d.querySelectorAll('span'), { opacity: 0, yPercent: 70, stagger: .07, clearProps: 'all', scrollTrigger: { trigger: d, start: 'top 90%' } });
  });

  /* Pila de proyectos: el panel anterior retrocede cuando llega el siguiente. */
  gsap.matchMedia().add('(min-width: 1000px) and (min-height: 700px)', function () {
    var p = $$('.proy').filter(function (x) { return !x.hidden; });
    p.forEach(function (panel, i) {
      gsap.from(panel.querySelector('.proy-viz'), { y: 90, ease: 'none', scrollTrigger: { trigger: panel, start: 'top bottom', end: 'top top', scrub: true } });
      if (p[i + 1]) gsap.to(panel.firstElementChild, { scale: .92, opacity: .15, ease: 'none', scrollTrigger: { trigger: p[i + 1], start: 'top bottom', end: 'top top', scrub: true } });
    });
  });

  /* El proceso automático se ejecuta una vez al aparecer, para mostrar qué hace el botón. */
  ScrollTrigger.create({ trigger: '[data-esp=automatizacion] .viz', start: 'top 75%', once: true, onEnter: function () { $('[data-esp=automatizacion] button').click(); } });

  /* La conversión de PDF recorre la página una vez; después la controla el visitante. */
  var pdf = $('#r-pdf'), paso = { v: 0 };
  gsap.to(paso, {
    v: 46, duration: 2.4, ease: 'power2.inOut',
    onUpdate: function () { pdf.value = paso.v; pdf.dispatchEvent(new Event('input')); },
    scrollTrigger: { trigger: '#viz-pdf', start: 'top 60%', once: true }
  });
  ['pointerdown', 'pointermove', 'keydown'].forEach(function (t) { $('#viz-pdf').addEventListener(t, function () { gsap.killTweensOf(paso); }, { once: true }); });

  document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
