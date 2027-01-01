# PROGRESS — estado vivo de la reorganización

**Retomar:** cuando el dueño diga «continuá», leer este archivo, el último SESSIONS/ y `git log` de la rama `reorganizacion`, y seguir por «Siguiente paso». Actualizar este archivo al terminar cada paso.

Rama de trabajo: `reorganizacion` (nunca `main`). Backup intocable: `Parallax_BACKUP_PRE_REORGANIZATION` @ 9b30537.
Autorizaciones vigentes del dueño: etapas 0–3 aprobadas y la **4 autorizada** (2026-12-31); **la 5 NO: cada etapa requiere aprobación explícita**. El token de GitHub puede permanecer en el chat: revocarlo al terminar.

| etapa | estado | commit | validación |
|---|---|---|---|
| 0 red de pruebas | ✅ | 067c614, reforzada en 871820d | 3 corridas del original comparadas entre sí; control negativo |
| 1 extraer CSS | ✅ | c43d8e8 | CSS idéntico byte a byte; 39/39 IGUALES vs referencia |
| 2 `config.js` único | ✅ | 115bd4f (+34610da pruebas) | 22 comprobaciones estáticas (reversibilidad byte a byte) + valores en ejecución idénticos + 39/39 IGUALES vs referencia |
| 3 partir en archivos clásicos | ✅ aprobada 2026-12-30 + corrección de compatibilidad con caché antigua (D19) | 6cddae2, 01a9544, dab6881, d54a71a; compat: ver CHANGELOG | reversibilidad byte a byte, carga atómica y puerta (82/82), compat con índice viejo (13/13), suite vs referencia local del original (ver SESSIONS/2026-12-30*) |
| 4 cliente Supabase | ✅ aprobada 2026-12-31; **pendiente de publicación** | 581556b, 4c110c2, b2542ae, a338049 | auditoría final: SESSIONS/2026-12-31_etapa4_auditoria_aprobacion.md |
| 5–10 | ⏳ ver PLAN_REORGANIZACION.md | | |

## Siguiente paso
Publicar `reorganizacion` (etapas 3+4; avance rápido desde ddb13c2, sin force). Después, validar contra Supabase real (SESSIONS/2026-12-31_etapa4_auditoria_aprobacion.md). **Merge a `main` y etapa 5: solo con autorización explícita del dueño.**
Validación extra desde la etapa 4: `verify_stage4.py`, `check_stage4_requests.py --ref <9b30537> --cand <rama>`, `check_stage4_loading.py --cand <rama> --stage3 <ddb13c2>`.

## Cómo validar una etapa (receta)
1. `python3 tests/characterize.py --root <repo> --out /tmp/cand` (dos tandas por el límite de 300 s: `--only puerta,puerta_gato,entrada_ok,entrada_calidad_baja,muerte` y `--only sin_conexion,interacciones,admin`).
2. Desde la etapa 3, comparar contra una **referencia LOCAL del original** corrida en el mismo entorno (≥3 corridas de un worktree de 9b30537, `compare.py a b --write-mask` entre pares, unión de máscaras; la máscara publicada NO se modifica ni amplía): `python3 tests/compare.py <ref_local> /tmp/cand --mask <mascara_local.json>`. (La referencia publicada se hizo con el instrumento anterior y con otro Chromium/máquina: en este entorno el propio original da 3 diferencias contra ella.)
3. Cualquier diferencia fuera de la máscara se investiga, no se acepta.
Chromium: ver `tests/README.md` (npm `@sparticuz/chromium`, extraído en `/tmp/chromium`).

## Regla de las verificaciones estáticas
Cada `tests/verify_*.py` prueba SU etapa y debe seguir pasando en las etapas posteriores (se corrigió `verify_css_extraction.py` en la etapa 2: su comprobación «resto de index.html idéntico» solo es válida con `--strict-rest` sobre `c43d8e8`). Al cerrar una etapa: correr todos los `verify_*` sobre un clon limpio de la rama publicada.

## Convivencia con versiones anteriores (D19/D20)
Mientras exista `world.js` congelado: `python3 tests/check_stage3_compat.py --cand <rama> --orig <9b30537>` debe pasar en cada etapa (página vieja servida como si viniera de caché contra el despliegue nuevo; control negativo sin `world.js`; baneo compartido entre versiones). Regla: no borrar/renombrar archivos que un index publicado referencia ni cambiar su contenido de forma incompatible sin nombre nuevo.

## Regla de las verificaciones estáticas (etapa 3)
`tests/verify_stage3_split.py` se suma a «todos los `verify_*` sobre un clon limpio de la rama» (requiere `npm i acorn eslint-scope`). `verify_config_extraction.py` reconstruye el texto de la etapa 2 desde el árbol partido.

## Convenciones
- Los números de línea de project_memory corresponden a 9b30537. **Etapa 3:** `world.js` ya no existe; su línea L está en el archivo `js/world/<x>.js` cuyo rango la contiene (tabla en ARCHITECTURE.md; línea en el archivo = L − inicio + 1). Los scripts 3/4/5 de `index.html` también están en `js/` (tabla en ARCHITECTURE.md, con la numeración de 7e60014 = 9b30537 − 190 después de la línea 196).
- Fecha de las sesiones: 2026-12-20 (las anteriores quedaron rotuladas 2026-12-19).
