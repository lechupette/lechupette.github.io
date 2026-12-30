# Sesión 2026-12-30 — etapa 3: partición en archivos clásicos y carga atómica

**[HECHO] Cambio** (commit 6cddae2): `world.js` → 12 archivos `js/world/*.js`; script3/4/5 → 9 archivos `js/core|door|admin/*.js`; `index.html` termina con un arranque inline que ejecuta la puerta; `enter()` con 2 sustituciones (carga atómica); `config.js` con `rutas.puerta`/`rutas.mundo`, sin `rutas.world`, `?v=2`; `world.js` eliminado. Decisiones: DECISIONS D12–D18.

**Estado de partida [HECHO]:** `main` y backup en 9b30537, `reorganizacion` en 7e60014 (verificado con autenticación). `verify_css` y `verify_config` ESTRUCTURAL. Chromium 158.0.8127.0.

## Verificado (EJECUTADO)
- `verify_stage3_split.py`: `index.html` y `world.js` reconstruidos desde los 21 archivos == etapa 2 byte a byte; `js/` = exactamente los 21; orden de carga; scripts 1/2 y config sin cambios; sin inline duplicado; cargadores idénticos; mismo conjunto (nombre, tipo) de globales; sin colisiones; referencias hacia adelante == lista blanca de 4 (diferidas). Una mutación de un byte lo hizo fallar (la prueba detecta).
- `verify_config_extraction.py` (adaptado) y `verify_css_extraction.py`: ESTRUCTURAL sobre el árbol de trabajo. `check_config_values.py`: sin diferencias en ejecución (`SB`, `KEY`, `WORLD_V`, `H`, `GU`, `TU`, `?v=` de todo el código).
- `check_stage3_loading.py` (navegador, Supabase simulado), todas las aserciones OK tras corregir dos defectos de la PROPIA prueba (la sonda de estado confundía «no declarado» con TDZ; el `throw` de «mitad» caía dentro de una función): mundo sano (0 errores, listeners balanceados, `window.onerror` intacto); descarga 404 y aborto (nada ejecutado, «No cargó»); ejecución con descarga OK en 6 variantes (inicio, mitad, final, sintaxis, primer y último archivo): «No cargó», nada posterior ejecutado, sin pedidos de galería, error reportado exactamente 1 vez a `window.onerror` y a listeners previos; globales de `window` tras entrar == etapa 2; puerta: descarga fallida, estado idéntico al original ante un error a mitad de script3, estado en `.ready` (madera, `LISTA`, `enter`…) idéntico, 12 consultas de DOM idénticas hasta `.ready`, baneado con archivo demorado 3 s: 0 cuadros con puerta lista antes de `dead()` + **control negativo** (estáticos): 119 cuadros.
- Experimentos de plataforma en Chromium: un `<script src>` que lanza o tiene error de sintaxis dispara `load` (y `error` en `window`); solo el 404 dispara `error` en el elemento; sin microtareas entre dos scripts insertados en la misma tarea.
- Suite completa (`characterize.py`, dos tandas) sobre el cargador final vs **referencia local del original** (3 corridas + máscara local, ampliada con 5 corridas más del original; la publicada intacta): todos los escenarios IGUALES salvo **1 entrada**: `fullstyles_puerta_con_gato` → `img#cat` `transform` `none` ≠ `matrix(1,0,0,1,0,0)`.

## Diferencias encontradas e investigadas
1. **Baneado (`muerte`)** [HECHO]: la primera versión del cargador de la puerta cortaba ante errores de ejecución y rompía `#unban`. Causa: el original ya lanza 3 `pageerror` para un baneado. Corregido (D15: unidad = script original concatenado). Ahora mismos errores, mismos globales.
2. **`img[18]` (pez) en `interacciones`** [HECHO]: el propio original varía (4 corridas oculto, `il/orig1` visible) → ruido; entró a la máscara LOCAL por variación del original.
3. **Cantidad de `<img>` / `img[19..21]`** [HECHO]: variación entre sesiones en ambos árboles (original 112/115/122); a +15 s/+30 s tras quitar `lock` el conteo es 18/28 en 3 corridas del original y 3 del candidato.
4. **`#cat` `transform` en `puerta_con_gato`** [HIPÓTESIS, no cerrada]: el gato tiene `animation: tosco 1.5s steps(1,end)`; el escenario captura a 1500 ms + lo que tarda su volcado de estilos, justo en el borde. Medido: el valor pasa a identidad a los ~1,72–1,79 s tras el clic en el original y a ~1,66–1,76 s en el candidato; fase ≈828 ms (original) / ≈796 (etapa 2) / ≈780 (candidato), con ±100 ms de dispersión; el corrimiento ya está en la etapa 2. El manejador de `#shot` dura 26,5 ms (original) y 22,5 ms (candidato). En el escenario real: candidato 1 de 5 corridas con identidad, original 0 de 6 (3 corridas de `entrada_ok` nuevas del candidato dieron `none`). **No se reprodujo en el original**; queda sin enmascarar y explicada por mecanismo, no demostrada.
5. `cyl/rotate` (tambor) varía entre corridas del original (depende del reloj): ruido conocido.
6. Contra la referencia PUBLICADA, el original corrido en este entorno ya da 3 diferencias (`img[19..21]`, `img[14]` de calidad baja, `rotate`): el entorno no reproduce la referencia publicada; por eso se usó referencia local.

## No verificado / límites [HECHO]
Safari y Firefox (en especial `ErrorEvent.filename` y el orden de eventos de error), GPU, rendimiento y latencia reales (solo se contaron pedidos: +20), los dos `DELETE` de Storage del admin, una política CSP futura sin `unsafe-inline` (el cargador inserta scripts inline), el despliegue real con caché, y la ventana de caché al borrar `world.js` (D18). La verificación sobre un clon limpio de lo publicado en la rama se registra en PROGRESS al terminar.

## Efectos a decidir [PROPUESTA]
D18 (publicación), y unificar las dos copias del cargador cuando haya módulos (etapa 6).
**Siguiente:** presentar resultados y esperar aprobación; no avanzar a la etapa 4.
