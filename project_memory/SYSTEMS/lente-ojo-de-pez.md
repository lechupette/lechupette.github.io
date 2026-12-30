# Lente ojo de pez

- **Ubicación [HECHO]:** world.js:80–123
- **Responsabilidad [HECHO]:** Lupa metálica arrastrable; copia de la escena (incluye copia de la galería, l.105) con zoom `M`.
- **Depende de:** paisaje, galería (`#g`), WebGL/canvas
- **Lo usan:** loop de parallax (`updateLens`), despejar escena (`toggleScene`), `#lupa`
- **Estado compartido:** `EX`,`EY`,`SUNMIR`
- **Riesgos / notas al separar:** Duplica DOM de galería (B4). **[HECHO]** Con `__Q.t<2` la lente se oculta (`#eye` display:none) y el bloque sale (world.js:85); solo funciona en calidad 2.
- **Archivos tras la etapa 3 [HECHO]:** `js/world/lens.js`. Las líneas de «Ubicación» son las de 9b30537; ver el mapa en ARCHITECTURE.md.
