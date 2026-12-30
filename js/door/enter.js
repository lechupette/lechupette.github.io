let blocked=0;try{blocked=+localStorage.getItem('dead')||0}catch(e){}
if(blocked>Date.now())dead();


// ---- Entrada: tras sobrevivir al tiro NO está cargado nada del sitio. La ruleta queda girando como rueda de carga mientras se descarga y arma el mundo ----
const WORLD_V=PARALLAX_CONFIG.worldV;
function enter(){
 const ov=$('#ov');ov.classList.add('loading');
 let go=true;const t0=performance.now(),e=1+Math.floor(Math.random()*5);
 // el giro corre en el compositor (no se traba aunque el hilo principal esté ocupado decodificando imágenes)
 const svgEl=cyl.closest('svg'),D=2570;svgEl.style.willChange='transform';
 const rueda=svgEl.animate([{rotate:'0deg'},{rotate:'360deg'}],{duration:D,iterations:Infinity});rueda.playbackRate=.15;
 const rampa=setInterval(()=>{rueda.playbackRate=Math.min(1,rueda.playbackRate+.12);if(rueda.playbackRate>=1)clearInterval(rampa)},70);
 const parar=async ms=>{clearInterval(rampa);const a=(rueda.currentTime%D)/D*360,T=a+360+((((-e*60-rot-a-360)%360)+360)%360);
  rueda.cancel();const f=svgEl.animate([{rotate:a+'deg'},{rotate:T+'deg'}],{duration:ms,easing:'cubic-bezier(.12,.6,.2,1)',fill:'forwards'});await f.finished;svgEl.style.rotate=T+'deg';f.cancel()};
 // recámaras: se cargan 5 de a una; queda vacía una al azar
 const bala=cyl.querySelector(':scope>g[transform="translate(100 45)"]');
 const txt=document.createElement('p');txt.id='cgd';txt.textContent='Cargando...';ov.firstElementChild.append(txt);
 let full;const lleno=new Promise(r=>full=r);
 [0,1,2,3,4,5].filter(i=>i&&i!==e).forEach((i,k)=>setTimeout(()=>{const b=bala.cloneNode(true);b.setAttribute('transform',`rotate(${i*60} 100 100) translate(100 45)`);cyl.append(b);burst(AC.currentTime,.35,.04,'bandpass',1800);if(k==3)setTimeout(full,250)},550*(k+1)));
 const s={};
 const cargar=async(rutas,v,grupos)=>{
  const textos=await Promise.all(rutas.map(async p=>{const r=await fetch(p+'?v='+v);if(!r.ok)throw new Error('descarga '+p+' '+r.status);return r.text()}));
  const unidades=[],nombres=[];
  if(grupos){let a=0;grupos.forEach(g=>{unidades.push(textos.slice(a,a+g).join(''));nombres.push(rutas[a]);a+=g})}
  else textos.forEach((t,i)=>{unidades.push(t);nombres.push(rutas[i])});
  const errs=[],h=e=>errs.push(e);addEventListener('error',h);
  try{for(let i=0;i<unidades.length;i++){
   const x=document.createElement('script'),n=errs.length;
   x.textContent=unidades[i]+'\n;document.currentScript.dataset.ok=1\n//# sourceURL='+nombres[i];
   document.body.append(x);
   if(!grupos&&(x.dataset.ok!=='1'||errs.length>n))throw new Error('ejecución '+nombres[i])}}
  finally{removeEventListener('error',h)}};
 let roto=false;
 const fallo=async()=>{if(roto)return;roto=true;await lleno;
  const u=bala.cloneNode(true);u.setAttribute('transform',`rotate(${e*60} 100 100) translate(100 45)`);await new Promise(r=>setTimeout(r,550));cyl.append(u);burst(AC.currentTime,.35,.04,'bandpass',1800);
  await new Promise(r=>setTimeout(r,500));await parar(1100);
  await new Promise(r=>setTimeout(r,400));tiro();ov.innerHTML='';
  await new Promise(r=>setTimeout(r,900));ov.innerHTML='<div><h1>BANG.</h1><p>No cargó. Revisá tu conexión.</p><button id="rl" style="margin-top:22px">Reintentar</button></div>';$('#rl').onclick=()=>location.reload()};
 s.onerror=fallo;
 s.onload=async()=>{
  try{
   const dec=Promise.all([document.fonts.ready,...[...document.querySelectorAll('img.L')].map(i=>i.decode?i.decode().catch(()=>{}):0)]);
   const gal=new Promise(r=>{(function k(){const im=[...document.querySelectorAll('#g .card img')];if(document.querySelector('#g .card')&&im.filter(i=>i.getBoundingClientRect().top<innerHeight).every(i=>i.complete))r();else setTimeout(k,100)})()});
   const ok=await Promise.race([Promise.all([dec,gal]).then(()=>true),new Promise(r=>setTimeout(()=>r(!!document.querySelector('#g .card')),15000))]);
   if(!ok)return s.onerror();
   await new Promise(r=>setTimeout(r,Math.max(0,1400-(performance.now()-t0))));
  }catch(e){return s.onerror()}
  // frena con la recámara vacía arriba, gatilla en seco y recién ahí entra
  await lleno;await parar(1100);
  await new Promise(r=>setTimeout(r,300));
  const t=AC.currentTime;burst(t,1.8,.035,'highpass',3000);burst(t+.012,2,.07,'bandpass',900);
  txt.style.visibility='hidden';
  await new Promise(r=>setTimeout(r,500));
  const de=document.documentElement;scrollTo(0,0);de.classList.remove('veil');
  go=false;ov.style.display='none';de.classList.remove('lock');setInterval(leaves,LEAF_EVERY)};
 cargar(PARALLAX_CONFIG.rutas.mundo,WORLD_V).then(s.onload,s.onerror)}
