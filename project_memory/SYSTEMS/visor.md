# Visor ampliado

- **Ubicación [HECHO]:** world.js:317–330
- **Responsabilidad [HECHO]:** `#lb`: abre original (`data-o`), pantalla completa, cierre por fuera/teclado.
- **Depende de:** DOM
- **Lo usan:** galería, votación (`openLb`)
- **Estado compartido:** —
- **Riesgos / notas al separar:** Listeners globales `resize`, `fullscreenchange`, `keydown`.
- **Archivos tras la etapa 3 [HECHO]:** `js/world/viewer.js`. Las líneas de «Ubicación» son las de 9b30537; ver el mapa en ARCHITECTURE.md.
