function startAdmin(){

const SB=PARALLAX_CONFIG.supabase.url,KEY=PARALLAX_CONFIG.supabase.key;
const $=s=>document.querySelector('#adm '+s);let T='',sig={},focusId=null;
const H=()=>({apikey:KEY,Authorization:'Bearer '+T,'Content-Type':'application/json'});
const PUB=p=>`${SB}${PARALLAX_CONFIG.rutas.storagePublic}${p}`;
const when=t=>new Date(t).toLocaleString('es');
const ST={get(){try{return JSON.parse(localStorage.getItem('adm'))}catch(e){return null}},set(v){try{v?localStorage.setItem('adm',JSON.stringify(v)):localStorage.removeItem('adm')}catch(e){}}};
const auth=async(b,t)=>(await fetch(`${SB}/auth/v1/token?grant_type=${t}`,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(b)})).json();
function save(d){T=d.access_token;ST.set({r:d.refresh_token})}
async function refresh(){const s=ST.get();if(!s)return false;try{const d=await auth({refresh_token:s.r},'refresh_token');if(!d.access_token){ST.set(null);return false}save(d);return true}catch(e){return false}}
async function api(u,o={}){const go=()=>fetch(SB+u,{...o,headers:{...H(),...(o.headers||{})}});let r=await go();if(r.status===401&&await refresh())r=await go();return r}
const J=async u=>(await api(u)).json();
const patch=(u,b)=>api(u,{method:'PATCH',body:JSON.stringify(b)});
function toast(t){const e=$('#toast');e.textContent=t;e.style.opacity=1;clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.opacity=0,2200)}
function enter(){$('#login').hidden=true;$('#app').hidden=false;load();setTimeout(()=>miniaturas(false),600);setInterval(refresh,30*60*1000);setInterval(()=>{if(!document.hidden)load()},15000)}
$('#lf').onsubmit=async e=>{e.preventDefault();$('#err').textContent='';
 try{const d=await auth({email:$('#em').value.trim().toLowerCase(),password:$('#pw').value},'password');
  if(!d.access_token){$('#err').textContent='Error: '+(d.msg||d.error_description||d.message||JSON.stringify(d));return}
  save(d);enter()}catch(_){$('#err').textContent='Sin conexión'}};
