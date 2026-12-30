# Sniper (desactivado)

- **Ubicación [HECHO]:** world.js:374–499
- **Responsabilidad [HECHO]:** Silueta, mira, HUD y baneo 5 min (`ban5`). `SNIPER_ON=false`. Código presente y a preservar.
- **Depende de:** audio, `toggleScene`, localStorage
- **Lo usan:** —
- **Estado compartido:** `SN`,`PMx`,`PMy`,`banMem`,`bk`,`lifting`
- **Riesgos / notas al separar:** Con el flag apagado siguen activos `pointermove` (l.378) e intervalo 200 ms (l.391) — verificado. No eliminar: moverlo a módulo propio conservando el flag.
- **Archivos tras la etapa 3 [HECHO]:** `js/world/sniper.js`. Las líneas de «Ubicación» son las de 9b30537; ver el mapa en ARCHITECTURE.md.
