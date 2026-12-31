# Arquitectura actual (commit 9b30537)

## Unidades de código [HECHO]
| unidad | líneas | bytes | rol |
|---|---|---|---|
| config.js | **etapa 2** | 19 líneas | `window.PARALLAX_CONFIG`; se carga en `<head>` tras `__Q` y antes de todo uso |
| CSS | **etapa 1:** `css/estilos-1.css` + `<style>` inline (solo `#lensin`) + `css/estilos-2.css`; en 9b30537 era index.html:5–196 | 14.896 bytes | CSS único de todo el sitio (puerta, mundo, admin con prefijo `#adm`), entrelazado: no reordenar |
| script1 | 196 | 118 | `lock`/`veil` en `<html>` salvo `#admin`; `scrollRestoration='manual'` |
| script2 | 196–207 | 1119 | `window.__Q` calidad adaptativa 0/1/2 (`localStorage.q`), sonda de FPS a los 4 s |
| script3 | 269–453 (**etapa 3:** `js/core/audio.js` + `js/door/{roulette,chrome-frame,arms,enter}.js`) | 17416 | audio, ruleta, shader marco cromado, `LISTA` (compuerta de carga), brazos, `enter()` |
| script4 | 471–499 (**etapa 3:** `js/core/wood.js`) | 2904 | textura de madera → CSS `--wood`/`--veta` |
| script5 | 500–619 (**etapa 3:** `js/door/angry-cat.js`, `js/admin/{admin,route}.js`) | 11330 | `angryCat`, `startAdmin()` (panel admin), `route()` por hash |
| world.js | 1–602 | 48672 | todo el mundo (ver SYSTEMS/). **Etapa 3: partido en `js/world/*.js` (ver mapa abajo); el archivo `world.js` se conserva CONGELADO (idéntico a 9b30537) solo para `index.html` viejos, D19** |

Todos son scripts clásicos (no módulos): los `const/let/function` de nivel superior comparten el ámbito global. Ningún nombre de nivel superior está declarado en dos unidades.

## Orden de arranque [HECHO] (en 9b30537; **desde la etapa 3 ver el orden de arranque de «Etapa 3: mapa de archivos»**)
head (fuentes, CSS) → script1 → script2 (`__Q`) → `config.js` (etapa 2) → marcado de la puerta → script3 (ruleta; `LISTA` espera fuentes, botón, marco, gato y brazos) → script4 → script5 (admin/route). Al sobrevivir, `enter()` (index.html:414) crea `<script src="world.js?v=WORLD_V">` (index.html:428; `WORLD_V` manual, l.413). Si el visitante pierde, `world.js` no se carga.

## Etapa 3: mapa de archivos [HECHO] (commit 6cddae2)
`world.js` y los scripts 3/4/5 de `index.html` ya no existen como tales: son 21 archivos clásicos cuyo texto concatenado, en este orden, reproduce el original (salvo las 2 sustituciones de `enter()`, D14). Líneas = numeración de `world.js` (igual en 9b30537) y de `index.html` en 7e60014 (en 9b30537 sumar 190 después de la línea 196). Línea en el archivo = línea original − inicio + 1 (el primer archivo de script3 y de script5 empieza con el salto de línea que seguía a `<script>`).

| archivo | contiene (líneas originales) | bytes | carga |
|---|---|---|---|
| `js/world/layers.js` | world.js:1–24 | 2097 | mundo |
| `js/world/sun.js` | world.js:25–79 | 3467 | mundo |
| `js/world/lens.js` | world.js:80–193 | 6956 | mundo |
| `js/world/fish.js` | world.js:194–208 | 1534 | mundo |
| `js/world/parallax.js` | world.js:209–246 | 3009 | mundo |
| `js/world/gallery.js` | world.js:247–257 | 1061 | mundo |
| `js/world/requests-voting.js` | world.js:258–316 | 4785 | mundo |
| `js/world/viewer.js` | world.js:317–330 | 1158 | mundo |
| `js/world/leaves-fan.js` | world.js:331–357 | 2289 | mundo |
| `js/world/clear-scene.js` | world.js:358–366 | 498 | mundo |
| `js/world/sniper.js` | world.js:367–499 | 10509 | mundo |
| `js/world/tiles.js` | world.js:500–601 | 11410 | mundo |
| `js/core/audio.js` | index.html:80–98 (7e60014) | 3028 | puerta · script3 |
| `js/door/roulette.js` | index.html:99–113 (7e60014) | 1228 | puerta · script3 |
| `js/door/chrome-frame.js` | index.html:114–150 (7e60014) | 2720 | puerta · script3 |
| `js/door/arms.js` | index.html:151–217 (7e60014) | 6746 | puerta · script3 |
| `js/door/enter.js` | index.html:218–262 (7e60014) | 4563 | puerta · script3 |
| `js/core/wood.js` | index.html:281–308 (7e60014) | 2909 | puerta · script4 |
| `js/door/angry-cat.js` | index.html:311–326 (7e60014) | 2252 | puerta · script5 |
| `js/admin/admin.js` | index.html:327–425 (7e60014) | 8854 | puerta · script5 |
| `js/admin/route.js` | index.html:426–428 (7e60014) | 250 | puerta · script5 |

