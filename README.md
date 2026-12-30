# Portafolio de Alexis Vásquez

Sitio de una sola página: <https://vasquez-sys97.github.io/av/>

HTML, CSS y JavaScript estáticos. Sin paso de compilación ni backend.

## Ver en local

```bash
python -m http.server 8000
```

Abrir <http://localhost:8000>.

## Estructura

```
index.html                contenido, enlaces, metadatos SEO y Open Graph
css/styles.css            tokens (colores, tipografías) y estilos
js/campo.js               campo de datos del inicio y del cierre (WebGL propio)
js/iso.js                 piezas isométricas en SVG: prismas, sombras, texto sobre el piso
js/auto.js                movimiento automático de los gráficos y botón de pausa
js/especialidades.js      las seis interacciones de especialidades
js/proyectos.js           visuales de PDF2MD, cosechas y tablero
js/main.js                navegación, criterio y animaciones de scroll
js/vendor/                GSAP 3.15.1 y ScrollTrigger (copias locales)
assets/fonts/             Space Grotesk, Inter, IBM Plex Mono (licencia OFL)
assets/img/               retrato e imagen para compartir
```

## Concepto

«Datos con criterio de negocio», hecho visible: un campo de puntos ruidoso que se ordena
según el criterio que fija el visitante. Al bajar, el orden se completa; al final, los mismos
puntos se reúnen alrededor del cierre. El retrato repite la idea: de puntos a fotografía.

| Uso | Valor |
|---|---|
| Fondo / fondo secundario | `#090909` / `#111111` |
| Texto / texto secundario | `#F5F5F5` / `#B4B4B4`, `#888888` |
| Acento / complemento | `#B2D235` / `#00B09A` |
| Titulares, texto, datos | Space Grotesk, Inter, IBM Plex Mono |

## Qué editar

| Quiero cambiar… | Dónde |
|---|---|
| Textos y enlaces | `index.html` |
| Agregar correo | `index.html`, lista `redes`: hay una línea comentada lista para completar |
| Agregar un proyecto | `index.html`, sección `proyectos`: copiar un `<article class="proy">` y cambiar su contenido |
| Colores | `:root` en `css/styles.css`. El campo usa sus propios valores en `js/campo.js` |

Los datos de las demostraciones son sintéticos.

## Decisiones técnicas

- **Sin React ni Vite:** es una página estática, y GitHub Pages la publica desde la raíz de `main`.
- **GSAP + ScrollTrigger:** animaciones de entrada y de scroll. **CSS:** microinteracciones.
- **WebGL directo, sin Three.js:** el campo es una sola nube de puntos y no necesita una librería 3D.
- **Sin MCP de animación:** Motion AI Kit y Subframe Motion MCP están orientados a proyectos con Motion/React.
- **Gráficos isométricos:** SVG propio, con el lenguaje visual de una infografía isométrica de Freepik como
  referencia; no se incluye ningún archivo de ese paquete. Las alturas parten de cero y son proporcionales al dato.
  Los colores de cada cara están en `css/styles.css` (`.lima`, `.verde`, `.claro`, `.medio`, `.gris`, `.oliva`).
- **Movimiento automático:** cada gráfico se mueve solo mientras está en pantalla, se detiene si el visitante lo
  usa y retoma unos segundos después. Los tiempos están en las llamadas `A.pasos` y `A.vaiven`.
- **Accesibilidad:** controles nativos para teclado y toque; con `prefers-reduced-motion` no hay animación;
  sin JavaScript o sin WebGL el contenido sigue visible.
- **Móvil:** 3,432 puntos en vez de 11,400, menor resolución del lienzo y sin pila fija de proyectos.

## Publicar

GitHub Pages usa la rama `main`, carpeta raíz. Unir la rama `rediseno-2026` a `main` publica el sitio:

```bash
git switch main
git merge rediseno-2026
git push origin main
```

La versión anterior queda en el commit `18812ed`.
