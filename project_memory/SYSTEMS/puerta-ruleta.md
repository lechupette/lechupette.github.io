# Puerta / ruleta

- **Ubicación [HECHO]:** index.html:289–301, 412–452 (script3)
- **Responsabilidad [HECHO]:** Botón `#shot` → gato `#cat` (gatillo) → tambor `#rg` girando; `pull` decide tiro; `dead()` bloquea; `enter()` hace de rueda de carga y carga world.js.
- **Depende de:** audio (AC, burst, tiro), calidad (`__Q`), brazos, marco, `LISTA`, localStorage `dead`
- **Lo usan:** world.js (`enter()` lo crea), admin (`enter` se reutiliza al loguear; index.html script5)
- **Estado compartido:** `rot`, `cyl`, `AC`, `DISP`, `blocked`, `WORLD_V`
- **Riesgos / notas al separar:** Girar con Web Animations en el compositor (index.html:~416–421); si se pierde no se carga world.js. Al separar: `enter()` es el único punto de unión puerta→mundo y también lo llama el admin.
- **Archivos tras la etapa 3 [HECHO]:** `js/door/roulette.js`, `js/door/enter.js` (`blocked`, `dead()`, `WORLD_V`, `enter()` y el cargador del mundo), `js/door/angry-cat.js`. Las líneas de «Ubicación» son las de 9b30537; ver el mapa en ARCHITECTURE.md.