- **Orden de arranque (etapa 3):** head → script1 → script2 (`__Q`) → `config.js?v=2` → marcado de la puerta (+ `#adm`) → **arranque inline al final del `<body>`**: descarga los 9 archivos de la puerta en paralelo y ejecuta script3 → script4 → script5 (cada uno = sus archivos concatenados) → al sobrevivir, `enter()` descarga los 12 del mundo y los ejecuta de a uno en una sola tarea (estricto). Detalle y por qué: DECISIONS D14–D15.
- Los `?v=` de los 21 archivos salen de `PARALLAX_CONFIG.worldV`. Lista de archivos y orden: `PARALLAX_CONFIG.rutas.puerta` / `.mundo`.
- Referencias hacia adelante entre unidades (todas en manejadores): lens→`toggleScene`, requests-voting→`openLb`/`closeLb`/`toggleScene`, `pull`→`enter` (misma unidad de la puerta).
- **Sigue siendo un único espacio global** (clásicos): ningún nombre de nivel superior está declarado en dos unidades (verificado por `verify_stage3_split.py`).

## Convivencia de versiones (D19) [HECHO]
| quién | pide | lo sirve |
|---|---|---|
| `index.html` viejo (9b30537; caché o pestaña abierta) | `world.js?v=1797634580` (todo lo demás inline) | `world.js` congelado = el de 9b30537 → mismo comportamiento que antes |
| `index.html` nuevo (etapa 3) | `config.js?v=2`, `js/**?v=<worldV>` | archivos de la etapa 3; **nunca** `world.js` |
Las dos generaciones no comparten archivos ni código; comparten el backend y `localStorage` (claves sin cambios, verificado el baneo en ambos sentidos). El `?v=` no protege a una página vieja (D20).

## Acoplamientos entre unidades [HECHO, verificado]
- world.js usa globales de index.html: `$`, `R`, `P`, `AC`, `audio`, `burst`, `fanSnd`, `__Q` (y `__CARTEST` opcional). No puede correr sin la puerta.
- index.html usa de world.js: `leaves` en `setInterval(leaves, LEAF_EVERY)` (index.html:451); funciona porque `enter()` corre tras cargar world.js. `window.updateLens` (world.js:107) se invoca desde el loop (world.js:220).
- `$` significa cosas distintas: global (index.html:270) y dentro de `startAdmin()` (index.html:520).
- **Falsos positivos descartados** (análisis 06): `startAdmin()` redeclara `H`, `SB`, `KEY`, `$` localmente → el admin NO depende de world.js. En world.js:501+ (baldosas) `H`, `W` y `busy` son locales (`let … busy=false` dentro de la IIFE) → no tocan los globales homónimos.
- Dos handlers `pointerdown` sobre `#cat`: `pull` (script3) y `angryCat` (script5, index.html:515).
- `localStorage`: `q` (calidad), `dead` (baneo ruleta), `ban5` (baneo sniper), `vid` (id de votante), `adm` (refresh token admin).

## Supabase [HECHO]
Tablas `images`, `requests`, `votes` (RLS on). Anon: SELECT de imágenes `approved`; todo lo demás por funciones SECURITY DEFINER: `create_request`, `register_image`, `vote_image`, `voting_images`; `random_images` (INVOKER). Admin = JWT con email fijo en `is_admin()`. Bucket público `gallery` (5 MB, jpeg/png/webp/gif); INSERT anónimo solo si `path_registered(name)`. Detalle completo: ver backup del repack `backend_supabase/ESQUEMA_Y_POLITICAS.md` (copia en el ZIP; no duplicada acá).
Llamadas desde el código: world.js:252 `random_images`; :268 `create_request`; :270–271 `register_image` + POST Storage; :297 `voting_images`; :303 `vote_image`; index.html:519–612 REST/Auth/Storage de admin. **Etapa 2:** URL, publishable key, rutas duplicadas y `WORLD_V` viven en `config.js` (`window.PARALLAX_CONFIG`, congelado); en 9b30537 estaban duplicadas en index.html:519 y world.js:248.

## Cliente Supabase (etapa 4) [HECHO]
`js/core/supa.js` es el único lugar del código nuevo que usa URL, key, headers y prefijos RPC/Auth/Storage. Global `SUPA` (congelado).
Carga: primera unidad de la puerta, antes de admin y del mundo; una sola vez. Consumidores: gallery.js (`publica`, `rpc`), requests-voting.js (`rpc`, `subir`), admin.js (`token`, `conSesion`, `publica`, `publico`, `bucket`). viewer/tiles usan las URL que arma la galería.
`world.js` (raíz) conserva su copia propia y no usa el cliente. Desde la etapa 4 la puerta son 10 archivos (+1 pedido).

## Dependencias externas [HECHO]
Supabase, GitHub Pages, Google Fonts (Noto Serif). APIs: WebGL1, Canvas 2D, WebAudio, Web Animations, ResizeObserver, MutationObserver, `createImageBitmap`, `localStorage`, CSS `lvh`/`:has()`. Sin librerías JS.
