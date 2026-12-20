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

## Lecciones de diseño de las pruebas [HECHO]
- Las capturas y volcados tomados a un tiempo fijo después de un evento compiten con timers de la página (balas del tambor cada 550 ms, carga de `world.js`). Se resolvió esperando una condición lógica y volcando en la misma tarea JS (`snap_atomic`) y reteniendo `world.js` donde corresponde.
- Los scripts del repack (`herramientas_de_prueba/`) dependen del reloj: varían entre corridas del original; no sirven como prueba concluyente de equivalencia.

## Validación de las propias pruebas [HECHO]
- Dos corridas completas sobre el commit original dan **IGUALES** (diferencias de captura del mundo 0,1–0,3).
- Control negativo: un cambio de `LEAF_EVERY` (30000→31000) y de un `z-index` (15→16) en una copia fueron detectados.

## Límites [HECHO]
No mide rendimiento real ni GPU; no prueba Auth real, Edge Functions ni la base real; no cubre toda la interacción (lente arrastrable, hojas, «despejar escena», sniper desactivado). Se amplía por etapa si hace falta.
