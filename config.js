// Configuración central de Parallax (etapa 2 de la reorganización).
// Los valores son los MISMOS que estaban escritos a mano (y duplicados) en index.html y world.js.
// Se carga como script clásico antes de cualquier otro código del sitio; no define lógica.
// La key «sb_publishable_…» es la clave pública de cliente de Supabase (la protegen las políticas RLS), no un secreto.
// Si se edita este archivo, subir el número de `config.js?v=` en index.html (GitHub Pages cachea unos 10 minutos).
window.PARALLAX_CONFIG=Object.freeze({
 supabase:Object.freeze({
  url:'https://yntydgijvqfljotkmrwj.supabase.co',
  key:'sb_publishable_0RMkaYRnG_xiTOxkmRhuSA_DtfDpvLf'
 }),
 rutas:Object.freeze({
  rpc:'/rest/v1/rpc/',
  storagePublic:'/storage/v1/object/public/gallery/',
  storageBucket:'/storage/v1/object/gallery',
  // Etapa 3: archivos de JavaScript clásicos EN ORDEN DE EJECUCIÓN. Los descarga en paralelo y ejecuta de a uno (en una sola tarea,
  // deteniéndose ante cualquier error) el cargador atómico: el de index.html (puerta) y el de enter() (mundo). Antes: scripts inline y world.js.
  puerta:Object.freeze([
   'js/core/supa.js',
   'js/core/audio.js',
   'js/door/roulette.js',
   'js/door/chrome-frame.js',
   'js/door/arms.js',
   'js/door/enter.js',
   'js/core/wood.js',
   'js/door/angry-cat.js',
   'js/admin/admin.js',
   'js/admin/route.js'
  ]),
  mundo:Object.freeze([
   'js/world/layers.js',
   'js/world/sun.js',
   'js/world/lens.js',
   'js/world/fish.js',
   'js/world/parallax.js',
   'js/world/gallery.js',
   'js/world/requests-voting.js',
   'js/world/viewer.js',
   'js/world/leaves-fan.js',
   'js/world/clear-scene.js',
   'js/world/sniper.js',
   'js/world/tiles.js'
  ])
 }),
 // Versión (cache-buster) con la que se piden TODOS los archivos de js/ (puerta y mundo). Cambiarla cuando cambie cualquiera de ellos.
 worldV:'1798733784'
});