$('#out').onclick=()=>{ST.set(null);location.reload()};
$('#rf').onclick=async()=>{const b=$('#rf');b.textContent='Actualizando…';sig={};try{await load();toast('Actualizado')}finally{b.textContent='↻ Actualizar'}};
(async()=>{if(await refresh())enter()})();
document.querySelectorAll('#adm .tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('#adm .tab').forEach(t=>t.classList.toggle('on',t===b));['req','man'].forEach(k=>$('#s-'+k).hidden=k!==b.dataset.t)});
$('#alb').onclick=()=>$('#alb').style.display='none';
async function load(){
 const [q,v]=await Promise.all([
  J('/rest/v1/requests?status=eq.pending&order=created_at.asc&limit=50&select=id,message,contact,created_at,images(count)'),
  J('/rest/v1/requests?status=eq.accepted&order=created_at.asc&limit=50&select=id,message,contact,created_at,images!inner(id,path,votes(v))&images.status=eq.voting')]);
 if(!Array.isArray(q)||!Array.isArray(v))return;
 const n=v.reduce((a,x)=>a+x.images.length,0);
 $('#nt').textContent=q.length;$('#nq').textContent=`(${q.length})`;$('#ni').textContent=`(${n})`;
 const sq=JSON.stringify(q),sv=JSON.stringify(v);
 if(sq!==sig.q){sig.q=sq;drawReq(q)}
 if(sv!==sig.v){sig.v=sv;drawVot(v)}}
function drawReq(q){const g=$('#reqs');g.textContent='';
 if(!q.length){g.innerHTML='<div class="empty">No hay peticiones esperando decisión</div>';return}
 for(const x of q){const c=document.createElement('div');c.className='card req pend';
  const p=document.createElement('p');p.textContent=x.message;
  const m=document.createElement('div');m.className='meta';
  m.textContent=`${x.images[0]?.count||0} imágenes · contacto: ${x.contact||'—'} · ${when(x.created_at)}`;
  const r=document.createElement('div');r.className='row';
  r.innerHTML='<button class="b ok">Sí, ver imágenes</button><button class="b no">No</button>';
  r.children[0].onclick=()=>decide(x,c,true);r.children[1].onclick=()=>decide(x,c,false);
  c.append(p,m,r);g.append(c)}}
function drawVot(v){const g=$('#vot');g.textContent='';
 if(!v.length){g.innerHTML='<div class="empty">No hay imágenes en votación</div>';return}
 for(const x of v){const c=document.createElement('div');c.className='card req';c.dataset.id=x.id;
  const p=document.createElement('p');p.textContent=x.message;
  const m=document.createElement('div');m.className='meta';
  m.textContent=`${x.images.length} en votación · contacto: ${x.contact||'—'} · ${when(x.created_at)}`;
  const r=document.createElement('div');r.className='row';r.style.maxWidth='480px';
  r.innerHTML='<button class="b ok">Aprobar todas</button><button class="b no">Rechazar todas</button>';
  r.children[0].onclick=()=>actAll(x,true);r.children[1].onclick=()=>actAll(x,false);
  const gr=document.createElement('div');gr.className='grid';gr.style.marginTop='12px';
  for(const i of x.images){const k=document.createElement('div');k.className='card';
   const u=i.votes.filter(w=>w.v===1).length,d=i.votes.filter(w=>w.v===-1).length;
   k.innerHTML='<img alt=""><div class="votes"></div><div class="row"><button class="b ok">Aprobar</button><button class="b no">Rechazar</button></div>';
   const im=k.querySelector('img');im.src=PUB(i.path);im.onclick=()=>{$('#albi').src=im.src;$('#alb').style.display='flex'};
   k.querySelector('.votes').textContent=`▲ ${u}   ▼ ${d}`;
   k.querySelector('.ok').onclick=()=>act(i,true);k.querySelector('.no').onclick=()=>act(i,false);
   gr.append(k)}
  c.append(p,m,r,gr);g.append(c);
  if(focusId===x.id){focusId=null;c.scrollIntoView({behavior:'smooth',block:'start'})}}}
async function decide(x,c,ok){c.style.opacity=.4;
 try{if(!ok){const l=await J(`/rest/v1/images?request_id=eq.${x.id}&select=path`);
   if(l.length)await api(PARALLAX_CONFIG.rutas.storageBucket,{method:'DELETE',body:JSON.stringify({prefixes:l.map(i=>i.path)})});
   await patch(`/rest/v1/images?request_id=eq.${x.id}`,{status:'rejected'})}
  else{await patch(`/rest/v1/images?request_id=eq.${x.id}&status=eq.pending`,{status:'voting'});focusId=x.id}
  await patch(`/rest/v1/requests?id=eq.${x.id}`,{status:ok?'accepted':'rejected'});
  toast(ok?'Aceptada: acá abajo están sus imágenes':'Rechazada y borrada')}catch(e){toast('Error')}
 sig={};load()}
async function act(i,ok){await patch(`/rest/v1/images?id=eq.${i.id}`,{status:ok?'approved':'rejected'});toast(ok?'Aprobada':'Rechazada');sig={};load();if(ok)miniaturas(true)}
async function actAll(x,ok){await patch(`/rest/v1/images?request_id=eq.${x.id}&status=eq.voting`,{status:ok?'approved':'rejected'});toast(ok?'Todas aprobadas':'Todas rechazadas');sig={};load();if(ok)miniaturas(true)}

// ---- Miniaturas webp: una copia liviana por imagen aprobada (t/<ruta>.webp); la galería la usa y el original queda para ampliar ----
const THUMB=p=>'t/'+p.replace(/\.[^.]+$/,'.webp'),HECHAS=new Set();
async function hacerMini(p){const r=await fetch(PUB(p));if(!r.ok)throw 0;const orig=await r.blob(),bm=await createImageBitmap(orig),s=Math.min(1,1280/Math.max(bm.width,bm.height)),c=document.createElement('canvas');
 c.width=Math.max(1,Math.round(bm.width*s));c.height=Math.max(1,Math.round(bm.height*s));c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
 let b=await new Promise(res=>c.toBlob(res,'image/webp',.82));if(!b||b.type!=='image/webp')throw 0;
 if(orig.type==='image/webp'&&(s===1||orig.size<=b.size))b=orig;   // ya es webp y liviano: se usa tal cual
 const u=await api(PARALLAX_CONFIG.rutas.storageBucket+'/'+THUMB(p),{method:'POST',headers:{'Content-Type':'image/webp','x-upsert':'true'},body:b});if(!u.ok)throw 0}
async function miniaturas(callado){if(miniaturas.on)return;miniaturas.on=1;let n=0,f=0,tot=0;
 try{const l=await J('/rest/v1/images?status=in.(approved,voting)&select=path&limit=1000');if(!Array.isArray(l))return;
  const cola=l.map(x=>x.path).filter(p=>!/\.gif$/i.test(p)&&!HECHAS.has(p));
  const uno=async()=>{for(let path;(path=cola.shift());){
   try{if((await fetch(PUB(THUMB(path)),{method:'HEAD'})).ok){HECHAS.add(path);continue}
    await hacerMini(path);HECHAS.add(path);n++;if(!callado&&n%4==0)toast(`Miniaturas ${n}/${tot}…`)}catch(e){f++}}};
  tot=cola.length;await Promise.all([uno(),uno(),uno(),uno(),uno(),uno()]);
  if(n||!callado)toast(n?`Miniaturas creadas: ${n}`+(f?` (fallaron ${f})`:''):f?`No se pudieron crear ${f}`:'No faltaba ninguna')}
 finally{miniaturas.on=0}}
$('#mini').onclick=()=>miniaturas(false);
$('#clean').onclick=async()=>{let n=0;
 for(;;){const l=await J('/rest/v1/images?status=eq.rejected&select=id,path&limit=100');if(!Array.isArray(l)||!l.length)break;
  const r=await api(PARALLAX_CONFIG.rutas.storageBucket,{method:'DELETE',body:JSON.stringify({prefixes:l.map(i=>i.path)})});if(!r.ok){toast('Error borrando');return}
  await api(`/rest/v1/images?id=in.(${l.map(i=>i.id).join(',')})`,{method:'DELETE'});n+=l.length}
 toast(n?`Borradas: ${n}`:'No hay archivos de rechazadas')};

}
