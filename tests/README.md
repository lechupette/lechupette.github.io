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
`puerta` (3 tamaños) · `entrada_ok` (sobrevive, calidad 2) · `entrada_calidad_baja` · `muerte` (baneo + recarga) · `sin_conexion` (world.js bloqueado) · `interacciones` (visor, enviar petición con 2 imágenes, votar, ventilador, scroll) · `admin` (login, listas, generador de miniaturas).
Determinismo: `Math.random` con semilla, `__NOQ` (apaga la sonda de calidad), hardware simulado (8 núcleos; 2 en el escenario de calidad baja), espera a que la escena se asiente.

## Qué se compara
- JSON: exacto, salvo `rect` de elementos animados (±6 px).
- Capturas: diferencia media por canal ≤ 0,5 en la puerta y el admin (estáticos) y ≤ 6 en el mundo (peces, sol y hojas dependen del reloj).
- Pedidos a Supabase: conjunto único de pedidos + lista ordenada de mutaciones (POST/PATCH/DELETE).

## Validación de las propias pruebas [HECHO]
- Dos corridas completas sobre el commit original dan **IGUALES** (diferencias de captura del mundo 0,1–0,3).
- Control negativo: un cambio de `LEAF_EVERY` (30000→31000) y de un `z-index` (15→16) en una copia fueron detectados.

## Límites [HECHO]
No mide rendimiento real ni GPU; no prueba Auth real, Edge Functions ni la base real; no cubre toda la interacción (lente arrastrable, hojas, «despejar escena», sniper desactivado). Se amplía por etapa si hace falta.
