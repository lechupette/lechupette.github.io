# Sesión 2026-12-20 — etapa 2: configuración central

**Cambio (12 sustituciones, 3 archivos):** nuevo `config.js` (`window.PARALLAX_CONFIG`, congelado) cargado en `<head>` tras el script de calidad. `index.html` y `world.js` leen de ahí: `SB`/`KEY` (2 archivos), `PUB`/`GU` (prefijo público de Storage), prefijo RPC (2 usos en world.js), prefijo del bucket (3 usos en index.html + 1 en world.js), `world.js` y `WORLD_V`. Nombres globales conservados (compatibilidad). Valores sin cambios. Alcance y exclusiones: DECISIONS D10.

**Verificado (ejecutado)**
- `tests/verify_config_extraction.py` (22 comprobaciones): los pares URL/key originales eran idénticos entre sí; los valores de config.js == originales; revirtiendo la tabla de sustituciones se obtiene exactamente el texto de la etapa 1 en ambos archivos; sin literales residuales; orden de carga correcto.
- `tests/check_config_values.py`: en ejecución, `SB`, `KEY`, `WORLD_V`, `H`, `GU`, `TU` y la URL de `world.js` idénticos al original; `config.js` pedido una vez y congelado.
- Suite completa vs referencia de 9b30537: **39/39 IGUALES** (bajo la máscara de ruido; sin máscara las 290 diferencias son de las mismas clases de la etapa 1: `transition-delay`, `translate`, `rotate`, tamaño de las hojas).
- Pedidos a Supabase comparados exactamente (11 tipos: REST images/requests, RPC x5, Auth, Storage público GET/HEAD, Storage POST).

**No verificado en ejecución:** los dos `DELETE` de Storage del admin (borrado de rechazadas) — solo cubiertos por la prueba estática reversible. Safari/Firefox, rendimiento y GPU tampoco.
**Aprendido:** no hubo diferencias que investigar; el volcado atómico de la etapa 1 resultó estable.
**Siguiente:** presentar resultados y esperar aprobación de la etapa 3.
