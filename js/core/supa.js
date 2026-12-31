// ---- Cliente Supabase compartido (etapa 4): el ÚNICO lugar que arma pedidos al backend ----
// Solo transporte: devuelve la promesa de fetch tal cual. Leer la respuesta, tratar errores, reintentar y guardar la sesión sigue siendo de cada consumidor.
// Se carga una vez, como primera unidad de la puerta (antes de admin y del mundo). world.js (páginas viejas) NO lo usa.
const SUPA=(()=>{
 const {url,key}=PARALLAX_CONFIG.supabase,{rpc,storagePublic,storageBucket}=PARALLAX_CONFIG.rutas;
 const pedir=(ruta,o)=>fetch(url+ruta,o);
 const anonimo=(tipo,body)=>({method:'POST',headers:{apikey:key,'Content-Type':tipo},body});
 const publica=p=>url+storagePublic+p;
 return Object.freeze({
  bucket:storageBucket,                                   // ruta del bucket para escribir y borrar (admin)
  publica,                                                // URL pública de un archivo del bucket
  publico:(p,o)=>fetch(publica(p),o),                     // lectura pública (GET/HEAD), sin headers
  rpc:(f,b)=>pedir(rpc+f,anonimo('application/json',JSON.stringify(b))),
  subir:(p,f)=>pedir(storageBucket+'/'+p,anonimo(f.type,f)),
  token:(grant,b)=>pedir('/auth/v1/token?grant_type='+grant,anonimo('application/json',JSON.stringify(b))),
  // con sesión de admin (REST y Storage): los headers de `o` pisan a los de base
  conSesion:(jwt,ruta,o={})=>pedir(ruta,{...o,headers:{apikey:key,Authorization:'Bearer '+jwt,'Content-Type':'application/json',...(o.headers||{})}})
 });
})();
