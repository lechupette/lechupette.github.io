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

