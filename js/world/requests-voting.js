// ---- Petición con imágenes: el admin lee primero el texto; las imágenes solo se ven si acepta ----
const rpc=(f,b)=>fetch(`${SB}${PARALLAX_CONFIG.rutas.rpc}${f}`,{method:'POST',headers:{...H,'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json());
const EXT={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'};
$('#upb').onclick=()=>{$('#qs').textContent='';$('#qd').showModal()};
$('#qf').onsubmit=async e=>{e.preventDefault();
 const m=$('#qm').value.trim(),fs=[...$('#qi').files];
 if(m.length<10)return alert('Escribí una presentación de al menos 10 caracteres');
 if(!fs.length||fs.length>10)return alert('Elegí entre 1 y 10 imágenes');
 if(fs.some(f=>!EXT[f.type]||f.size>5*1048576))return alert('Solo jpg, png, webp o gif de hasta 5 MB cada una');
 const b=$('#qb');b.disabled=true;$('#qs').textContent='Enviando...';
 try{const id=await rpc('create_request',{msg:m,contact:$('#qc').value.trim()});if(typeof id!=='string')throw 0;
  for(const f of fs){const p=`${id}/${crypto.randomUUID()}.${EXT[f.type]}`;
   if(await rpc('register_image',{req:id,p})!==true)throw 0;
   const r=await fetch(`${SB}${PARALLAX_CONFIG.rutas.storageBucket}/${p}`,{method:'POST',headers:{...H,'Content-Type':f.type},body:f});if(!r.ok)throw 0}
  $('#qs').textContent='Listo. Tu petición fue enviada y será revisada.';$('#qf').reset()}
 catch(_){$('#qs').textContent='No se pudo enviar. Probá de nuevo.'}
 b.disabled=false};
// ---- Zona "por aprobar": pulgares arriba/abajo; con 2 votos iguales se decide ----
let VID;try{VID=localStorage.getItem('vid')||'';if(!VID){VID=crypto.randomUUID();localStorage.setItem('vid',VID)}}catch(e){VID=crypto.randomUUID()}
const UP='▲',DN='▼';
const VC=new Map();let vt=null;
function vpaint(c,x){const [u,d]=c.querySelectorAll('button');
 u.textContent=`${UP} ${x.ups}`;d.textContent=`${DN} ${x.downs}`;
 u.style.background=x.mine===1?'#8a0018':'';u.style.color=x.mine===1?'#fff':'';
 d.style.background=x.mine===-1?'#8a0018':'';d.style.color=x.mine===-1?'#fff':''}
function vsync(l){const g=$('#vg');
 if(!l.length){g.textContent='No hay nada por aprobar ahora.';VC.clear();return}
 if(!VC.size)g.textContent='';
 const ids=new Set(l.map(x=>x.img_id));
 for(const [id,o] of VC)if(!ids.has(id)){o.c.remove();VC.delete(id)}
 for(const x of l){let o=VC.get(x.img_id);
  if(!o){const c=document.createElement('div');
   c.innerHTML='<img style="width:100%;height:180px;object-fit:contain;background:#000"><div style="display:flex;gap:8px;margin-top:6px"><button></button><button></button></div>';
   const im=c.querySelector('img');im.src=GU(x.img_path);im.style.cursor='zoom-in';im.onclick=()=>openLb(im.src,$('#vd'));
   o={c,x:{...x},pend:0};VC.set(x.img_id,o);g.append(c);
   c.querySelectorAll('button').forEach((b,i)=>{b.style.cssText='flex:1;font:inherit;cursor:pointer;padding:6px';b.onclick=()=>vvote(o,i?-1:1)})}
  else if(!o.pend)o.x={...o.x,ups:x.ups,downs:x.downs,mine:x.mine};
  vpaint(o.c,o.x)}}
let vbusy=false;
async function vrefresh(){if(vbusy||document.hidden)return;vbusy=true;try{const l=await rpc('voting_images',{vid:VID});if(Array.isArray(l))vsync(l)}catch(e){}vbusy=false}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&$('#vd').open)vrefresh()});
function vvote(o,v){const x=o.x,n=x.mine===v?0:v;
 if(x.mine===1)x.ups--;if(x.mine===-1)x.downs--;
 if(n===1)x.ups++;if(n===-1)x.downs++;x.mine=n;vpaint(o.c,x);
 o.pend++;
 o.q=(o.q||Promise.resolve()).then(()=>rpc('vote_image',{img:x.img_id,vid:VID,val:n})).then(r=>{o.pend--;
  if(r==='approved'||r==='rejected'||r==='closed'){o.c.style.opacity=.3;setTimeout(()=>{o.c.remove();VC.delete(x.img_id);if(!VC.size)$('#vg').textContent='No hay nada por aprobar ahora.'},600)}
  else if(!o.pend)vrefresh()})}
$('#vpb').onclick=()=>{$('#vd').showModal();if(!VC.size)$('#vg').textContent='Cargando...';vrefresh();clearInterval(vt);vt=setInterval(vrefresh,3000)};
$('#vd').addEventListener('close',()=>clearInterval(vt));
// cerrar un diálogo al tocar fuera (solo si el toque empezó y terminó afuera, así arrastrar para seleccionar texto no lo cierra)
function closeOutside(d,skip){let o=false;
 const out=e=>{const r=d.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom};
 d.addEventListener('pointerdown',e=>{o=!(skip&&e.target.closest(skip))&&out(e)});
 d.addEventListener('click',e=>{if(skip&&e.target.closest(skip))return;if(o&&out(e))d.close();o=false})}
closeOutside($('#vd'),'#lb');closeOutside($('#qd'));
$('#vd').addEventListener('cancel',e=>{if($('#lb').classList.contains('open')&&$('#vd').contains($('#lb'))){e.preventDefault();closeLb()}});
$('#lupa').onclick=async()=>{toggleScene();await show();scrollTo({top:0,behavior:'smooth'})};show();

