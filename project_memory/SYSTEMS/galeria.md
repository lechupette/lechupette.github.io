# Galería

- **Ubicación [HECHO]:** world.js:247–257
- **Responsabilidad [HECHO]:** `show()` pide `random_images(n)` (n según calidad), pinta tarjetas con miniatura `t/<ruta>.webp` y cae al original (`onerror`); GIF usa original.
- **Depende de:** Supabase RPC/Storage, `__Q`
- **Lo usan:** lente (sync), visor, baldosas, votación
- **Estado compartido:** `loading`, `GU`, `TU` (desde la etapa 4, URL/key/headers viven en `SUPA`, `js/core/supa.js`)
- **Riesgos / notas al separar:** Usa atributos `onload`/`onerror` inline en una plantilla (world.js:255): al pasar a módulos esos handlers necesitan alcance global o delegación.
- **Archivos tras la etapa 3 [HECHO]:** `js/world/gallery.js` (+ `show()` y su llamada en `js/world/requests-voting.js`). Las líneas de «Ubicación» son las de 9b30537; ver el mapa en ARCHITECTURE.md.
