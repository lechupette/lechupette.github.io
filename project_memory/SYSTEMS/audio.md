# Audio sintetizado

- **Ubicación [HECHO]:** index.html:272–287, 501–512
- **Responsabilidad [HECHO]:** `audio()` crea AudioContext (`AC`), `burst` (ruido), `tiro` (disparo con `audio/disparo.mp3`, `DISP`), `fanSnd` (ventilador), `angryCat`.
- **Depende de:** WebAudio, fetch audio/disparo.mp3
- **Lo usan:** puerta, ventilador, sniper (inactivo), gato enojado
- **Estado compartido:** `AC`, `NB`, `fanN`, `DISP` (globales)
- **Riesgos / notas al separar:** world.js usa `AC/audio/burst/fanSnd` como globales (acoplamiento B2).
- **Archivos tras la etapa 3 [HECHO]:** `js/core/audio.js` (junto con `$`, `R`, `P`, `LEAF_EVERY`). Las líneas de «Ubicación» son las de 9b30537; ver el mapa en ARCHITECTURE.md.
