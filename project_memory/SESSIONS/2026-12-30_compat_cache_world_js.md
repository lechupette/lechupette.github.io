# Sesión 2026-12-30 — compatibilidad con caché antigua: `world.js` congelado (D19)

**Pedido del dueño (tras aprobar la etapa 3):** evitar que quienes tengan el `index.html` anterior sufran errores cuando se elimine `world.js`. No tocar `main`, backup ni Supabase; no empezar la etapa 4; no debilitar pruebas.

## Análisis [HECHO]
- El `index.html` de producción (9b30537, todo inline) pide `world.js?v=1797634580` al sobrevivir a la ruleta; su `onload` espera `#g .card` (máx. 15 s) y su `onerror` es el `fallo` («No cargó / Reintentar»). Cubre dos poblaciones: copia en caché (GitHub Pages sirve ~10 min; **no verificado aquí**) y **pestañas abiertas antes del deploy** (no vencen).
- La página nueva solo pide URLs nuevas (`config.js?v=2`, `js/**?v=worldV`): no hay cruce en esa dirección. Las generaciones comparten solo backend y `localStorage` (claves sin cambios).
- El `?v=` no protege a la página vieja: el servidor ignora la query y el nombre es el mismo.
- Alternativas: (1) nada; (2) shim `world.js` → `js/world/*`; (3) archivo congelado. Elegida (3): ver D19 (razones: aislamiento por generación, cero lógica, independiente de las etapas 4–6, integridad por hash). Descartado el shim por acoplar páginas viejas a la arquitectura viva y exigir rehacerlo en cada etapa.

## Cambio [HECHO]
`world.js` restaurado con `git show 9b30537:world.js` (48 761 bytes, idéntico). `make_stage3.py` ya no lo elimina. `verify_stage3_split.py`: «world.js ya no existe» → «existe, idéntico a 9b30537 y el código nuevo no lo pide» (mutación de 1 byte → FALLA). Nuevo `tests/check_stage3_compat.py`. `index.html`, `config.js` y `js/**` sin cambios (idénticos byte a byte al clon limpio de dab6881).

## Verificado (EJECUTADO)
- `check_stage3_compat.py` 13/13: **control negativo** (despliegue sin `world.js` + índice viejo → «No cargó», pidió `/world.js`); con `world.js` congelado la página vieja entra al mundo (73 nombres declarados, 0 errores, galería con tarjetas, solo pidió `/world.js`: ni `config.js` ni `js/**`); descarga fallida de `world.js` → su «No cargó» de siempre y nada ejecutado; la página nueva entra pidiendo 12 `js/world/*` y 1 `config.js`, sin `world.js`; baneo (`localStorage.dead`) respetado por la otra versión en los dos sentidos.
- `verify_css`, `verify_config`, `verify_stage3_split`: ESTRUCTURAL. `check_config_values`: sin diferencias. `check_stage3_loading`: 82/82.
- Suite completa del árbol actual vs 3 corridas locales del original (máscara local): IGUALES salvo `fullstyles_mundo_calidad_baja`: el pez `img[17]` oculto (en las otras 11 corridas con código original o nuevo estaba visible). Bytes servidos a la página nueva idénticos a los del clon limpio que dio IGUALES, y 3 repeticiones sobre este árbol lo muestran visible: fase rara del ciclo del pez (código nuevo: 1 de 9 corridas; **no visto en el original**, 0 de 6) → explicado, no reproducido en el original.
- Suite completa con **índice viejo + despliegue nuevo** (bytes idénticos al original para todo lo que esa página pide) vs el original local: IGUALES salvo `interacciones` (IMG 115→112 y `img[19..21]`, hojas): como esos bytes son los del original, es variación de tiempo (esa corrida tardó 91 s; las referencias 61–66 s).

## Límites [HECHO]
La política real de `Cache-Control` y la caché HTTP real no se prueban (Playwright desactiva la caché con rutas; la «copia en caché» se modela entregando los bytes viejos). Solo se cubre la generación 9b30537: versiones más antiguas del index no. `world.js` duplica 48 KB de código congelado y conserva literales públicos de URL/key (B1). Retiro: D19 (criterio [PROPUESTA]).
**Siguiente:** esperar aprobación de la etapa 4; no iniciada.
