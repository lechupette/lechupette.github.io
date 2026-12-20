# Sesión 2026-12-19 (2) — etapa 0: red de pruebas

**Hecho y verificado (ejecutado)**
- Chromium 158 obtenido por npm (`@sparticuz/chromium`) porque los CDN de Playwright están bloqueados en el sandbox.
- `tests/characterize.py` + `tests/compare.py`: 7 escenarios (puerta x3 tamaños, entrada ok, calidad baja, muerte+recarga, sin conexión, interacciones, admin) con Supabase simulado.
- Dos corridas completas del commit 9b30537 → **IGUALES**. Control negativo: dos cambios mínimos fueron detectados.
- Referencia guardada en `tests/baseline_9b30537/`.

**Observaciones**
- Sin hardware simulado el sandbox cae en calidad 0 (pocos núcleos); las pruebas fijan 8 núcleos (calidad 2) y un escenario con 2 (calidad 0).
- `__NOQ` (hook existente en el código) apaga la sonda de calidad: se usa solo desde las pruebas.

**No verificado**: rendimiento real, GPU, Supabase real, lente arrastrable, hojas, despejar escena.
**Siguiente**: etapa 1 (extraer CSS sin cambiar reglas ni orden), comparando contra `tests/baseline_9b30537/`.
