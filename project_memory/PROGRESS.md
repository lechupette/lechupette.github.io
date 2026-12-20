# PROGRESS — estado vivo de la reorganización

**Retomar:** cuando el dueño diga «continuá», leer este archivo, el último SESSIONS/ y `git log` de la rama `reorganizacion`, y seguir por «Siguiente paso». Actualizar este archivo al terminar cada paso.

Rama de trabajo: `reorganizacion` (nunca `main`). Backup intocable: `Parallax_BACKUP_PRE_REORGANIZATION` @ 9b30537.
Autorizaciones vigentes del dueño: etapas 0, 1 y 2 aprobadas. **Cada etapa nueva requiere aprobación explícita** (la etapa 3 aún no: hay que presentar resultados de la 2 y esperar). El token de GitHub puede permanecer en el chat durante el trabajo; el dueño lo revoca al final (no guardarlo nunca en archivos/commits/logs).

| etapa | estado | commit | validación |
|---|---|---|---|
| 0 red de pruebas | ✅ | 067c614, reforzada en 871820d | 3 corridas del original comparadas entre sí; control negativo |
| 1 extraer CSS | ✅ | c43d8e8 | CSS idéntico byte a byte; 39/39 IGUALES vs referencia |
| 2 `config.js` único | ✅ | 115bd4f (+34610da pruebas) | 22 comprobaciones estáticas (reversibilidad byte a byte) + valores en ejecución idénticos + 39/39 IGUALES vs referencia |
| 3–10 | ⏳ ver PLAN_REORGANIZACION.md; la etapa 3 requiere aprobación | | |

## Siguiente paso
Esperar la aprobación de la etapa 3 (partir `index.html`/`world.js` en archivos clásicos por sistema, mismo orden de carga, mismos globales). Antes de empezar: releer PLAN_REORGANIZACION.md, volver a correr la suite sobre el árbol actual y confirmar IGUALES. Ojo: la etapa 3 cambia el nº de scripts/archivos; `verify_*` y el volcado de estilos ya ignoran `<script>`.

## Cómo validar una etapa (receta)
1. `python3 tests/characterize.py --root <repo> --out /tmp/cand` (dos tandas por el límite de 300 s: `--only puerta,puerta_gato,entrada_ok,entrada_calidad_baja,muerte` y `--only sin_conexion,interacciones,admin`).
2. `python3 tests/compare.py tests/baseline_9b30537 /tmp/cand --mask tests/baseline_9b30537/noise_mask.json` → debe dar IGUALES.
3. Cualquier diferencia fuera de la máscara se investiga, no se acepta.
Chromium: ver `tests/README.md` (npm `@sparticuz/chromium`, extraído en `/tmp/chromium`).

## Regla de las verificaciones estáticas
Cada `tests/verify_*.py` prueba SU etapa y debe seguir pasando en las etapas posteriores (se corrigió `verify_css_extraction.py` en la etapa 2: su comprobación «resto de index.html idéntico» solo es válida con `--strict-rest` sobre `c43d8e8`). Al cerrar una etapa: correr todos los `verify_*` sobre un clon limpio de la rama publicada.

## Convenciones
- Los números de línea de project_memory corresponden a 9b30537; en la rama, `index.html` posterior a la línea 196 original resta 190 (la etapa 2 no cambió el número de líneas de index.html ni de world.js).
- Fecha de las sesiones: 2026-12-20 (las anteriores quedaron rotuladas 2026-12-19).
