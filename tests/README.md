# Pruebas de caracterización (etapa 0)

Objetivo: demostrar que una etapa de la reorganización **no cambió nada observable** respecto del commit original `9b30537`. No son pruebas unitarias: son una «foto» del comportamiento (DOM, estilos computados, globales, listeners, intervalos, pedidos a Supabase, localStorage, errores de consola y capturas).

**Seguridad:** todo Supabase está simulado con `page.route`. Estas pruebas nunca tocan el Supabase real ni escriben datos.

## Requisitos
- Python 3 con `playwright`, `pillow`, `numpy`.
- Un Chromium. Si no se puede descargar el de Playwright (CDN bloqueado), `cd /tmp/br && npm i @sparticuz/chromium && node <repo>/tests/tools/get_chromium.mjs` lo extrae en `/tmp/chromium`. Otra ruta: variable `PARALLAX_CHROMIUM`.
- Las capturas de referencia se generaron con **Chromium 158.0.8127.0** (sin GPU, SwiftShader). Con otro navegador hay que volver a generar la referencia.

## Uso
```bash
git worktree add /tmp/base 9b30537                      # sitio original
python3 tests/characterize.py --root /tmp/base --out /tmp/t/ref
python3 tests/characterize.py --root <sitio-a-probar>  --out /tmp/t/cand --port 8766
python3 tests/compare.py /tmp/t/ref /tmp/t/cand        # exit 0 = iguales
```
`tests/baseline_9b30537/` trae la referencia ya generada (se puede comparar directo contra ella con el mismo Chromium).

## Escenarios
`puerta` (3 tamaños) · `puerta_gato` (gato y brazos; tambor con exactamente 4 hijos durante el tiro, volcado atómico) · `entrada_ok` (sobrevive, calidad 2) · `entrada_calidad_baja` · `muerte` (baneo + recarga) · `sin_conexion` (world.js bloqueado) · `interacciones` (visor, enviar petición con 2 imágenes, votar, ventilador, scroll) · `admin` (login, listas, generador de miniaturas).
Determinismo: `Math.random` con semilla, `__NOQ` (apaga la sonda de calidad), hardware simulado (8 núcleos; 2 en el escenario de calidad baja), espera a que la escena se asiente.

## Volcado completo de estilos computados
Cada estado clave guarda `fullstyles_<estado>.json.gz`: **todas** las propiedades computadas de **todos** los elementos (≈ 400 elementos × 480 propiedades; los valores de más de 200 caracteres, como la textura `--wood`, se guardan como largo+hash). Es la prueba más fuerte de que un cambio de CSS fue estructural.

## Máscara de ruido (`baseline_9b30537/noise_mask.json`)
Hay propiedades que varían entre corridas del **mismo** código por animaciones infinitas o retardos aleatorios (`rotate` de brazos y tambor, `translate`, `transition-delay`, hojas de `interacciones`). La máscara se construyó comparando 3 corridas del commit original entre sí (`compare.py A B --write-mask`). Se usa con `--mask`. Límite: dentro de esas entradas una regresión real quedaría oculta; por eso las etapas de CSS se validan además con `verify_css_extraction.py`.

## Qué se compara
- JSON: exacto, salvo `rect` de elementos animados (±6 px).
- Capturas: diferencia media por canal ≤ 0,5 en la puerta y el admin (estáticos) y ≤ 6 en las capturas `mundo_*` y `dyn_*` (peces, sol, hojas y balas dependen del reloj).
- Pedidos a Supabase: conjunto único de pedidos + lista ordenada de mutaciones (POST/PATCH/DELETE).

## Verificación estructural de la etapa 1
`python3 tests/verify_css_extraction.py` (con `--strict-rest` solo sobre el árbol de la etapa 1, `c43d8e8`; en etapas posteriores comprueba que el bloque de CSS no cambió): el CSS original == `css/estilos-1.css` + `<style>` inline + `css/estilos-2.css` (byte a byte, mismo orden) y el resto de `index.html` es idéntico al original.

## Verificación estructural de la etapa 2
- `python3 tests/verify_config_extraction.py`: valores de `config.js` == literales originales; los pares URL/key de `index.html` y `world.js` eran idénticos entre sí; revirtiendo la tabla de sustituciones se reconstruye **exactamente** el texto de la etapa 1 (`c43d8e8`); no quedan literales; `config.js` se carga antes del primer uso.
- `python3 tests/check_config_values.py --a <original> --b <candidato>`: lee en ejecución `SB`, `KEY`, `WORLD_V`, `H`, `GU`, `TU` y la URL con la que se pide `world.js`.
- Cobertura en ejecución de las rutas centralizadas: pedidos REST, RPC (5 funciones), Auth, Storage público (GET/HEAD) y Storage de escritura (POST). **No se ejercitan en ejecución** los dos `DELETE` de Storage del admin (borrado de rechazadas): solo los cubre la prueba estática reversible.

