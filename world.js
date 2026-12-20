// ---- Capas (solo movimiento horizontal): [archivo, profundidad 0-1, css, z] ----
const LAYERS=[
 ['SKY',.29,'left:-6vw;top:0;width:112vw;height:100lvh;object-fit:cover;object-position:center top',1],
 ['linea_monte_tras_medio'+__Q.z+'.webp',.12,'left:-6%;width:112%;bottom:calc(100% - 160lvh)',2],
 ['linea_arboles_tras_medio_2'+__Q.z+'.webp',.10,'left:-6%;width:112%;bottom:calc(100% - 150lvh)',3],
 ['linea_arboles_tras_medio'+__Q.z+'.webp',.08,'left:-6%;width:112%;bottom:calc(100% - 150lvh)',3],
 ['linea_arboles_lago_medio'+__Q.z+'.webp',.06,'left:-6%;width:112%;bottom:calc(100% - 190lvh)',3],
 ['linea_arboles_medio'+__Q.z+'.webp',.05,'left:-6%;width:112%;bottom:calc(100% - 120lvh)',3],
 ['linea_arboles_frontal'+__Q.z+'.webp',.03,'left:-6%;width:112%;bottom:calc(100% - 130lvh)',3],
 ['arbolgrande_accesorio'+__Q.z+'.webp',.02,'left:-6%;bottom:calc(100% - 110lvh);height:105lvh',5],
 ['camalotes_accesorio.png',.04,'right:-2vw;bottom:calc(100% - 112lvh);width:20%',4],
 ['arbusto_accesorio'+__Q.z+'.webp',.06,'right:24%;bottom:calc(100% - 126lvh);width:55%',4],
 ['celuloide_accesorio_pared'+__Q.z+'.webp',.03,'left:-4vw;top:-5lvh;height:112lvh',4],
 ['mugre_accesorio'+__Q.z+'.webp',0,'left:0;top:0;width:100%;height:100lvh;object-fit:cover;mix-blend-mode:multiply;opacity:.5',7]
];
if(__Q.t<2)LAYERS.splice(0,LAYERS.length,...LAYERS.filter(l=>!String(l[0]).startsWith('mugre')));
const sky=Math.random()<.5?'cielo_base.jpg':'cielo_base_1'+__Q.z+'.webp';
LAYERS.forEach(([f,d,css,z],i)=>{const e=new Image();e.decoding='async';e.dataset.i=i;e.src=P+(f=='SKY'?sky:f);e.className='L bl';e.dataset.d=d;e.style.cssText=css+';z-index:'+z;e.draggable=false;if(f=='SKY'||f.startsWith('mugre'))e.dataset.keep=1;document.body.prepend(e)});


// SUN: centro del sol. x = distancia al borde izquierdo de la pantalla (en alturas de pantalla), y = altura (1 = borde superior)
// Con x=0, y=1 el centro cae justo en la esquina y se ve un cuarto de círculo.
const SUN={x:0,y:1};
let SUNMIR=null,EX=0,EY=0;   // SUNMIR: copia 2D del sol para el lente; EX/EY: desplazamiento del lente al arrastrarlo
// ---- Sol (shader WebGL) en la capa del cielo: mismo tamaño, misma profundidad de parallax, z justo encima del cielo ----
(function(){
 const FS=`precision highp float;
uniform vec2 iResolution;uniform float iTime;uniform vec2 uSun;
void mainImage(out vec4 fragColor,in vec2 fragCoord){
 vec2 uv=fragCoord/iResolution.xy;vec2 st=uv;st.x*=iResolution.x/iResolution.y;
 vec2 sunPos=uSun;
 vec2 delta=st-sunPos;float dist=length(delta);float angle=atan(delta.y,delta.x);
 vec3 colorAura=vec3(1.0,0.92,0.75);vec3 colorNuc=vec3(1.0,0.96,0.85);vec3 colorRayo=vec3(1.0,0.85,0.65);
 float core=0.12/(dist+0.12);
 float auraVal=1.0-smoothstep(0.0,0.9,dist);
 vec3 finalAura=mix(colorAura,colorNuc,auraVal)*core*auraVal;
 float spinSpeed=iTime*3.5;
 float rays1=sin(angle*10.0+spinSpeed)*0.5+0.5;
 float rays2=sin(angle*16.0-spinSpeed*0.8)*0.5+0.5;
 float rayPattern=pow(rays1*rays2,2.0);
 float rayLength=1.0-smoothstep(0.02,0.25,dist);
 float raysFinal=rayPattern*0.15*rayLength;
 vec3 finalLight=finalAura+(colorRayo*raysFinal);
 float alpha=max(max(finalLight.r,finalLight.g),finalLight.b);
 fragColor=vec4(finalLight,alpha);
}
void main(){vec4 c;mainImage(c,gl_FragCoord.xy);gl_FragColor=c;}`;
 const c=document.createElement('canvas');
 const gl=c.getContext('webgl',{alpha:true,premultipliedAlpha:true});if(!gl)return;
 const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(o));return o};
 const pr=gl.createProgram();
 gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
 gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const ap=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,2,gl.FLOAT,false,0,0);
 const uR=gl.getUniformLocation(pr,'iResolution'),uT=gl.getUniformLocation(pr,'iTime'),uS=gl.getUniformLocation(pr,'uSun');
 // mismo recuadro que el cielo (left:-6vw; width:112vw; height:100vh) => la misma profundidad .29.
 // z-index 5 y agregado al final del body: queda delante de todas las capas del paisaje (y del viñeteado), detrás de las cards
 c.className='L bl';c.dataset.d=.29;c.dataset.keep=1;
 c.style.cssText='left:-6vw;top:0;width:112vw;height:100lvh;z-index:5';
 function size(){const q=__Q.sun;c.width=Math.max(2,Math.round(innerWidth*1.12*q));c.height=Math.max(2,Math.round((c.clientHeight||innerHeight)*q));gl.viewport(0,0,c.width,c.height)}
 document.body.append(c);size();addEventListener('resize',size);
 const t0=performance.now();
 let lastD=0;
 (function draw(now){
  // el brillo del sol es lento: se redibuja ~15 veces por segundo (y se copia al lente solo entonces)
  if(now-lastD<66){requestAnimationFrame(draw);return}lastD=now||performance.now();
  // el lienzo empieza 6vw a la izquierda de la pantalla, por eso se suma ese desfase
  gl.uniform2f(uR,c.width,c.height);gl.uniform1f(uT,(performance.now()-t0)/1000);
  gl.uniform2f(uS,.06*innerWidth/innerHeight+SUN.x,SUN.y);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);
  if(SUNMIR){if(SUNMIR.width!==c.width||SUNMIR.height!==c.height){SUNMIR.width=c.width;SUNMIR.height=c.height}SUNMIR.getContext('2d').drawImage(c,0,0)}
  requestAnimationFrame(draw)})(0);
})();





