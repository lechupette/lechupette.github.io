# Parallax — descripción general

**[HECHO]** Sitio «galería de lechupette»: sitio estático en GitHub Pages (repo `lechupette/lechupette.github.io`, rama `main`, raíz `/`, `.nojekyll`) + backend Supabase (proyecto `yntydgijvqfljotkmrwj`, plan free). Sin frameworks, sin build, sin package.json: dos archivos escritos a mano (`index.html` 58 KB, `world.js` 48 KB).

## Qué hace (experiencia a preservar)
1. **Puerta**: ruleta rusa. Botón → gatito (gatillo) → tambor girando; tres brazos articulados apuntan al gato y reaccionan al toque; marco cromado por shader; disparo sintetizado + `audio/disparo.mp3`. Si se pierde (o hay baneo local) no se carga `world.js`.
2. **Mundo** (solo si se sobrevive): paisaje parallax por capas (mouse + scroll horizontal), sol WebGL, lente «ojo de pez», peces, hojas, ventilador, «despejar escena», baldosas a la deriva, galería de imágenes aprobadas (Supabase), visor ampliado.
3. **Peticiones**: visitantes envían mensaje + hasta 10 imágenes; el admin lee el texto y decide si ve las imágenes; zona «por aprobar» con votos ▲/▼ (2 votos iguales deciden).
4. **Panel admin** en `#admin` (dentro de index.html): login Supabase Auth, moderación, generador de miniaturas webp.
5. **Sniper** (silueta/mira/baneo 5 min): código presente, **desactivado** (`SNIPER_ON=false`, world.js:375).

## Estado actual
- **[HECHO]** Último commit 9b30537 (2026-12-18). 40 commits. Una sola rama (`main`) al 2026-12-18.
- **[HECHO]** Datos al 18/12: 147 imágenes aprobadas, 11 rechazadas, 1 pendiente, 41 pedidos, 275 votos; 0 miniaturas `t/…webp` creadas.
- **[HECHO]** Sin pruebas automáticas del proyecto ni CI. Los scripts Playwright del repack son de desarrollo y esperan `/home/claude/repo` y puerto 8765.
- **[HECHO]** Idioma: UI, comentarios y docs en español rioplatense.
- **[HIPÓTESIS]** Comportamiento en producción y en celulares reales: no medido (solo Chromium sin GPU).
