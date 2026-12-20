# Galería

- **Ubicación [HECHO]:** world.js:247–257
- **Responsabilidad [HECHO]:** `show()` pide `random_images(n)` (n según calidad), pinta tarjetas con miniatura `t/<ruta>.webp` y cae al original (`onerror`); GIF usa original.
- **Depende de:** Supabase RPC/Storage, `__Q`
- **Lo usan:** lente (sync), visor, baldosas, votación
- **Estado compartido:** `loading`, `SB`, `KEY`, `H`, `GU`, `TU`
- **Riesgos / notas al separar:** Usa atributos `onload`/`onerror` inline en una plantilla (world.js:255): al pasar a módulos esos handlers necesitan alcance global o delegación.
