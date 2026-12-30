# Calidad adaptativa `__Q`

- **Ubicación [HECHO]:** index.html:196–207
- **Responsabilidad [HECHO]:** Decide nivel 0/1/2 (`__Q.t`) por pantalla/equipo; sonda a los 4 s baja la calidad y la recuerda (`localStorage.q`). Sufijo `-s`, resolución del sol, DPR lente, nº de imágenes de galería [10,18,32], carriles carrusel.
- **Depende de:** localStorage
- **Lo usan:** TODO world.js y parte de index.html
- **Estado compartido:** `window.__Q` (.t, .z, .S…)
- **Riesgos / notas al separar:** Debe seguir definido antes de cualquier otro script (hoy inline en head).
- **Archivos tras la etapa 3 [HECHO]:** script2 inline en `<head>` de `index.html` (sin cambios en la etapa 3). Las líneas de «Ubicación» son las de 9b30537; ver el mapa en ARCHITECTURE.md.