// ---- Ojo de pez (lente tipo lupa con anilla metálica) ----
// El lente contiene una COPIA en vivo de la escena (paisaje, sol, viñeteado y cards) que sigue el parallax y el scroll, y se
// deforma con un filtro SVG (feDisplacementMap) normal: aumento fuerte en el centro que se comprime hacia el borde (ojo de pez).
// La anilla metálica y los brillos del cristal los dibuja un shader WebGL en el canvas #eyec.
// Click sin mover = despejar/volver el paisaje. Arrastrar = mover el lente (conserva el parallax).
(function(){if(__Q.t<2){const e=document.getElementById('eye');if(e)e.style.display='none';return}
 const D=180,S=48,A=.55,m=document.createElement('canvas');m.width=m.height=D;
 const x=m.getContext('2d'),im=x.createImageData(D,D),cl=v=>Math.max(0,Math.min(255,Math.round(v)));
 for(let j=0;j<D;j++)for(let i=0;i<D;i++){
  const px=i+.5-D/2,py=j+.5-D/2,r=Math.hypot(px,py)/(D/2),f=r<1?(A-1)*(1-r*r):0,k=(j*D+i)*4;
  im.data[k]=cl(127.5+255*px*f/S);im.data[k+1]=cl(127.5+255*py*f/S);im.data[k+2]=128;im.data[k+3]=255}
 x.putImageData(im,0,0);$('#lensmap').setAttribute('href',m.toDataURL());

 // --- contenido del lente: copias de la escena (las copias heredan data-d, así que el loop de parallax las mueve igual) ---
 const scn=$('#scn'),M=1.2,ln=$('#lens'),eye=$('#eye');
 const mk=n=>{const k=n.cloneNode(true);[k,...k.querySelectorAll('[id]')].forEach(o=>{if(o.id){o.classList.add('c-'+o.id);o.removeAttribute('id')}});return k};
 const vg=mk($('#vig'));let vgDone=false;
 [...document.querySelectorAll('.L[data-d]')].forEach(n=>{
  let k;
  if(n.tagName=='CANVAS'){if(!vgDone){scn.append(vg);vgDone=true}
   k=document.createElement('canvas');k.className=n.className;k.dataset.d=n.dataset.d;k.dataset.keep=1;k.style.cssText=n.style.cssText;SUNMIR=k}
  else k=n.cloneNode(true);
  scn.append(k)});
 if(!vgDone)scn.append(vg);
 const cm=mk($('main'));cm.style.cssText='position:absolute;left:0;top:0;z-index:6;margin:0;pointer-events:none';scn.append(cm);
 const cg=cm.querySelector('.c-g'),sync=()=>{cg.innerHTML=$('#g').innerHTML};sync();
 new MutationObserver(sync).observe($('#g'),{childList:true});
 window.updateLens=()=>{const r=ln.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  scn.style.transform=`translate(${90-M*cx}px,${90-M*cy}px) scale(${M})`;     // la escena copiada queda alineada con la real, aumentada M veces
  cm.style.width=document.documentElement.clientWidth+'px';cm.style.translate=`0 ${-scrollY}px`};

 // --- arrastrar (el parallax sigue sumándose) / click = despejar escena ---
 let dg=null;
 eye.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();
  dg={x:e.clientX,y:e.clientY,ex:EX,ey:EY,px:-(e.clientX/innerWidth-.5)*80,py:-(e.clientY/innerHeight-.5)*24,mv:0};
  eye.setPointerCapture(e.pointerId)});
 eye.addEventListener('pointermove',e=>{if(!dg)return;
  const dx=e.clientX-dg.x,dy=e.clientY-dg.y;dg.mv=Math.max(dg.mv,Math.hypot(dx,dy));
  if(dg.mv>5){eye.classList.add('dragging');
   EX=dg.ex+dx-(-(e.clientX/innerWidth-.5)*80-dg.px);EY=dg.ey+dy-(-(e.clientY/innerHeight-.5)*24-dg.py)}});   // compensa el parallax para que el lente siga al cursor
 const end=e=>{if(!dg)return;const click=dg.mv<=5&&e.type=='pointerup';dg=null;eye.classList.remove('dragging');if(click)toggleScene()};
 eye.addEventListener('pointerup',end);eye.addEventListener('pointercancel',end);

 const FS=`precision highp float;
uniform vec2 iResolution;uniform float iTime;
float hash(float n){return fract(sin(n)*43758.5453);}
vec3 env(float a){
 float s=sin(a);
 vec3 sky=mix(vec3(.78,.88,1.0),vec3(.30,.46,.80),smoothstep(0.,1.,s));
 vec3 gnd=mix(vec3(.08,.07,.06),vec3(.55,.47,.34),smoothstep(-1.,0.,s));
 vec3 c=mix(gnd,sky,smoothstep(-.12,.12,s));
 c+=vec3(1.,.96,.85)*pow(max(0.,cos(a-2.35+.35*sin(iTime*.5))),22.)*1.3;
 c+=vec3(.85,.93,1.)*pow(max(0.,cos(a+.85-.2*sin(iTime*.4))),36.)*.55;
 return c;}
void main(){
 float hs=.5*iResolution.y;
 vec2 p=(gl_FragCoord.xy-.5*iResolution)/hs;
 float r=length(p),aa=1.5/hs,ang=atan(p.y,p.x);
 const float RO=.93,RI=.80;
 vec4 res=vec4(0.);
 // sombra proyectada de la anilla
 float rs=length(p-vec2(.035,-.05));
 float sh=(1.-smoothstep(RO-.03,RO+.08,rs))*step(RO-.02,r)*.5;
 res=vec4(0.,0.,0.,sh);
 // cristal
 float gm=1.-smoothstep(RI-aa,RI+aa,r);
 float ao=smoothstep(.5,RI,r);
 vec3 gc=vec3(0.);float ga=0.;
 ga+=.38*ao*ao;                                       // borde interior oscuro
 gc+=vec3(.10,.30,.40)*ao*ao*.35;                    // fleco frío del borde
 float d1=abs(mod(ang-2.35+3.14159,6.28318)-3.14159);
 float arc=smoothstep(.07,0.,abs(r-.66))*smoothstep(.75,.05,d1);
 gc+=vec3(1.)*arc*.55;ga+=arc*.55;
 float d2=abs(mod(ang+.8+3.14159,6.28318)-3.14159);
 float arc2=smoothstep(.05,0.,abs(r-.70))*smoothstep(.5,.05,d2);
 gc+=vec3(.9,.95,1.)*arc2*.18;ga+=arc2*.18;
 float gl=smoothstep(.07,0.,length(p-vec2(-.34,.40)));
 gc+=vec3(1.)*gl*.8;ga+=gl*.8;
 float dome=(1.-r)*.06;gc+=vec3(.8,.9,1.)*dome;ga+=dome;
 ga=clamp(ga,0.,1.);gc=min(gc,vec3(ga));
 vec4 g=vec4(gc,ga)*gm;
 res=g+res*(1.-g.a);
 // anilla metálica
 float rm=smoothstep(RI-aa,RI+aa,r)*(1.-smoothstep(RO-aa,RO+aa,r));
 if(rm>0.){
  float q=clamp((r-RI)/(RO-RI),0.,1.);
  float tilt=(q-.5)*2.;
  float aref=ang+tilt*.9;
  vec3 col=env(aref);
  float h=sin(q*3.14159);
  col*=.55+.6*h;
  col*=.96+.08*hash(floor(ang*260.)+floor(q*6.));  // cepillado fino
  col*=vec3(.93,.95,1.0);
  col+=vec3(1.)*smoothstep(.10,0.,q)*.55;          // filo exterior brillante
  col*=1.-smoothstep(.85,1.,q)*.35;
  col=mix(col,col*.55,smoothstep(.15,0.,q)*.6);    // bisel interior más oscuro
  vec4 rg=vec4(clamp(col,0.,1.)*rm,rm);
  res=rg+res*(1.-rg.a);
 }
 gl_FragColor=res;}`;
 const c=$('#eyec'),q=Math.min(__Q.dpr,window.devicePixelRatio||1);c.width=c.height=Math.round(220*q);
 const gl=c.getContext('webgl',{alpha:true,premultipliedAlpha:true});if(!gl)return;
 const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(o));return o};
 const pr=gl.createProgram();
 gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
 gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const ap=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,2,gl.FLOAT,false,0,0);
 const uR=gl.getUniformLocation(pr,'iResolution'),uT=gl.getUniformLocation(pr,'iTime');
 gl.viewport(0,0,c.width,c.height);gl.uniform2f(uR,c.width,c.height);
 const t0=performance.now();
 let sk=0;(function draw(){if(__Q.t<2&&(sk^=1)){requestAnimationFrame(draw);return}gl.uniform1f(uT,(performance.now()-t0)/1000);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);requestAnimationFrame(draw)})();
})();

