# Sesión 2026-12-31 — Etapa 4: cliente Supabase compartido

Partida: `reorganizacion` @ ddb13c2 (remoto verificado; el zip de la etapa 3 coincide con su SHA-256 y con ese árbol).

## Cómo funcionaba cada acceso antes (relevado antes de decidir) [HECHO]
| dónde | mecanismo | headers | respuesta / errores |
|---|---|---|---|
| gallery.js `show` | POST RPC `random_images` | apikey, Content-Type JSON (sin Authorization) | `r.json()`; try/catch; si no es lista, avisa |
| requests-voting.js `rpc` | POST RPC `create_request`, `register_image`, `voting_images`, `vote_image` | ídem | `.then(r.json())` sin mirar `ok`; cada llamador decide |
| requests-voting.js subida | POST Storage `gallery/<id>/<uuid>.<ext>` | apikey, Content-Type del archivo | mira `r.ok` |
| admin.js `auth` | POST Auth `token?grant_type=password|refresh_token` | apikey, JSON | `.json()` sin mirar `ok` |
| admin.js `api` | REST GET/PATCH/DELETE; Storage DELETE (prefixes) y POST miniatura (`x-upsert`) | apikey, Bearer JWT, JSON (pisable) | ante 401 renueva y reintenta 1 vez |
| admin.js lectura pública | GET y HEAD de Storage público | ninguno | mira `ok` |
| gallery/voting/admin | URLs públicas como `src` de `<img>` | ninguno | — |
| world.js (raíz) | copia propia congelada (D19) | — | no se toca |

No se usa SDK ni Realtime.

## Resultado
`js/core/supa.js` (global `SUPA`): `rpc`, `subir`, `token`, `conSesion`, `publica`, `publico`, `bucket`. Solo transporte: devuelve la promesa de `fetch`.
La sesión del admin, el reintento ante 401 y el tratamiento de errores no se movieron. Las rutas REST de tablas siguen en admin.js (son lógica del panel).
Cambios: config.js (supa.js primero en `puerta`, `worldV` 1798733784), index.html (`config.js?v=3`, grupos [1,5,1,3]), gallery.js, requests-voting.js, admin.js.
Desaparecen los globales SB, KEY, H y las dos definiciones de URL/key/headers/URL pública. world.js idéntico a 9b30537.

## Validación ejecutada (Supabase simulado)
- Estáticas: css, config_extraction (24), stage3_split (25), stage4 (23).
- check_stage4_requests contra 9b30537 (mundo, fallos, admin, sesión) y contra ddb13c2 (mundo, admin): IGUALES (URL, método, headers, cuerpo, orden, estado de la página).
- Suite characterize contra referencia local de 9b30537 (3 corridas, máscara de 250 entradas sin globales ni Supabase): las únicas diferencias son typeof SB/KEY/H (12 entradas: string/object → undefined). Capturas dentro de tolerancia.
- check_config_values: sin diferencias salvo el cache-buster. check_stage3_loading 82/82. check_stage3_compat 13/13. check_stage4_loading 3/3.
- Controles negativos: header extra en el cliente (18 diferencias en ejecución; la estática NO lo ve), URL duplicada fuera del cliente, cambio fuera de la tabla, world.js tocado.

## Cambios en pruebas y por qué
- verify_stage3_split / verify_config_extraction: corren sobre una copia con la etapa 4 deshecha (tests/stage4_lib.py); sus aserciones no cambian.
- check_stage3_loading: el control negativo arma el arranque con el cliente incluido.
- check_config_values: URL/key/header se leen del pedido real (los globales ya no existen); admite solo el cambio exacto de worldV.
- characterize.py y sus referencias: sin cambios.
- check_stage4_requests, pasos con miniaturas en paralelo (incluye `arranque` con sesión guardada): el orden entre archivos varía entre corridas; se exige mismo multiconjunto, mismo orden por archivo y mismo orden de Auth/REST.

## Límite medido: index.html de la etapa 3 en caché contra la etapa 4
- index viejo + config.js nuevo (mismo `?v=2`, el servidor ignora la query): `#admin` no abre (se pierde route.js por los grupos [5,1,3]); el mundo funciona.
- index y config.js viejos en caché: el mundo no carga (`SUPA is not defined`).
No afecta a los index de 9b30537. Ver D22.

## No verificado
Despliegues reales de GitHub Pages (no se pudo consultar), backup privado (sin credenciales), Auth/Storage/base reales, caché HTTP real.

## Repetición desde clon limpio (commit 4c110c2 + memoria)
Estáticas, check_stage4_requests (4 escenarios vs 9b30537), config_values, loading 82/82, compat 13/13 y stage4_loading 3/3: mismos resultados.
characterize: además de los 12 globales aparecieron diferencias de estilos. Repetidos esos escenarios, no reaparecieron (quedan solo los globales).
- img sueltas al final de `body` (hojas): su cantidad varía entre corridas del original (18 o 21); en esa corrida del candidato fueron 28.
- img[14] en calidad baja (display): aparece igual original contra original.
- `#cat` transform `none` vs matriz identidad: visualmente nula; NO observada en el original, no reproducida.
