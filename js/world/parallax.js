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