// ---- Carrusel de peces (pez.png) ----
// Dos círculos reales (exterior e interior), cada uno UN solo camino que vive en las dos esquinas: un cuarto de círculo abajo a la
// izquierda y otro arriba a la derecha. El pez sale por un borde y entra por el opuesto en el otro arco (portal real, con copias
// de la parte que ya está cruzando). Hay un pez en cada círculo; al clickearlo pasa al otro círculo.
// Nado: cada pez nada solo a velocidad natural (base, rad/s). Al scrollear (rueda o scroll) nada más rápido hacia el lado
// empujado (k = rad por px scrolleado, max = tope de rad/s). Si el scroll lo empuja contra su sentido, invierte su nado (el png no se espeja ni se voltea) y sigue nadando despacio hacia ese lado cuando el scroll para. flip = empuje mínimo (rad/s) para que dé la vuelta.
// r=radio exterior (fracción del alto de pantalla), in=radio interior (fracción del exterior), ms=duración del cambio de círculo.
const FISH={n:2,r:.23,in:.6,base:.35,k:.0021,max:8,flip:.5,ms:1200};
const fish=Array.from({length:FISH.n},(_,i)=>{
 const s0=i%2?-1:1,f={els:[],a:(i+.5)*Math.PI/FISH.n,c:s0,d:s0,dir:s0,t:-1e9,x:0,y:0,r:0,x0:0,y0:0,r0:0};
 for(let k=0;k<3;k++){const e=new Image();e.src=P+'pez.png';e.className='L bl fish';e.draggable=false;
  e.style.cssText='left:0;top:0;z-index:9;pointer-events:auto;cursor:pointer;display:none';
  e.onclick=ev=>{ev.stopPropagation();f.c=-f.c;f.d=-f.d;f.dir=-f.dir;f.t=performance.now();f.x0=f.x;f.y0=f.y;f.r0=f.r};
  document.body.append(e);f.els.push(e)}
 return f});
// empuje del scroll: pv (rad/s con signo, scroll hacia abajo = positivo)
let pv=0,wheelAcc=0,lastSY=scrollY,tPrev=performance.now();
addEventListener('wheel',e=>{wheelAcc+=e.deltaY*(e.deltaMode==1?16:1)},{passive:true});

