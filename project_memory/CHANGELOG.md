# CHANGELOG (cambios importantes, orden cronológico)

- 2026-12-16 traspaso original documentado (commit 6c099ab; ver ZIP del repack, `documentacion_existente/`).
- 2026-12-16 → 18: 24 commits de la puerta (brazos articulados, marco cromado por shader, compuerta `LISTA`, galería con miniaturas, admin genera miniaturas). Lista en `historial_git/` del repack.
- 2026-12-18 commit 9b30537: estado de referencia (= `main`).
- 2026-12-19: backup `Parallax_BACKUP_PRE_REORGANIZATION` creado y verificado; rama `reorganizacion` creada; `project_memory/` y auditoría (sin cambios de código).
- 2026-12-19: plan aprobado por el dueño («OK»). **Etapa 0 completa**: `tests/` (pruebas de caracterización con Supabase simulado) + referencia `tests/baseline_9b30537/`. Sin cambios en `index.html`/`world.js`.
- 2026-12-19: **Etapa 1 completa** (commit c43d8e8): CSS extraído a `css/estilos-1.css` y `css/estilos-2.css` (+ regla `#lensin` inline). Verificación: CSS idéntico byte a byte; 39/39 comparaciones IGUALES contra la referencia de 9b30537. Pruebas reforzadas en 871820d.
- 2026-12-20: **Etapa 2 completa** (commits 115bd4f y 34610da): `config.js` con `window.PARALLAX_CONFIG` (URL/key de Supabase, rutas duplicadas, `world.js`, `WORLD_V`); index.html y world.js la leen. Valores intactos. Verificación estática reversible + valores en ejecución idénticos + 39/39 IGUALES.
- 2026-12-30: **Etapa 3 implementada** (commits 6cddae2 código, 01a9544 pruebas): `index.html` y `world.js` partidos en 21 archivos clásicos en `js/` (12 mundo + 9 puerta); carga atómica del mundo y arranque atómico de la puerta al final del `<body>`; `config.js` con `rutas.puerta`/`rutas.mundo` (`?v=2`); `world.js` eliminado. Verificación ejecutada y 1 diferencia residual explicada: ver SESSIONS/2026-12-30_etapa3_particion.md. **Pendiente de aprobación del dueño.**
