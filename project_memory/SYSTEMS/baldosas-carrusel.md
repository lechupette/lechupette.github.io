# Baldosas a la deriva

- **Ubicación [HECHO]:** world.js:500–602
- **Responsabilidad [HECHO]:** Canvas `#car` entre paisaje (z≤5) y galería (z6); usa solo imágenes ya aprobadas de `#g`; modo h/v; `prefers-reduced-motion`.
- **Depende de:** galería (`#g`), canvas 2D, `__Q.S`
- **Lo usan:** —
- **Estado compartido:** locales (IIFE); `window.__CARTEST` opcional (l.599)
- **Riesgos / notas al separar:** IIFE bastante aislada: buen primer candidato a módulo. `createImageBitmap`.
- **Archivos tras la etapa 3 [HECHO]:** `js/world/tiles.js`. Las líneas de «Ubicación» son las de 9b30537; ver el mapa en ARCHITECTURE.md.
