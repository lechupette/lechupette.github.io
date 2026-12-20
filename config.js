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
  world:'world.js',
  rpc:'/rest/v1/rpc/',
  storagePublic:'/storage/v1/object/public/gallery/',
  storageBucket:'/storage/v1/object/gallery'
 }),
 // Versión (cache-buster) con la que index.html pide world.js. Cambiarla cuando cambie world.js.
 worldV:'1797634580'
});
