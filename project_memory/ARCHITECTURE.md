# Arquitectura actual (commit 9b30537)

## Unidades de código [HECHO]
| unidad | líneas | bytes | rol |
|---|---|---|---|
| config.js | **etapa 2** | 19 líneas | `window.PARALLAX_CONFIG`; se carga en `<head>` tras `__Q` y antes de todo uso |
| CSS | **etapa 1:** `css/estilos-1.css` + `<style>` inline (solo `#lensin`) + `css/estilos-2.css`; en 9b30537 era index.html:5–196 | 14.896 bytes | CSS único de todo el sitio (puerta, mundo, admin con prefijo `#adm`), entrelazado: no reordenar |
| script1 | 196 | 118 | `lock`/`veil` en `<html>` salvo `#admin`; `scrollRestoration='manual'` |
| script2 | 196–207 | 1119 | `window.__Q` calidad adaptativa 0/1/2 (`localStorage.q`), sonda de FPS a los 4 s |
| script3 | 269–453 | 17416 | audio, ruleta, shader marco cromado, `LISTA` (compuerta de carga), brazos, `enter()` |
| script4 | 471–499 | 2904 | textura de madera → CSS `--wood`/`--veta` |
| script5 | 500–619 | 11330 | `angryCat`, `startAdmin()` (panel admin), `route()` por hash |
| world.js | 1–602 | 48672 | todo el mundo (ver SYSTEMS/) |

Todos son scripts clásicos (no módulos): los `const/let/function` de nivel superior comparten el ámbito global. Ningún nombre de nivel superior está declarado en dos unidades.

## Orden de arranque [HECHO]
head (fuentes, CSS) → script1 → script2 (`__Q`) → `config.js` (etapa 2) → marcado de la puerta → script3 (ruleta; `LISTA` espera fuentes, botón, marco, gato y brazos) → script4 → script5 (admin/route). Al sobrevivir, `enter()` (index.html:414) crea `<script src="world.js?v=WORLD_V">` (index.html:428; `WORLD_V` manual, l.413). Si el visitante pierde, `world.js` no se carga.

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

## Dependencias externas [HECHO]
Supabase, GitHub Pages, Google Fonts (Noto Serif). APIs: WebGL1, Canvas 2D, WebAudio, Web Animations, ResizeObserver, MutationObserver, `createImageBitmap`, `localStorage`, CSS `lvh`/`:has()`. Sin librerías JS.