// ---- Parallax horizontal (mouse + scroll). Solo el ojo se mueve en vertical ----
let mx=0,my=0;
addEventListener('mousemove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
let skl=0;(function loop(){if(__Q.t<2&&(skl^=1)){requestAnimationFrame(loop);return}const sy=scrollY,H=document.documentElement.scrollHeight-innerHeight,p=H>0?sy/H:0,o=-(mx+p-.5)+(matchMedia('(prefers-reduced-motion:reduce)').matches?0:Math.sin(performance.now()/3800)*.2),m=innerWidth*.085;
 document.querySelectorAll('.L[data-d]').forEach(el=>{const tv=`${o*el.dataset.d*m}px 0`;if(el._t!==tv){el._t=tv;el.style.translate=tv}});
 {const W2=innerWidth,H2=innerHeight,ry=-my*24-Math.min(sy*.1,H2*.3),bx=110-mx*80,by=H2/2+ry;
  EX=Math.max(60-bx,Math.min(W2-60-bx,EX));EY=Math.max(60-by,Math.min(H2-60-by,EY));   // el centro del lente no sale de la pantalla
  $('#eye').style.translate=`${-mx*80+EX}px ${ry+EY}px`;if(window.updateLens)updateLens()}
 {const W=innerWidth,H=innerHeight,R=H*FISH.r,Q=Math.PI/2,now=performance.now(),
   dt=Math.min(.05,Math.max(.001,(now-tPrev)/1000)),inp=wheelAcc||(sy-lastSY);
  tPrev=now;lastSY=sy;wheelAcc=0;
  pv+=((inp/dt)*FISH.k-pv)*Math.min(1,dt*6);pv=Math.max(-FISH.max,Math.min(FISH.max,pv));
  fish.forEach(f=>{
   const push=Math.sign(pv)*f.d;
   if(Math.abs(pv)>FISH.flip&&push!==f.dir)f.dir=push;            // el scroll lo empuja a la inversa: da la vuelta
   f.a+=(f.dir*FISH.base+f.d*pv)*dt;                               // nado natural + empuje del scroll
   const rho=f.c>0?R:R*FISH.in,w=Math.max(60,Math.min(110,R*.3))*(f.c>0?1:.85),
    ph=((f.a%(2*Q))+2*Q)%(2*Q),onA=ph<Q,                          // camino de período π: [0,π/2) arco inferior izq., [π/2,π) arco superior der.
    th=onA?ph:2*Q-ph,c=Math.cos(th),s=Math.sin(th),
    x=onA?rho*c:W-rho*c,y=onA?H-rho*s:rho*s,
    r=Math.atan2(-f.d*c,-f.d*s)-Math.PI,                          // el pez mira hacia su sentido original; el png nunca se espeja ni se voltea
    tl=[W,2*rho-H],tb=[W-2*rho,-H],k=onA?1:-1;                    // traslaciones de los portales: borde izq.<->der. y borde inf.<->sup.
   let p=[{x,y,r},{x:x+k*tl[0],y:y+k*tl[1],r},{x:x+k*tb[0],y:y+k*tb[1],r}];
   const u=Math.min(1,(now-f.t)/FISH.ms);
   if(u<1){const q=u*u*(3-2*u),m=p[0];let dr=m.r-f.r0;dr-=6.2832*Math.round(dr/6.2832);
    p=[{x:f.x0+(m.x-f.x0)*q,y:f.y0+(m.y-f.y0)*q,r:f.r0+dr*q}]}
   f.x=p[0].x;f.y=p[0].y;f.r=p[0].r;
   const e0=f.els[0],nh=e0.naturalWidth?w*e0.naturalHeight/e0.naturalWidth:w,hr=Math.hypot(w,nh)/2;
   f.els.forEach((e,k)=>{const q=p[k],vis=q&&q.x+hr>0&&q.x-hr<W&&q.y+hr>0&&q.y-hr<H;
    e.style.display=vis?'':'none';if(!vis)return;
    e.style.width=w+'px';e.style.translate=`${q.x-w/2}px ${q.y-nh/2}px`;
    e.style.rotate=q.r+'rad'})})}
 requestAnimationFrame(loop)})();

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

// ---- Visor ampliado ----
function fitLb(){const i=$('#lbi');if(!i.naturalWidth)return;
 const fs=!!document.fullscreenElement,m=fs?0:16,b=fs?0:10;
 const k=Math.min((innerWidth-2*m-b)/i.naturalWidth,(innerHeight-2*m-b-48)/i.naturalHeight);
 i.style.width=Math.floor(i.naturalWidth*k)+'px';i.style.height=Math.floor(i.naturalHeight*k)+'px'}
function openLb(src,host){const l=$('#lb'),i=$('#lbi');(host||document.body).append(l);i.style.width='';i.style.height='';i.src=src;l.classList.add('open');if(i.complete)fitLb()}
$('#lbi').onload=fitLb;addEventListener('resize',fitLb);document.addEventListener('fullscreenchange',fitLb);
$('#g').onclick=e=>{const i=e.target.closest('img');if(i)openLb(i.dataset.o||i.src)};
function closeLb(){if(document.fullscreenElement)document.exitFullscreen();$('#lb').classList.remove('open')}
$('#cl').onclick=closeLb;
$('#fs').onclick=()=>{try{document.fullscreenElement?document.exitFullscreen():$('#lb').requestFullscreen()}catch(e){}};
$('#lb').onclick=e=>{if(e.target.id=='lb')closeLb()};
addEventListener('keydown',e=>{if(e.key=='Escape'&&$('#lb').classList.contains('open')&&!document.fullscreenElement)closeLb()});

// ---- Hojas (al clickearlas suben) ----
function leaves(){const n=Math.random()<.001?100:1+Math.floor(Math.random()*[3,6,10][__Q.t]);
 for(let i=0;i<n;i++){const e=new Image();e.src=P+'hoja.png';e.className='leaf';
  e.style.cssText=`position:fixed;top:0;left:${Math.random()*100}vw;width:${12+Math.random()*34}px;z-index:9`;document.body.append(e);
  const sw=(Math.random()-.5)*160,r=Math.random()*720-360;
  e.animate([{transform:'translate(0,-60px) rotate(0)'},{transform:`translate(${sw/2}px,50vh) rotate(${r/2}deg)`,offset:.5},{transform:`translate(${sw}px,110vh) rotate(${r}deg)`}],
   {duration:8000+Math.random()*8000,delay:Math.random()*3000,fill:'both'}).onfinish=()=>e.remove();
  e.onclick=ev=>{ev.stopPropagation();const b=e.getBoundingClientRect();e.getAnimations().forEach(a=>a.cancel());
   e.style.top=b.top+'px';e.style.left=b.left+'px';e.style.pointerEvents='none';
   e.animate([{transform:'rotate(0)'},{transform:`translate(${(Math.random()-.5)*120}px,${-(b.top+150)}px) rotate(${Math.random()*540-270}deg)`}],{duration:2200,easing:'ease-in',fill:'both'}).onfinish=()=>e.remove()}}}

// ---- Ventilador (esquina inferior, aparece al llegar al final) ----
let blown=false,busy=false,ck=[],helpT;
function blow(){if(blown)return;blown=true;$('#fxt').textContent='tocá mucho el mouse muy rápido';
 document.querySelectorAll('.bl').forEach(e=>e.style.transitionDelay=Math.random()*1.2+'s');
 document.body.classList.add('blown');$('#fan').classList.add('on');fanSnd(true);
 helpT=setTimeout(()=>$('#help').classList.add('show'),30000)}
function restore(){blown=false;clearTimeout(helpT);$('#help').classList.remove('show');$('#help').textContent='ayuda';
 ck=[];showCps();document.body.classList.remove('blown')}
function calm(ms){busy=true;fanSnd(false);$('#fan').classList.remove('on');setTimeout(()=>{busy=false;restore()},ms)}
function showCps(){const n=performance.now();ck=ck.filter(x=>x>n-1000);$('#cps').textContent='CPS: '+ck.length}
addEventListener('pointerdown',()=>{ck.push(performance.now());showCps();
 if(blown&&!busy&&ck.length>=13){$('#fxt').textContent='muy bien muchas gracias no lo hagas más';calm(2800)}});
$('#help').onclick=()=>{if(busy)return;$('#help').textContent='ok';calm(1200)};
setInterval(showCps,100);
$('#fan').onclick=()=>blow();

// ---- Despejar escena: desliza las capas del paisaje (menos cielo, sol y mugre) y las vuelve a traer ----
// La disparan el botón de la lupa y un click (sin arrastrar) en el ojo de pez. Alcanza también a las copias dentro del lente.
let cleared=false;
function toggleScene(){cleared=!cleared;
 document.querySelectorAll('.L[data-d]:not([data-keep])').forEach(e=>{const i=+e.dataset.i||0;
  e.style.transitionDelay=(i*.1)+'s';
  e.style.transform=cleared?`translateX(${i%2?-130:130}vw)`:''})}


// ============ Francotirador ============
// Cadena: objeto clickeable del parallax (los camalotes) -> se levanta y deja ver unos binoculares -> click en los binoculares ->
// se despeja la escena y aparece la mira telescópica. Una silueta negra aparece quieta; hay que mantenerla en la mira 3 s seguidos,
// la mira se autoenfoca en ella y la silueta empieza a correr de lado a lado, acercándose en cada pasada. Si llega, el usuario muere
// y queda vetado 5 min (contador). El veto se anula con 14 cps en la pantalla del veto.
// SNP: focusMs=tiempo seguido en la mira, T=segundos por pasada (una por cada acercamiento), h0=alto inicial (fracción de pantalla),
// grow=cuánto crece en cada pasada, banMs=duración del veto, cps=clicks por segundo para anularlo.
// >>> INTERRUPTOR: poner true para reactivar el francotirador (hoy desactivado por estar en beta)
const SNIPER_ON=false;
const SNP={focusMs:3000,T:[2.4,2.1,1.8,1.55,1.35],h0:.14,grow:1.55,banMs:300000,cps:14};
let SN=null,PMx=innerWidth/2,PMy=innerHeight/2,banMem=0,bk=[],lifting=false;
addEventListener('pointermove',e=>{PMx=e.clientX;PMy=e.clientY});

// --- veto (se guarda en localStorage: recargar no lo saltea) ---
const banUntil=()=>{let v=banMem;try{v=Math.max(v,+localStorage.getItem('ban5')||0)}catch(e){}return v};
const setBan=u=>{banMem=u;try{localStorage.setItem('ban5',u)}catch(e){}};
const clearBan=()=>{banMem=0;try{localStorage.removeItem('ban5')}catch(e){}};
const mmss=ms=>{const t=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
function updBc(){const n=performance.now();bk=bk.filter(x=>x>n-1000);$('#bc').textContent=`${bk.length} cps / ${SNP.cps} cps`}
function showBan(){lifting=false;bk=[];$('#ban').style.display='flex';$('#bt').textContent=mmss(banUntil()-Date.now());updBc()}
function hideBan(){clearBan();$('#ban').style.display='none'}
$('#ban').addEventListener('pointerdown',()=>{if(lifting)return;bk.push(performance.now());updBc();
 $('#mouse').classList.add('hit');setTimeout(()=>$('#mouse').classList.remove('hit'),60);
 if(bk.length>=SNP.cps){lifting=true;$('#bt').textContent='VETO ANULADO';setTimeout(()=>{hideBan();lifting=false},1100)}});
setInterval(()=>{if($('#ban').style.display!='flex'||lifting)return;const r=banUntil()-Date.now();if(r<=0)hideBan();else{$('#bt').textContent=mmss(r);updBc()}},200);

// --- objeto + binoculares ocultos debajo ---
const cam=document.querySelector('body > img.L[src*="camalotes_accesorio"]');
const bn=document.createElement('div');
bn.className='L bl';bn.dataset.d=.04;bn.style.cssText='right:7vw;bottom:4vh;width:8vw;min-width:84px;z-index:4;visibility:hidden';
bn.innerHTML=`<svg viewBox="0 0 120 80" width="100%" style="display:block;filter:drop-shadow(0 3px 4px rgba(0,0,0,.6))"><defs>
<linearGradient id="bg1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a6055"/><stop offset=".5" stop-color="#2a2d29"/><stop offset="1" stop-color="#171917"/></linearGradient>
<radialGradient id="bg2" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#7fb4cc"/><stop offset=".45" stop-color="#1b3a4a"/><stop offset="1" stop-color="#060a0c"/></radialGradient></defs>
<rect x="46" y="26" width="28" height="16" rx="6" fill="#3b3e39"/><circle cx="60" cy="34" r="7" fill="#22241f" stroke="#6b6f66" stroke-width="2"/>
<rect x="9" y="12" width="38" height="58" rx="11" fill="url(#bg1)"/><rect x="73" y="12" width="38" height="58" rx="11" fill="url(#bg1)"/>
<rect x="15" y="4" width="26" height="14" rx="5" fill="#1b1d1a"/><rect x="79" y="4" width="26" height="14" rx="5" fill="#1b1d1a"/>
<circle cx="28" cy="58" r="16" fill="url(#bg2)" stroke="#767a70" stroke-width="3"/><circle cx="92" cy="58" r="16" fill="url(#bg2)" stroke="#767a70" stroke-width="3"/>
<circle cx="22" cy="52" r="3.5" fill="#fff" opacity=".6"/><circle cx="86" cy="52" r="3.5" fill="#fff" opacity=".6"/></svg>`;
if(SNIPER_ON&&cam){cam.before(bn);cam.dataset.obj=1;cam.style.transformOrigin='100% 100%'}
let revealed=false;
if(SNIPER_ON&&cam)cam.addEventListener('click',()=>{if(revealed)return;revealed=true;audio();burst(AC.currentTime,.4,.3,'lowpass',420);
 // los camalotes se levantan como una tapa (bisagra abajo a la derecha) y se desvanecen; también la copia dentro del lente
 document.querySelectorAll('img[src*="camalotes_accesorio"]').forEach(e=>e.animate(
  [{rotate:'0deg',opacity:1},{rotate:'30deg',opacity:1,offset:.6},{rotate:'42deg',opacity:0}],{duration:1200,easing:'ease-in',fill:'forwards'}));
 cam.removeAttribute('data-obj');bn.style.visibility='visible';bn.dataset.obj=1});
bn.addEventListener('click',e=>{e.stopPropagation();snStart()});

// --- silueta negra (SVG): de pie / corriendo ---
const FIG=`<svg viewBox="0 0 60 140" width="60" height="140" fill="#000" stroke="#000" stroke-linecap="round" stroke-linejoin="round"><g id="fb">
<g class="arm a1" style="transform-origin:30px 34px"><path d="M30 34L23 62L26 86" fill="none" stroke-width="6"/></g>
<g class="leg l1" style="transform-origin:30px 80px"><path d="M30 80L26 108L30 134" fill="none" stroke-width="8"/></g>
<path d="M20 28Q30 23 40 28L38 82Q30 87 22 82Z" stroke-width="2"/><rect x="27" y="21" width="6" height="9"/><circle cx="30" cy="14" r="10"/>
<g class="leg l2" style="transform-origin:30px 80px"><path d="M30 80L34 108L30 134" fill="none" stroke-width="8"/></g>
<g class="arm a2" style="transform-origin:30px 34px"><path d="M30 34L37 62L34 86" fill="none" stroke-width="6"/></g></g></svg>`;
const RET=(()=>{const d=[20,30,40,50].flatMap(v=>[[-v,0],[v,0],[0,-v],[0,v]]).map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".9"/>`).join('');
 return `<svg id="ret" viewBox="-100 -100 200 200"><g stroke="#0a0a0a" fill="none"><path d="M-100 0H-10M10 0H100M0-100V-10M0 10V100" stroke-width=".5"/><path d="M-100 0H-62M62 0H100M0-100V-62M0 62V100" stroke-width="3"/><path d="M-62 0H-48M48 0H62M0-62V-48M0 48V62" stroke-width="1.4"/></g><g fill="#0a0a0a">${d}</g>
<circle id="rp" r="14" fill="none" stroke="#b00020" stroke-width="1.2" stroke-dasharray="87.96" stroke-dashoffset="87.96" transform="rotate(-90)"/><circle r=".9" fill="#b00020"/>
<path id="rb" d="M-16-8V-16H-8M8-16H16V-8M16 8V16H8M-8 16H-16V8" stroke="#b00020" stroke-width="1.2" fill="none" opacity="0"/></svg>`})();

const thump=(g,f)=>{if(AC)burst(AC.currentTime,g,.14,'lowpass',f)};

function snStart(){
 if(!SNIPER_ON||SN||banUntil()>Date.now())return;
 audio();
 const W=innerWidth,H=innerHeight,fromLeft=Math.random()<.5,now=performance.now();
 SN={ph:'seek',prev:now,appear:now+2200,ax:W/2,ay:H/2,seen:0,k:0,dir:fromLeft?1:-1,x:fromLeft?W*.14:W*.86,h:H*SNP.h0,hT:H*SNP.h0,foot:H*.62,footT:H*.62,turn:0,
  wasCleared:cleared,stepT:0,beatT:0,lt:0};
 if(!cleared)toggleScene();                              // se despeja todo
 document.body.classList.add('sn');
 bn.style.opacity=0;bn.style.pointerEvents='none';
 const sc=document.createElement('div');sc.id='scope';sc.innerHTML=`<div id="ring"></div>${RET}<div id="hud"></div>`;
 const fg=document.createElement('div');fg.id='fig';fg.innerHTML=FIG;
 document.body.append(fg,sc);SN.sc=sc;SN.fg=fg;SN.hud=sc.querySelector('#hud');SN.rp=sc.querySelector('#rp');SN.rb=sc.querySelector('#rb');
 requestAnimationFrame(()=>sc.classList.add('on'));
 requestAnimationFrame(snLoop)}

function snLoop(now){
 const s=SN;if(!s)return;
 const W=innerWidth,H=innerHeight,dt=Math.min(.05,Math.max(.001,(now-s.prev)/1000)),R=Math.min(W,H)*.36;s.prev=now;
 const fade=Math.max(0,Math.min(1,(now-s.appear)/1200));
 // --- movimiento de la silueta ---
 if(s.ph=='run'){
  if(s.turn>0){                                          // giro: se detiene un instante y se acerca (crece y baja)
   s.turn-=dt;s.h+=(s.hT-s.h)*Math.min(1,dt*6);s.foot+=(s.footT-s.foot)*Math.min(1,dt*6);
   if(s.turn<=0)s.dir*=-1}
  else{
   const v=W*.76/SNP.T[s.k];s.x+=s.dir*v*dt;
   const lim=s.dir>0?W*.88:W*.12;
   if((s.dir>0&&s.x>=lim)||(s.dir<0&&s.x<=lim)){            // completó una pasada de lado a lado
    s.x=lim;s.k++;s.hT=H*SNP.h0*Math.pow(SNP.grow,s.k);s.footT=H*(.62+.05*s.k);
    if(s.k>=SNP.T.length){s.ph='end';s.et=now;s.hT=H*2;s.footT=H*1.05;thump(.9,120)}else s.turn=.45}
   s.stepT+=dt;if(s.stepT>.3){s.stepT=0;thump(.25+.5*Math.min(1,s.h/H),160)}}
 }
 if(s.ph=='end'){s.h+=(s.hT-s.h)*Math.min(1,dt*7);s.foot+=(s.footT-s.foot)*Math.min(1,dt*7);
  if(now-s.et>900&&!s.dying){s.dying=1;snDie();return}}
 const fcx=s.x,fcy=s.foot-s.h/2;
 // --- mira ---
 if(s.ph=='seek'){
  s.ax+=(PMx-s.ax)*Math.min(1,dt*7);s.ay+=(PMy-s.ay)*Math.min(1,dt*7);
  const d=Math.hypot(s.ax-fcx,s.ay-fcy);
  if(fade>.95&&d<R*.55)s.seen+=dt*1000;else s.seen=0;        // 3 s SEGUIDOS en la mira
  if(s.seen>=SNP.focusMs){s.ph='lock';s.lt=now;if(AC)burst(AC.currentTime,.4,.05,'highpass',3500)}
 }else{
  const k=s.ph=='lock'?5:3.2;s.ax+=(fcx-s.ax)*Math.min(1,dt*k);s.ay+=(fcy-s.ay)*Math.min(1,dt*k);   // autoenfoque: la mira sigue a la silueta
  if(s.ph=='lock'&&now-s.lt>900){s.ph='run';thump(.5,140)}
 }
 const t=now/1000,jx=Math.sin(t*1.3)*4+Math.sin(t*.37)*6,jy=Math.cos(t*1.1)*3+Math.sin(t*.5)*5;
 s.sc.style.setProperty('--sx',(s.ax+jx)+'px');s.sc.style.setProperty('--sy',(s.ay+jy)+'px');s.sc.style.setProperty('--sr',R+'px');
 // --- silueta ---
 const sc=s.h/140,blur=s.ph=='seek'?4:s.ph=='lock'?4*(1-Math.min(1,(now-s.lt)/900)):0;
 s.fg.style.translate=`${s.x-30}px ${s.foot-140}px`;s.fg.style.scale=sc;s.fg.style.opacity=fade;
 s.fg.style.filter=`blur(${(blur/sc).toFixed(2)}px)`;
 s.fg.classList.toggle('run',s.ph=='run'&&s.turn<=0);
 // --- reticula / HUD ---
 s.rp.style.strokeDashoffset=87.96*(1-Math.min(1,s.seen/SNP.focusMs));
 s.rb.style.opacity=s.ph=='seek'?0:1;
 s.hud.textContent=s.ph=='seek'?(s.seen>0?`ENFOCANDO ${(s.seen/1000).toFixed(1)} / ${(SNP.focusMs/1000).toFixed(1)} s`:'BUSCAR OBJETIVO')
  :s.ph=='lock'?'ENFOCADO':`DIST ${Math.max(1,Math.round(520*H*SNP.h0/Math.max(1,s.h)))} m`;
 if(s.ph=='run'){s.beatT+=dt;if(s.beatT>1.1-.15*s.k){s.beatT=0;thump(.5,70);setTimeout(()=>thump(.35,60),160)}}
 requestAnimationFrame(snLoop)}

function snDie(){
 const d=document.createElement('div');d.id='sd';d.textContent='TE ALCANZÓ';document.body.append(d);
 if(AC){burst(AC.currentTime,1,.9,'highpass',900);burst(AC.currentTime,1,1.2,'lowpass',200)}
 setTimeout(()=>{
  const s=SN;SN=null;s.sc.remove();s.fg.remove();document.body.classList.remove('sn');
  if(!s.wasCleared)toggleScene();
  bn.style.opacity='';bn.style.pointerEvents='';
  setBan(Date.now()+SNP.banMs);showBan();d.remove()},1800)}

if(SNIPER_ON&&banUntil()>Date.now())showBan();


// ---- Baldosas a la deriva: delante del paisaje (z<=5), detrás de la galería (main, z6). Solo usan imágenes ya aprobadas (las de #g) ----
(function(){
 const cv=document.createElement('canvas');cv.id='car';cv.className='bl';document.body.insertBefore(cv,document.querySelector('body>main'));
 let S=__Q.S,RS=1;const g=cv.getContext('2d'),RM=matchMedia('(prefers-reduced-motion:reduce)').matches,LB=document.getElementById('lb');
 const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],mkc=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const dims=asp=>asp>=1?[S,Math.round(S/asp)]:[Math.round(S*asp),S];
 // marco plateado FINO, del tamaño exacto de cada imagen: bandas angulares irregulares (degradado cónico) + veta cepillada + bisel
 const GR=[[0,'#f4f4f4'],[.08,'#9b9b9b'],[.19,'#e9e9e9'],[.31,'#6d6d6d'],[.42,'#d4d4d4'],[.53,'#8d8d8d'],[.66,'#fafafa'],[.78,'#7a7a7a'],[.9,'#cfcfcf'],[1,'#f4f4f4']];
 function frame(inner){const F=Math.max(1,Math.round(S/105)),w=inner.width+2*F,h=inner.height+2*F,c=mkc(w,h),x=c.getContext('2d');
  const gr=x.createConicGradient?x.createConicGradient(rnd(0,6.28),w/2,h/2):x.createLinearGradient(0,0,w,h);
  GR.forEach(([o,k])=>gr.addColorStop(o,k));x.fillStyle=gr;x.fillRect(0,0,w,h);
  for(let i=0;i<(w+h)*.6;i++){x.fillStyle=Math.random()<.5?'rgba(255,255,255,.14)':'rgba(0,0,0,.1)';x.fillRect(0,rnd(0,h),w,.8);x.fillRect(rnd(0,w),0,.8,h)}
  x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=1;x.strokeRect(.5,.5,w-1,h-1);
  x.drawImage(inner,F,F);x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=1;x.strokeRect(F-.5,F-.5,inner.width+1,inner.height+1);return c}
 // distorsiones SUAVES con parámetros al azar en cada aparición: la imagen siempre tiene que entenderse
 const hs=n=>{const q=Math.sin(n*127.1)*43758.5453;return q-Math.floor(q)},sg=()=>Math.random()<.5?-1:1;
 const WARPS=[
  ()=>(u,v)=>[u,v],
  ()=>{const A=rnd(.01,.022),f=rnd(7,13),p=rnd(0,6.3);return(u,v)=>[u+Math.sin(v*f+p)*A,v+Math.sin(u*f*.9+p)*A]},                                  // onda
  ()=>{const A=rnd(.008,.018),f=rnd(35,60);return(u,v)=>{const r=Math.hypot(u-.5,v-.5)||1e-3,k=Math.sin(r*f)*A/r;return[u+(u-.5)*k,v+(v-.5)*k]}},    // agua
  ()=>{const c=rnd(.3,.75)*sg();return(u,v)=>{const r=Math.hypot(u-.5,v-.5),a=Math.atan2(v-.5,u-.5)+r*c;return[.5+Math.cos(a)*r,.5+Math.sin(a)*r]}},   // giro suave
  ()=>{const k=rnd(.25,.5)*sg();return(u,v)=>{const q=1+k*((u-.5)**2+(v-.5)**2)*2;return[.5+(u-.5)*q,.5+(v-.5)*q]}},                                 // lente
  ()=>{const n=Math.floor(rnd(14,30)),A=rnd(.02,.045),sd=rnd(0,99);return(u,v)=>[u+(hs(Math.floor(v*n)+sd)-.5)*A,v]},                                // tiras (glitch)
  ()=>{const A=rnd(.05,.1),p=rnd(0,6);return(u,v)=>[u,v-(Math.sin(u*6+p)*.5+.5)*A*v]},                                                                // derretido leve
  ()=>{const z=rnd(1.15,1.4),cx=rnd(.35,.65),cy=rnd(.35,.65);return(u,v)=>[cx+(u-cx)/z,cy+(v-cy)/z]},                                                 // acercamiento
  ()=>{const k=rnd(.08,.16)*sg();return(u,v)=>[u+(v-.5)*k,v]}];                                                                                       // inclinado
 const lum=(R,G,B)=>.299*R+.587*G+.114*B,DUO=[[[10,22,48],[250,236,200]],[[60,6,20],[255,214,206]],[[8,40,34],[238,240,170]],[[30,10,60],[255,190,120]]];
 const COLS=[()=>null,()=>null,
  ()=>{const a=rnd(.9,5.2),c=Math.cos(a),s=Math.sin(a);return(R,G,B)=>[(.213+c*.787-s*.213)*R+(.715-c*.715-s*.715)*G+(.072-c*.072+s*.928)*B,(.213-c*.213+s*.143)*R+(.715+c*.285+s*.14)*G+(.072-c*.072-s*.283)*B,(.213-c*.213-s*.787)*R+(.715-c*.715+s*.715)*G+(.072+c*.928+s*.072)*B]},   // giro de tono
  ()=>(R,G,B)=>[.393*R+.769*G+.189*B,.349*R+.686*G+.168*B,.272*R+.534*G+.131*B],                                                                      // sepia
  ()=>(R,G,B)=>{const l=lum(R,G,B);return[l*.7+R*.15,l*.95+G*.1,l*1.1+B*.2]},                                                                          // cianotipo
  ()=>(R,G,B)=>{const l=lum(R,G,B);return[l+(R-l)*1.7,l+(G-l)*1.7,l+(B-l)*1.7]},                                                                       // vívido
  ()=>(R,G,B)=>[R*.8+48,G*.8+38,B*.8+28],                                                                                                              // película vintage
  ()=>{const [d,l]=pick(DUO);return(R,G,B)=>{const t=lum(R,G,B)/255;return[R*.3+(d[0]+(l[0]-d[0])*t)*.7,G*.3+(d[1]+(l[1]-d[1])*t)*.7,B*.3+(d[2]+(l[2]-d[2])*t)*.7]}}];   // dos tonos mezclado
 function* distort(img,done){
  const [w,h]=dims(Math.min(2,Math.max(.5,img.naturalWidth/img.naturalHeight))),s=mkc(w,h),sx=s.getContext('2d'),r=Math.max(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*r,ih=img.naturalHeight*r;
  sx.drawImage(img,(w-iw)/2,(h-ih)/2,iw,ih);yield;
  const sd=sx.getImageData(0,0,w,h).data,o=mkc(w,h),og=o.getContext('2d'),od=og.createImageData(w,h),W=pick(WARPS)(),CF=pick(COLS)(),SP=Math.random()<.2?rnd(.006,.014):0,FX=pick(['none','none','vig','grain','leak']);
  const m=t=>{t=Math.abs(t)%2;return t>1?2-t:t},at=(u,v,c)=>sd[(Math.min(h-1,m(v)*h|0)*w+Math.min(w-1,m(u)*w|0))*4+c];
  for(let j=0;j<h;j++){for(let i=0;i<w;i++){
   const [a,b]=W(i/w,j/h),p=(j*w+i)*4;let R=at(a+SP,b,0),G=at(a,b,1),B=at(a-SP,b,2);
   if(CF)[R,G,B]=CF(R,G,B);
   od.data[p]=R;od.data[p+1]=G;od.data[p+2]=B;od.data[p+3]=255}if(j%32==31)yield}
  og.putImageData(od,0,0);
  if(FX=='vig'){const q=og.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,Math.max(w,h)*.75);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,0,0,.45)');og.fillStyle=q;og.fillRect(0,0,w,h)}
  if(FX=='grain')for(let k=0;k<w*h/18;k++){og.fillStyle=Math.random()<.5?'rgba(255,255,255,.09)':'rgba(0,0,0,.09)';og.fillRect(rnd(0,w),rnd(0,h),1.2,1.2)}
  if(FX=='leak'){const q=og.createLinearGradient(rnd(0,w),0,rnd(0,w),h);q.addColorStop(0,'rgba(255,150,70,.32)');q.addColorStop(.5,'rgba(255,150,70,0)');og.globalCompositeOperation='screen';og.fillStyle=q;og.fillRect(0,0,w,h);og.globalCompositeOperation='source-over'}
  done(frame(o))}
 // cola: una tanda de ~32 filas cada 35 ms, para no congelar la página
 const Q=[],srcs=[],ready=[];let fresh=[],busy=false,inflight=0,fails=0;
 function pump(){if(busy||!Q.length)return;busy=true;setTimeout(()=>{try{if(Q[0].next().done)Q.shift()}catch(e){const d=Q.shift();d.err&&d.err();console.warn('baldosas:',e.name)}busy=false;pump()},35)}
 const job=(gn,hi)=>{hi?Q.unshift(gn):Q.push(gn);pump()};
 function load(src,cb,hi){const i=new Image();i.crossOrigin='anonymous';i.onload=()=>cb(i,hi);i.src=src}
 new MutationObserver(()=>{const l=[...document.querySelectorAll('#g img')].sort(()=>Math.random()-.5).slice(0,__Q.t<2?5:10);
  srcs.length=0;l.forEach(i=>load(i.currentSrc||i.src,im=>srcs.push(im)))}).observe(document.getElementById('g'),{childList:true});
 // al abrir una imagen de la galería se prepara su baldosa con prioridad
 const viewed=[];
 document.getElementById('g').addEventListener('click',e=>{const i=e.target.closest('.card img');if(i)load(i.currentSrc||i.src,im=>{viewed.push(im);if(viewed.length>6)viewed.shift();job(distort(im,t=>fresh.push({c:t})),true)},true)});
 // reposición: mantiene unas pocas baldosas listas, cada una con una distorsión nueva al azar
 function refill(){S=__Q.S;if(__Q.lanes>=2&&fails<6&&srcs.length&&ready.length+inflight<6&&Q.length<2){inflight++;const gn=distort(pick(srcs),t=>{ready.push(t);inflight--});gn.err=()=>{inflight--;fails++};job(gn)}}
 // Doblez 3D leve: la imagen no rota en el plano; se dibuja en tiras que se achican hacia donde apunta (perspectiva) y crecen hacia atrás
 function tilted(x,c,w,h,axis,dir,tilt){
  const hor=axis=='x',L=hor?w:h,n=__Q.t>=2?Math.max(14,Math.min(60,Math.round(L/6))):Math.max(10,Math.min(28,Math.round(L/12))),cw=c.width,ch=c.height,cf=1-.5*tilt,sc=[];let sum=0;
  for(let i=0;i<n;i++){const u=(i+.5)/n,v=dir>0?u-.5:.5-u,q=1-tilt*v;sc.push(q);sum+=q}
  let pos=-L*cf/2;
  for(let i=0;i<n;i++){const q=sc[i],dl=q*L*cf/sum;
   if(hor)x.drawImage(c,i*cw/n,0,cw/n,ch,pos,-h*q/2,dl+.8,h*q);else x.drawImage(c,0,i*ch/n,cw,ch/n,-w*q/2,pos,w*q,dl+.8);pos+=dl}}
 // Dos carriles: "abiertos" y "solos". Modo horizontal: abiertos →, solos ←. A veces modo vertical: uno sube y el otro baja, por los márgenes laterales.
 // Tamaños relativos a la pantalla, pocas baldosas a la vez y arranque vacío, para no colmar el fondo.
 const items=[];let drawn=false,skc=0,W=0,H=0,mode='h',vdir=-1,lane={a:.2,v:.8},nextY=performance.now()+rnd(35e3,60e3),nextA=performance.now()+4e3,nextV=performance.now()+rnd(25e3,40e3),t0=performance.now();
 function pickLanes(){
  if(mode=='h'){const top=Math.random()<.5;lane={a:top?rnd(.1,.32):rnd(.68,.9),v:top?rnd(.68,.9):rnd(.1,.32)}}
  else{const gr=document.getElementById('g').getBoundingClientRect(),m=gr.left>70&&W-gr.right>70,xl=m?gr.left/2:W*.12,xr=m?(W+gr.right)/2:W*.88,sw=Math.random()<.5;vdir=Math.random()<.5?-1:1;lane={a:(sw?xl:xr)/W,v:(sw?xr:xl)/W}}}
 pickLanes();
 const ext=o=>o.axis=='x'?W:H,size=o=>o.axis=='x'?o.w:o.h;
 function place(c,kind){const asp=c.width/c.height,L=Math.max(120,Math.min(W,H)*rnd(.3,.44)),w=asp>=1?L:L*asp,h=asp>=1?L/asp:L,vm=mode=='v',dir=vm?(kind=='v'?vdir:-vdir):(kind=='v'?1:-1),f=kind=='v'?lane.v:lane.a;
  const o={c,w,h,dir,kind,axis:vm?'y':'x',trav:0,sp:(kind=='v'?rnd(34,52):rnd(24,42))*rnd(.9,1.12),tilt:rnd(.14,.26),ph:rnd(0,6.3),a:0,age:0};
  if(vm){o.x=W*f+rnd(-.03,.03)*W;o.y=dir>0?-h/2-4:H+h/2+4}else{o.y=H*f+rnd(-.04,.04)*H;o.x=dir>0?-w/2-4:W+w/2+4}
  items.push(o)}
 (function frame(t){requestAnimationFrame(frame);
  if(__Q.t<2&&(skc^=1))return;
  const dt=Math.min(.05,(t-t0)/1000);t0=t;
  if(W!=innerWidth||H!=innerHeight||RS!=__Q.rs){W=innerWidth;H=innerHeight;RS=__Q.rs;cv.width=Math.round(W*RS);cv.height=Math.round(H*RS)}
  if(t>nextY){mode=Math.random()<.4?'v':'h';pickLanes();nextY=t+rnd(35e3,60e3)}
  const amb=items.filter(o=>o.kind=='a'),car=items.filter(o=>o.kind=='v');
  // solos: máximo 2 (1 en pantallas angostas); el anterior ya tiene que haber avanzado bastante
  if(H&&__Q.lanes>=2&&ready.length&&t>nextA){const l=amb[amb.length-1];if(!l||l.trav>size(l)*rnd(1.6,2.6)+ext(l)*.12){place(ready.shift(),'a');nextA=t+rnd(5e3,12e3)}}
  // abiertos: de a uno por vez en la entrada; de vez en cuando vuelve a pasar uno ya visto, con otra distorsión
  if(!__Q.lanes)fresh.length=0;
  if(fresh.length&&H){const l=car[car.length-1];if(!l||l.trav>size(l)*1.1+ext(l)*.04)place(fresh.shift().c,'v')}
  if(H&&viewed.length&&__Q.lanes&&t>nextV){nextV=t+rnd(25e3,45e3);if(!fresh.length)job(distort(pick(viewed),tt=>fresh.push({c:tt})))}
  refill();const had=drawn;drawn=items.length>0;if(had||drawn){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.setTransform(RS,0,0,RS,0,0)}
  for(let k=items.length-1;k>=0;k--){const o=items[k];o.age+=dt;
   if(!RM){const d=o.sp*dt;o.trav+=d;if(o.axis=='x')o.x+=o.dir*d;else o.y+=o.dir*d}
   o.a=Math.min(1,o.a+dt*.5);
   const gone=o.axis=='x'?(o.dir>0?o.x-o.w/2>W:o.x+o.w/2<0):(o.dir>0?o.y-o.h/2>H:o.y+o.h/2<0);
   if(gone||o.age>(RM?30:400)){items.splice(k,1);continue}
   g.save();g.globalAlpha=.9*o.a;g.translate(o.x,o.y);tilted(g,o.c,o.w,o.h,o.axis,o.dir,o.tilt*(1+.35*Math.sin(o.age*.6+o.ph)));g.restore()}
 })(t0);
 if(window.__CARTEST){__CARTEST.distort=distort;__CARTEST.items=items;__CARTEST.tilted=tilted;__CARTEST.setMode=m=>{mode=m;pickLanes()}}
})();

