/*
  Campo de datos (WebGL, sin dependencias).
  Cada punto tiene una posición «ruidosa» y una «ordenada» en una superficie.
  El criterio (0 a 1) decide cuántos puntos pasan de una a otra.
  `anillo` los reúne al final de la página. La GPU hace el movimiento.

  window.Campo = null si no hay WebGL; si no:
    { estado: { criterio, avance, alfa, anillo }, total, contar(c), pedir() }
*/
(function () {
  'use strict';
  window.Campo = null;

  var lienzo = document.getElementById('campo');
  var gl = lienzo && lienzo.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;

  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var movil = matchMedia('(max-width: 899px)').matches;
  var NX = movil ? 78 : 150, NZ = movil ? 44 : 76, N = NX * NZ;

  var VERT = [
    'attribute vec4 a;',   // xz de la rejilla, puntaje, fase
    'attribute vec3 r;',   // desplazamiento aleatorio
    'uniform float t, crit, alfa, anillo, asp, px, estrecho;',
    'uniform vec2 mouse;',
    'varying vec4 v;',
    'float ola(vec2 p){ return sin(p.x*2.6+t*.35)*.17 + sin(p.y*3.4-p.x*1.7+t*.28)*.13 + exp(-6.*dot(p-vec2(.35,.0),p-vec2(.35,.0)))*.55; }',
    'void main(){',
    '  float o = smoothstep(-.07,.07, a.z-(1.-crit*1.16+.08));',
    '  float h = ola(a.xy);',
    '  vec3 orden = vec3(a.x*2.5, h, a.y*1.55);',
    '  vec3 deriva = vec3(sin(t*.21+a.w), cos(t*.17+a.w*1.7), sin(t*.19+a.w*2.3))*.1;',
    '  vec3 ruido = vec3(a.x*2.5+r.x*.8, r.y*1.25+.25, a.y*1.5+r.z*.8)+deriva;',
    '  vec3 p = mix(ruido, orden, o);',
    '  float ay = -.42 + mouse.x*.16, ax = .5 - mouse.y*.1;',
    '  p.xz = mat2(cos(ay),-sin(ay),sin(ay),cos(ay))*p.xz;',
    '  p.yz = mat2(cos(ax),sin(ax),-sin(ax),cos(ax))*p.yz;',
    '  p += mix(vec3(.75,.12,0.), vec3(0.,.95,0.), estrecho);',
    '  float g = a.w + t*.06*(1.+r.y*.4);',
    '  float rad = mix(1.5,.95,estrecho) + r.x*r.x*r.x*.42;',
    '  vec3 q = vec3(cos(g)*rad*mix(1.35,.78,estrecho), sin(g)*rad*mix(.78,1.35,estrecho), r.z*.3);',
    '  p = mix(p, q, anillo);',
    '  float z = 4.1 - p.z;',
    '  vec2 s = p.xy*vec2(2.15/asp, 2.15)/z;',
    '  gl_Position = vec4(s, 0., 1.);',
    '  float luz = smoothstep(.34, 0., length((s-mouse)*vec2(asp,1.)));',
    '  float frente = o*(1.-o)*4.;',
    '  gl_PointSize = px*(1.5+o*.7+luz*1.6+frente*1.2)*3.6/z;',
    '  vec3 gris = vec3(.46), blanco = vec3(.88), lima = vec3(.698,.824,.208), verde = vec3(0.,.69,.604);',
    '  vec3 c = mix(gris, mix(verde, blanco, smoothstep(-.22,.2,h)), o);',
    '  c = mix(c, lima, clamp(smoothstep(.36,.62,h)*o + frente + luz*o*.6, 0., 1.));',
    '  c = mix(c, mix(blanco*.75, lima, step(.72, fract(a.w*7.13))), anillo);',
    '  float fondo = smoothstep(5.9, 3.1, z);',
    '  float lectura = mix(1., mix(.16, 1., smoothstep(.05,.4,s.y)), estrecho*(1.-anillo)) * mix(1., .5, estrecho*anillo);',
    '  v = vec4(c, lectura*alfa*mix(mix(.4,.95,o)*mix(.3,1.,fondo), .75, anillo));',
    '}'
  ].join('\n');
  var FRAG = 'precision mediump float; varying vec4 v; void main(){ float d=length(gl_PointCoord-.5); float k=smoothstep(.5,.3,d)*v.a; gl_FragColor=vec4(v.rgb*k,k); }';

  function sombra(tipo, fuente) {
    var s = gl.createShader(tipo);
    gl.shaderSource(s, fuente); gl.compileShader(s);
    return s;
  }

  // Generador con semilla: la misma nube en cada visita.
  var semilla = 20261229;
  function azar() { semilla = (semilla * 1664525 + 1013904223) >>> 0; return semilla / 4294967296; }

  var A = new Float32Array(N * 4), R = new Float32Array(N * 3), puntajes = new Float32Array(N);
  for (var i = 0; i < N; i++) {
    var x = (i % NX) / (NX - 1) * 2 - 1, z = Math.floor(i / NX) / (NZ - 1) * 2 - 1;
    var p = Math.min(1, Math.max(0, (x * .5 + .5) * .86 + azar() * .14));
    A.set([x, z, p, azar() * 6.2832], i * 4);
    R.set([azar() * 2 - 1, azar() * 2 - 1, azar() * 2 - 1], i * 3);
    puntajes[i] = p;
  }
  puntajes.sort();

  var u = {}, estado = { criterio: 0, avance: 0, alfa: 1, anillo: 0 };
  var mouse = [0, 0], meta = [0, 0], pendiente = false, t = 0, previo = 0, listo = false;

  function iniciar() {
    var prog = gl.createProgram();
    gl.attachShader(prog, sombra(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sombra(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    [['a', A, 4], ['r', R, 3]].forEach(function (d) {
      var lugar = gl.getAttribLocation(prog, d[0]);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, d[1], gl.STATIC_DRAW);
      gl.enableVertexAttribArray(lugar);
      gl.vertexAttribPointer(lugar, d[2], gl.FLOAT, false, 0, 0);
    });
    ['t', 'crit', 'alfa', 'anillo', 'asp', 'px', 'estrecho', 'mouse'].forEach(function (n) { u[n] = gl.getUniformLocation(prog, n); });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  }

  function medir() {
    var d = Math.min(devicePixelRatio || 1, movil ? 1.5 : 1.75);
    var w = lienzo.clientWidth, h = lienzo.clientHeight;
    if (!w || !h) return;
    lienzo.width = Math.round(w * d); lienzo.height = Math.round(h * d);
    gl.viewport(0, 0, lienzo.width, lienzo.height);
    gl.uniform1f(u.asp, w / h);
    gl.uniform1f(u.px, d * Math.max(.85, Math.min(1.5, h / 900)));
    gl.uniform1f(u.estrecho, w / h < 1 ? 1 : 0);
    pedir();
  }

  function dibujar(ahora) {
    pendiente = false;
    if (!listo) return;
    var dt = Math.min(.05, (ahora - previo) / 1000 || 0);
    previo = ahora;
    if (!quieto) t += dt;
    mouse[0] += (meta[0] - mouse[0]) * .07;
    mouse[1] += (meta[1] - mouse[1]) * .07;
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (estado.alfa > .004) {
      gl.uniform1f(u.t, t);
      gl.uniform1f(u.crit, estado.criterio + (1 - estado.criterio) * estado.avance);
      gl.uniform1f(u.alfa, estado.alfa);
      gl.uniform1f(u.anillo, estado.anillo);
      gl.uniform2f(u.mouse, mouse[0], mouse[1]);
      gl.drawArrays(gl.POINTS, 0, N);
      // Con el campo invisible, la pestaña oculta o movimiento reducido, el bucle se detiene.
      if (!quieto && !document.hidden) pedir();
    }
  }
  function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(dibujar); } }

  if (!iniciar()) return;
  listo = true;
  medir();

  addEventListener('resize', medir);
  document.addEventListener('visibilitychange', pedir);
  if (!quieto && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', function (e) {
      meta[0] = e.clientX / innerWidth * 2 - 1;
      meta[1] = 1 - e.clientY / innerHeight * 2;
    }, { passive: true });
  }
  lienzo.addEventListener('webglcontextlost', function (e) { e.preventDefault(); listo = false; });
  lienzo.addEventListener('webglcontextrestored', function () { listo = iniciar(); medir(); });

  window.Campo = {
    estado: estado,
    total: N,
    pedir: pedir,
    // Puntos que superan el corte, con el mismo umbral que usa el shader.
    contar: function (c) {
      var corte = 1 - c * 1.16 + .08, a = 0, b = N;
      while (a < b) { var m = (a + b) >> 1; if (puntajes[m] < corte) a = m + 1; else b = m; }
      return N - a;
    }
  };
})();
