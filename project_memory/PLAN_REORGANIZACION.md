# Plan de reorganización [PROPUESTA — pendiente de aprobación]

## Principios
Sin build ni bundler (D5): solo archivos estáticos y ES modules nativos, que GitHub Pages sirve sin cambios. Cada etapa deja el sitio idéntico en apariencia y comportamiento. No se modifica Supabase. No se borra nada (sniper y recursos sin referencia se conservan).

## Arquitectura objetivo
```
index.html            solo marcado + <head> mínimo (viewport, fuentes, __Q inline)
css/ base.css · door.css · world.css · admin.css   (mismas reglas, mismo orden de cascada)
js/core/    config.js (SB, KEY, rutas, WORLD_V) · dom.js ($) · quality.js · audio.js · store.js (localStorage seguro) · supa.js (REST/RPC/Storage/Auth)
js/door/    roulette.js · arms.js · chrome-frame.js · loader.js · enter.js
js/world/   layers.js · sun.js · lens.js · fish.js · parallax.js · gallery.js · requests.js · voting.js · viewer.js · leaves-fan.js · tiles.js · sniper.js (SNIPER_ON=false)
js/admin/   admin.js   (import() dinámico solo si #admin)
```
Interfaces: cada módulo exporta `init(ctx)`; el estado compartido (`EX/EY/pv`, `cleared`, `blown`, `busy`) pasa a un objeto `state` único; los eventos entre sistemas van por `EventTarget` (`bus`). Lo que hoy son globales implícitos (`AC`, `audio`, `burst`, `$`, `P`) se importan explícitamente.

## Etapas (orden por riesgo creciente y dependencias)
| # | Cambio | Resuelve | Archivos | Riesgo | Cómo se comprueba |
|---|---|---|---|---|---|
| 0 ✅ | **Red de seguridad** (hecha 2026-12-19; ver `tests/README.md`): scripts Playwright con Supabase simulado (`page.route`), `Math.random` fijo, capturas base, inventario de ids/clases del DOM, registro de requests y de claves de localStorage, contador de errores de consola | B12 | `tests/` (nuevo) | Nulo (no toca el sitio) | La línea base corre contra 9b30537 y da siempre lo mismo (ejecutar 3 veces) |
| 1 ✅ | Extraer CSS (hecha; ver DECISIONS D8: 2 archivos contiguos + 1 regla inline, no 4 por sistema) — original: Extraer CSS a `css/*.css` sin cambiar reglas ni orden | HTML/CSS/JS mezclados | index.html + css/ | Bajo (cascada, FOUC; riesgo de pantalla sin estilo antes del `lock`) | Mismos estilos computados de todos los ids; capturas idénticas en 3 tamaños (vertical, horizontal, escritorio) |
| 2 ✅ | `config.js` único (URL/key/rutas/`WORLD_V`) (hecha; alcance real en DECISIONS D10) | B1, B9 | index.html, world.js | Bajo | Requests registrados idénticos (URL, headers, cuerpo) |
| 3 ✅ | Partir world.js e index.html en archivos **clásicos** por sistema, mismo orden de carga, mismos globales (**implementada y aprobada 2026-12-30**; `world.js` se conserva congelado por compatibilidad con caché antigua, D19; 12 + 9 archivos, carga atómica; DECISIONS D12–D18; nombres reales en ARCHITECTURE.md: difieren del árbol objetivo, p. ej. `requests-voting.js` junto y `clear-scene.js`) | B2 (legibilidad) | todo | Medio-bajo (orden de carga, `?v=` por archivo) | Línea base completa de etapa 0; diff de `window` (nombres globales) = igual |
| 4 (implementada, ver SESSIONS/2026-12-31) | Cliente Supabase único `supa.js` (mismas llamadas exactas) | B1, manejo de errores | world.js, admin | Medio (cualquier diferencia de headers rompe RLS) | Log de requests idéntico entre original y rama, flujo completo con mocks; **sin probar contra el Supabase real salvo lectura** |
| 5 | Admin a módulo cargado solo en `#admin` | −11 KB para visitantes | index.html | Medio (`enter()` compartido, hash `#admin` al cargar) | Flujo admin con mocks; visitantes no descargan `admin.js` (log de red) |
| 6 | Pasar a ES modules con `state`/`bus`; eliminar globales implícitos (`$` doble, `busy`/`H` homónimos) | B2, B8 | js/** | **Alto** (atributos `onload`/`onerror` inline de la galería, orden de ejecución, `leaves` en el intervalo de index.html) | Diff de globales; pruebas de etapa 0; 3 corridas de ruleta (sobrevive/pierde/sin conexión) |
| 7 | Deduplicar WebGL (B3) y la sincronización lente↔galería (B4) | B3, B4 | sun/fan/lens | Medio-alto (visual) | Capturas del sol/ventilador/lente idénticas; sin cambio de FPS relativo |
| 8 | Aislar el sniper en su módulo con el flag; apagar sus listeners/intervalo mientras `SNIPER_ON=false` | B6 | sniper.js | Bajo-medio | Con flag apagado no hay listener `pointermove` ni intervalo; con flag encendido (solo prueba local) funciona igual que antes |
| 9 | Rendimiento de imágenes: ejecutar el generador de miniaturas (acción del dueño en `#admin`), medir; solo después evaluar recomprimir capas pesadas | B5, B11 | recursos | Medio (cambia pixeles) — **requiere aprobación específica y comparación visual** | Peso transferido antes/después; comparación visual lado a lado |
| 10 | Robustez: `try/catch` y mensajes en fetch, reintentos; revisión responsive con capturas | errores/estados | supa.js, UI | Medio | Pruebas con fallos simulados (offline, 500, 401) |

Backend (R1–R5): **no se toca**. Si se quiere abordar R1/R2 (votos con UUID arbitrario, cola de 500) conviene una decisión aparte con migraciones revisables.

## Qué no se garantiza
Rendimiento en celulares reales y con GPU; comportamiento contra el Supabase real (Auth, Edge Functions y `get_issues` no consultados); píxel-exactitud entre máquinas distintas (se compara siempre en el mismo Chromium).
