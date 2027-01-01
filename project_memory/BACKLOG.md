# BACKLOG — problemas conocidos y propuestas

Nada de esto se aplica sin aprobación. Severidad: A alta / M media / B baja.

## Hechos verificados (problemas reales)
| id | sev | hallazgo | evidencia |
|---|---|---|---|
| B1 | M | ~~URL y publishable key de Supabase duplicadas~~ **Resuelto en etapa 2** (config.js) | index.html:519, world.js:248 (9b30537) |
| B2 | M | Un único espacio global: **tras la etapa 3** 21 archivos clásicos + 2 scripts inline comparten nombres (la partición mejora la legibilidad, no el acoplamiento); acoplamiento oculto mundo→puerta | análisis 06 + README §6 |
| B3 | B | Bloque WebGL (inicialización de shader) duplicado | world.js:49–51 ≡ 181–183 (verificado: líneas idénticas) |
| B4 | M | La lente copia el HTML de la galería (`cg.innerHTML=$('#g').innerHTML` + MutationObserver) → imágenes duplicadas en DOM | world.js:105 |
| B5 | M | Galería carga originales (promedio 287 KB; hasta 32 imágenes ≈ 9 MB en calidad 2) porque hay 0 miniaturas; el generador está en el admin y no se ha ejecutado | README §9; world.js:255 |
| B6 | B | Con `SNIPER_ON=false` siguen activos: `setInterval` 200 ms (world.js:391) y `pointermove` global (world.js:378); ~9,6 KB de código inactivo (l.375–499) | verificado |
| B7 | B | `setInterval(showCps,100)` siempre activo | world.js:355 |
| B8 | B | Dos handlers `pointerdown` en `#cat` | index.html:303 y 515 |
| B9 | B | `WORLD_V` manual (cache-buster); index.html sin versión; desde la etapa 1 los CSS llevan `?v=1` y desde la etapa 2 `WORLD_V` vive en `config.js` (`config.js?v=1`): tres números manuales de cache (ver D11); **etapa 3 (D16):** `worldV` gobierna los 21 archivos de `js/` y `config.js` va por `?v=2` | index.html:413 (9b30537) |
| B10 | B | 7 recursos sin referencia textual: boton-gatillo, boton-rojo-2, boton-rojo-3, marco-cromo-2, galeria/f2490400.png (2,7 MB), gatillo_1.png, ojo_seguir.gif. NO borrar sin verificar (pueden ser históricos del dueño) | inventario |
| B11 | M | Imágenes muy pesadas: cielo_base_1.webp 1,7 MB, linea_arboles_tras_medio_2.webp 1,8 MB, mugre_accesorio.webp 2,5 MB; capas completas ≫ capas `-s` | inventario |
| B12 | M | Sin pruebas automáticas ni CI. **Parcialmente resuelto**: `tests/` (etapa 0). Sigue sin CI | README §11 |
| B13 | M | Refresh token de admin en `localStorage.adm` (lo expondría cualquier XSS; no se encontró XSS) | index.html:524 |
| B14 | B | Baneo de ruleta y de sniper solo del lado cliente (no es seguridad) | claves `dead`, `ban5` |
| B15 | B | **Preexistente (verificado en el original):** al recargar un baneado, `dead()` borra `#shot` y se lanzan 3 `TypeError` por `null` (`angryCat` listener, `classList`/`querySelectorAll` en brazos). Benigno, pero ensucia la consola. Se conserva idéntico (D3, D15) | `tests/` escenario `muerte`: `pageerror` ×3 en original y rama |
| B16 | M | **Etapa 3:** la puerta ahora depende de 9 descargas de JS (+20 pedidos en total); si una falla se muestra «No cargó». Latencia real sin medir | D15, D18 |

