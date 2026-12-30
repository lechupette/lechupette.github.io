# Paisaje parallax + sol

- **Ubicación [HECHO]:** world.js:1–79, 211–246
- **Responsabilidad [HECHO]:** `LAYERS` (archivo, profundidad, css, z) con variante `-s` según `__Q.z`; loop de parallax (mouse + scroll, `data-d`); sol en shader WebGL (~15 fps) sobre el cielo.
- **Depende de:** `__Q`, `P`, WebGL
- **Lo usan:** lente (copia la escena y hereda `data-d`), peces, despejar escena
- **Estado compartido:** `EX`,`EY`,`pv`,`wheelAcc`,`lastSY`,`mx`,`my`,`SUNMIR`
- **Riesgos / notas al separar:** El loop (world.js:216) llama a `updateLens`, mueve peces y lee globales de 5 sistemas: es el centro del acoplamiento.
- **Archivos tras la etapa 3 [HECHO]:** `js/world/layers.js`, `js/world/sun.js`, `js/world/parallax.js`. Las líneas de «Ubicación» son las de 9b30537; ver el mapa en ARCHITECTURE.md.
