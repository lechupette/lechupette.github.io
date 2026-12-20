# Decisiones

## Confirmadas [DECISIÓN]
- D1 (2026-12-19): el backup `Parallax_BACKUP_PRE_REORGANIZATION` es un repo **privado** con el historial completo, intocable. (Privado lo eligió Claude al crearlo; el dueño puede cambiarlo.)
- D2: la reorganización se hace en la rama `reorganizacion`; nada parcial en `main`; commits pequeños; validar cada etapa.
- D3: preservar la experiencia original: no eliminar funcionalidades, no simplificar interacciones/animaciones, no cambiar detalles visuales, no borrar código por «innecesario».
- D4: no modificar tablas, funciones, políticas ni datos de Supabase durante la auditoría.
- D5: el sitio se edita a mano, sin build local (el traspaso del 16/12 lo daba por hecho; se mantiene).

- D6 (2026-12-19): el dueño aprobó el plan de PLAN_REORGANIZACION.md («OK»). Se avanza por etapas, validando cada una con `tests/` antes de seguir; las etapas marcadas de riesgo medio/alto o que cambian píxeles (7, 9) piden confirmación antes de aplicarse.

- D7 (2026-12-19): etapa 1 aprobada con la condición «puramente estructural»: no corregir, optimizar, limpiar ni modificar estilos; ninguna diferencia se acepta por ser visualmente pequeña.
- D8 (2026-12-19, decisión técnica de Claude dentro de D7): el CSS no se reparte por sistema (base/puerta/mundo/admin) porque está entrelazado y repartirlo exige reordenar. Se extrae en dos bloques contiguos y la única regla con `url(#lensf)` queda inline en su posición exacta. Unir esa regla o repartir por sistema queda como propuesta aparte.

- D9 (2026-12-20): etapa 2 aprobada con alcance estrictamente estructural: no tocar políticas, permisos, autenticación ni configuración del backend; no cambiar consultas, comportamiento, lógica ni flujo; no alterar valores originales (URL, key, rutas, WORLD_V); eliminar duplicaciones solo tras comprobar que todas las referencias usan la misma configuración; mantener compatibilidad con los scripts actuales.
- D10 (2026-12-20, decisión técnica dentro de D9): `config.js` es un script clásico que define `window.PARALLAX_CONFIG` (objeto congelado: `supabase.{url,key}`, `rutas.{world,rpc,storagePublic,storageBucket}`, `worldV`), cargado en el `<head>` justo después del script de calidad y antes de cualquier uso. Los nombres globales existentes (`SB`, `KEY`, `H`, `WORLD_V`, `GU`, `TU`, `PUB`) se conservan y ahora leen de la config (compatibilidad). Se centralizaron SOLO literales duplicados o con una definición única de configuración: par URL/key (2 archivos), prefijo público de Storage (`PUB`/`GU`), prefijo RPC (2 veces en world.js), prefijo de escritura/borrado del bucket (4 sitios en 2 archivos), ruta `world.js` y `WORLD_V`. **No** se centralizaron: las rutas REST de un solo uso del admin (`/rest/v1/...`, `/auth/v1/token`), los nombres de las RPC, ni las rutas de imágenes/audio (`LAYERS`, `audio/disparo.mp3`): no son duplicaciones y moverlas no aporta nada; el cliente Supabase unificado (etapa 4) las absorberá.
- D11 (2026-12-20): `WORLD_V` vive ahora en `config.js`; como `config.js` también se cachea (~10 min en GitHub Pages), al cambiar `world.js` hay que cambiar `worldV` **y** subir `config.js?v=` en index.html. Equivale en la práctica al riesgo anterior (index.html también se cachea).

## Pendientes de aprobación [PROPUESTA]
Ver PLAN_REORGANIZACION.md. Ninguna se aplica sin aprobación explícita del dueño.
