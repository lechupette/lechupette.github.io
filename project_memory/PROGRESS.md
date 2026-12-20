# PROGRESS — estado vivo de la reorganización

**Retomar:** cuando el dueño diga «continuá», leer este archivo, el último SESSIONS/ y `git log` de la rama `reorganizacion`, y seguir por «Siguiente paso». Actualizar este archivo al terminar cada paso.

Rama de trabajo: `reorganizacion` (nunca `main`). Backup intocable: `Parallax_BACKUP_PRE_REORGANIZATION` @ 9b30537.
Autorizaciones vigentes del dueño: etapa 1 aprobada (2026-12-19). El token de GitHub puede permanecer en el chat durante el trabajo; el dueño lo revoca al final (no guardarlo nunca en archivos/commits/logs).

| etapa | estado | commit | validación |
|---|---|---|---|
| 0 red de pruebas | ✅ hecha | 067c614 | 2 corridas base idénticas + control negativo |
| 1 extraer CSS | 🔄 en curso | — | — |
| 2–10 | ⏳ pendientes (ver PLAN_REORGANIZACION.md) | | |

## Siguiente paso
Etapa 1: ver SESSIONS/2026-12-19_etapa1_css.md cuando exista.

## Convenciones
- Los números de línea de project_memory corresponden a 9b30537. Tras la etapa 1 las líneas de `index.html` posteriores al CSS se desplazaron (ver nota en la sesión de la etapa 1).
- Cada etapa: cambio → `tests/characterize.py` → `tests/compare.py` contra `tests/baseline_9b30537/` → solo si da IGUALES, commit y push de la rama.