## Riesgos de diseño de backend (hechos de las definiciones SQL; NO modificar sin aprobación)
- R1: `vote_image` es invocable por anon con cualquier `vid`; el `vid` lo genera el cliente → los votos se pueden inflar con UUIDs arbitrarios (umbral = 2). Es consecuencia directa del diseño actual.
- R2: `create_request` corta a 500 pendientes globales: la cola se puede llenar (DoS de peticiones). Sin límite por origen.
- R3: `is_admin()` compara email fijo; **[HIPÓTESIS]** el riesgo depende de si Auth permite registros (no consultado).
- R4: `anon`/`authenticated` tienen todos los privilegios SQL sobre las 3 tablas; lo limita solo RLS (correcto pero frágil ante un error de política).
- R5: `images` sin índices en `status`/`request_id` (irrelevante con 159 filas).

## Falsos positivos descartados
- XSS en admin: el texto de usuario (`message`, `contact`) se pinta con `textContent` (index.html:555,557,565,567); los `innerHTML` restantes son cadenas estáticas o rutas validadas por `register_image` (world.js:255).
- `H`/`SB`/`KEY`/`$`/`busy` «usados desde world.js» en `startAdmin()` y en las baldosas: son locales (sombreado).

## No verificado
No se ejecutó el sitio en esta auditoría. No se consultó `get_issues` ni Auth/Edge Functions. Sin rendimiento en dispositivos reales.

## Propuestas surgidas en la etapa 1 [PROPUESTA]
- P1: confirmar en Safari y Firefox que `filter:url(#lensf)` funciona desde una hoja externa; si sí, mover esa regla a `estilos-1.css` y quitar el `<style>` inline (cambio de 1 línea, validar con tests).
- P2: reparto del CSS por sistema (base/puerta/mundo/admin) solo si se demuestra con el volcado de estilos computados que no cambia la cascada; hoy no se hace.
- P3: los scripts del repack dependen del reloj y varían entre corridas del original; usar `tests/` como referencia.

## Propuestas surgidas en la etapa 3 [PROPUESTA]
- P4: **[RESUELTA, D19]** ventana de caché de `world.js`: se conserva congelado.
- P5: las dos copias del cargador (enter y arranque de la puerta) se unifican con ES modules (etapa 6); mientras tanto `verify_stage3_split.py` exige que sean idénticas.
- P6: medir latencia/impacto real de los +20 pedidos (HTTP/2 en GitHub Pages) con un dispositivo real antes de decidir si fusionar archivos pequeños (`clear-scene.js` 498 B).
- P7: arreglar los 3 errores de B15 (guardas de `null`) solo con aprobación: cambia el comportamiento, aunque sea benigno.
- P8 [PROPUESTA]: retirar `world.js` congelado (D19) solo con justificación documentada; criterio propuesto: ≥30 días desde publicar la etapa 3 en `main` y decisión del dueño. Sin analítica no se puede medir cuántas pestañas viejas quedan.
- P9 [PROPUESTA]: cuando haya ES modules (etapa 6) revisar si `check_stage3_compat.py` sigue siendo válido (la página vieja ni se toca: usa el `world.js` congelado, que no depende de ninguna etapa).
- B17 (B): limitación abierta de D19: solo se cubre la generación 9b30537; versiones más antiguas del `index.html` (historial de `main`) en pestañas muy viejas no se prueban. La política real de `Cache-Control` de GitHub Pages no se verificó (Playwright desactiva la caché HTTP con rutas).

## Surgidas en la etapa 4
- [HECHO] Un index de la etapa 3 en caché no es compatible con la etapa 4 (D22).
- [HECHO] `vote_image` con error de red deja un rechazo sin capturar (comportamiento previo, conservado).
- [PROPUESTA] Llevar las consultas REST del panel a funciones con nombre (etapa posterior, con aprobación).

## Pendientes de la auditoría de la etapa 4 (detalle en SESSIONS/2026-12-31_etapa4_auditoria_aprobacion.md)
A4-P1 caché de la etapa 3 (publicar 3+4 juntas) · A4-P2 probar con Supabase real y GitHub Pages · A4-P3 doble renovación ante 401 simultáneos · A4-P4 panel visible tras renovación rechazada · A4-P5 errores de red sin capturar · A4-P6 redacción (resuelto). P3–P5: sin corregir, esperan decisión.
