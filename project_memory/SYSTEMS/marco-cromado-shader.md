# Marco cromado (shader WebGL)

- **Ubicación [HECHO]:** index.html:304–340
- **Responsabilidad [HECHO]:** Dibuja una sola vez el marco del botón (ingletes a 45°, perfil igual en 4 lados).
- **Depende de:** WebGL1 (`getContext('webgl')`, l.305); `$`
- **Lo usan:** puerta (compuerta `LISTA`)
- **Estado compartido:** — (local)
- **Riesgos / notas al separar:** Parte del bloque que `LISTA` espera. Hay otro bloque WebGL casi idéntico en world.js (B3).
- **Archivos tras la etapa 3 [HECHO]:** `js/door/chrome-frame.js`. Las líneas de «Ubicación» son las de 9b30537; ver el mapa en ARCHITECTURE.md.