## Verificación de la etapa 3 (partición en archivos clásicos y carga atómica)
Requiere node y, solo para las pruebas (el sitio no tiene build, D5): `npm i acorn eslint-scope` (variable `PARALLAX_NODE_MODULES`, por defecto `/tmp/br/node_modules`). Sin eso las pruebas FALLAN a propósito en vez de omitirse.
- `python3 tests/tools/make_stage3.py`: genera la partición desde el texto de la etapa 2 (`7e60014`). `tests/stage3_lib.py` es la definición ÚNICA (cortes, cargador, sustituciones de `enter()`, arranque de la puerta, reconstrucción).
- `python3 tests/verify_stage3_split.py` (estático, sin navegador): reconstruye `index.html` y `world.js` de la etapa 2 a partir de los 21 archivos y exige igualdad byte a byte; orden de carga; sin scripts inline duplicados; cargadores idénticos; mismo conjunto (nombre, tipo) de globales de nivel superior; sin colisiones `let/const/class/function/var`; referencias hacia adelante == lista blanca exacta (4, todas diferidas). `verify_config_extraction.py` reconstruye la etapa 2 desde el árbol partido y sigue la cadena hasta la etapa 1.
- `python3 tests/check_stage3_loading.py --cand <rama> --orig <9b30537> --stage2 <7e60014> [--only ...]` (navegador; Supabase simulado; dividir en tandas de <300 s): mundo sano; descarga fallida (404/aborto) y fallo de **ejecución con descarga OK** (al inicio, a mitad, al final, error de sintaxis, primer y último archivo) → «No cargó», nada posterior ejecutado, sin pedidos de galería, el error llega 1 vez a `window.onerror`/listeners previos, altas y bajas de `error` balanceadas; globales de `window` == etapa 2; puerta: descarga fallida, equivalencia de estado con el original ante un error a mitad de script3, estado en `.ready` (madera, `LISTA`), mismas consultas de DOM, baneado con un archivo demorado 3 s **más control negativo** (variante con `<script src>` estáticos, que sí deja ver la puerta antes de `dead()`).
- Cambios del instrumento de `characterize.py` en la etapa 3: `listeners` ahora son **netos** (altas − bajas) para que el listener temporal de `error` del cargador no cuente; las rutas de «sin conexión/retener mundo» cubren `world.js` y `js/world/*`. **La referencia publicada `baseline_9b30537` se generó con el instrumento anterior**: desde la etapa 3 se compara contra una referencia LOCAL del original corrida en el mismo entorno (≥3 corridas + máscara local con `compare.py --write-mask`, que no se versiona). La máscara publicada no se modificó.

## Compatibilidad con caché antigua (D19)
- `python3 tests/check_stage3_compat.py --cand <rama> --orig <9b30537> [--only ...]`: sirve el despliegue NUEVO y entrega a la página los bytes del `index.html` VIEJO (modelo de «copia en caché / pestaña abierta»). Escenarios: `sin_compat_reproduce` (CONTROL NEGATIVO: sin `world.js` la página vieja muestra «No cargó»), `con_compat_pestana_abierta` (entra al mundo con `world.js` congelado, sin errores, sin pedir `config.js`/`js/**`), `con_compat_descarga_falla`, `nuevo_no_pide_world_js`, `convivencia_estado` (baneo compartido en los dos sentidos). Límite: Playwright desactiva la caché HTTP con rutas, así que la política real de `Cache-Control` no se prueba.
- `characterize.py --root <árbol con index.html viejo + despliegue nuevo>` sirve para pasar la suite completa de la página vieja contra el despliegue nuevo.
- `verify_stage3_split.py` ahora exige que `world.js` exista y sea idéntico a 9b30537 y que el código nuevo no lo pida (reemplaza a «world.js ya no existe»; más estricta).

## Lecciones de diseño de las pruebas [HECHO]
- Las capturas y volcados tomados a un tiempo fijo después de un evento compiten con timers de la página (balas del tambor cada 550 ms, carga de `world.js`). Se resolvió esperando una condición lógica y volcando en la misma tarea JS (`snap_atomic`) y reteniendo `world.js` donde corresponde.
- Los scripts del repack (`herramientas_de_prueba/`) dependen del reloj: varían entre corridas del original; no sirven como prueba concluyente de equivalencia.

## Validación de las propias pruebas [HECHO]
- Dos corridas completas sobre el commit original dan **IGUALES** (diferencias de captura del mundo 0,1–0,3).
- Control negativo: un cambio de `LEAF_EVERY` (30000→31000) y de un `z-index` (15→16) en una copia fueron detectados.

## Límites [HECHO]
No mide rendimiento real ni GPU; no prueba Auth real, Edge Functions ni la base real; no cubre toda la interacción (lente arrastrable, hojas, «despejar escena», sniper desactivado). Se amplía por etapa si hace falta.

## Etapa 4 (cliente Supabase)
- `verify_stage4.py` (estático): reversibilidad contra ddb13c2, orden de carga, centralización, globales, world.js.
- `check_stage4_requests.py --ref <árbol> --cand <árbol> [--only mundo,fallos,admin,sesion]`: compara cada pedido y la reacción de la página (dos tandas por el límite de 300 s).
- `check_stage4_loading.py --cand <rama> --stage3 <ddb13c2>`: carga del cliente y medición del límite de caché con la etapa 3.
