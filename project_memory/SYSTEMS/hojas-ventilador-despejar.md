# Hojas, ventilador, despejar escena

- **Ubicación [HECHO]:** world.js:331–373; index.html:451
- **Responsabilidad [HECHO]:** `leaves` (hojas que suben al click; el intervalo está en index.html), ventilador `blow/calm/restore` con contador de clics, `toggleScene` desliza capas.
- **Depende de:** audio (`fanSnd`), `P`
- **Lo usan:** lente, sniper, `#lupa`
- **Estado compartido:** `blown`,`busy`,`ck`,`helpT`,`cleared`
- **Riesgos / notas al separar:** Estado compartido en globales; `busy` global (world.js:343) ≠ `busy` local de baldosas/puerta.
- **Archivos tras la etapa 3 [HECHO]:** `js/world/leaves-fan.js` y `js/world/clear-scene.js`. Las líneas de «Ubicación» son las de 9b30537; ver el mapa en ARCHITECTURE.md.
