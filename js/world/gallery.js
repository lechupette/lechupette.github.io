// ---- Galería: 32 imágenes aprobadas al azar, desde Supabase ----
const SB=PARALLAX_CONFIG.supabase.url,KEY=PARALLAX_CONFIG.supabase.key,H={apikey:KEY};
const GU=p=>`${SB}${PARALLAX_CONFIG.rutas.storagePublic}${p}`,TU=p=>GU('t/'+p.replace(/\.[^.]+$/,'.webp'));
let loading=false;
async function show(){if(loading)return;loading=true;
 try{const r=await fetch(`${SB}${PARALLAX_CONFIG.rutas.rpc}random_images`,{method:'POST',headers:{...H,'Content-Type':'application/json'},body:JSON.stringify({n:[10,18,32][__Q.t]})});
  const l=await r.json();
  if(!Array.isArray(l)||!l.length){console.warn('no hay imágenes aprobadas todavía');loading=false;return}
  $('#g').innerHTML=l.map(p=>`<div class="card bl"><img loading="lazy" decoding="async" src="${/\.gif$/i.test(p)?GU(p):TU(p)}" data-o="${GU(p)}" alt="" onload="this.parentNode.classList.add('ok')" onerror="if(this.dataset.o&&this.src!==this.dataset.o)this.src=this.dataset.o;else console.warn('no carga:',this.src)"></div>`).join('')}
 catch(e){console.warn('error cargando galería',e)}
 loading=false}
