# PROGRESS — estado vivo de la reorganización

**Retomar:** cuando el dueño diga «continuá», leer este archivo, el último SESSIONS/ y `git log` de la rama `reorganizacion`, y seguir por «Siguiente paso». Actualizar este archivo al terminar cada paso.

Rama de trabajo: `reorganizacion` (nunca `main`). Backup intocable: `Parallax_BACKUP_PRE_REORGANIZATION` @ 9b30537.
Autorizaciones vigentes del dueño: etapas 0 y 1 aprobadas. **Cada etapa nueva requiere aprobación explícita** (la etapa 2 aún no). El token de GitHub puede permanecer en el chat durante el trabajo; el dueño lo revoca al final (no guardarlo nunca en archivos/commits/logs).

| etapa | estado | commit | validación |
|---|---|---|---|
| 0 red de pruebas | ✅ | 067c614, reforzada en 871820d | 3 corridas del original comparadas entre sí; control negativo |
| 1 extraer CSS | ✅ | c43d8e8 | CSS idéntico byte a byte; 39/39 IGUALES vs referencia |
| 2 `config.js` único | ⏳ pendiente de aprobación | | |
| 3–10 | ⏳ ver PLAN_REORGANIZACION.md | | |

## Siguiente paso
Pedir aprobación de la etapa 2 (config único: URL/key de Supabase, rutas, `WORLD_V`). Antes de empezar, regenerar `tests/` contra el árbol actual y confirmar IGUALES.

## Cómo validar una etapa (receta)
1. `python3 tests/characterize.py --root <repo> --out /tmp/cand` (dos tandas por el límite de 300 s: `--only puerta,puerta_gato,entrada_ok,entrada_calidad_baja,muerte` y `--only sin_conexion,interacciones,admin`).
2. `python3 tests/compare.py tests/baseline_9b30537 /tmp/cand --mask tests/baseline_9b30537/noise_mask.json` → debe dar IGUALES.
3. Cualquier diferencia fuera de la máscara se investiga, no se acepta.
Chromium: ver `tests/README.md` (npm `@sparticuz/chromium`, extraído en `/tmp/chromium`).

## Convenciones
- Los números de línea de project_memory corresponden a 9b30537; en la rama, `index.html` posterior a la línea 196 original resta 190.
