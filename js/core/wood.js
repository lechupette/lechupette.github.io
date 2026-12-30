// ---- Marco de madera roja: una textura 96x96 (veta en el sentido de cada lado, ingletes a 45°, bisel) usada con border-image ----
(function(){
 const N=96,fw=12,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),rnd=(a,b)=>a+Math.random()*(b-a);
 function side(pts,horiz,lit){
  x.save();x.beginPath();pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.clip();
  x.fillStyle='#b4001c';x.fillRect(0,0,N,N);
  for(let k=0;k<150;k++){                                   // veta: líneas finas con leve ondulación, claras y oscuras
   const p=rnd(0,N),ph=rnd(0,6.28),f=rnd(.04,.12),am=rnd(.2,1.1),dark=Math.random()<.6;
   x.strokeStyle=dark?`rgba(34,0,6,${rnd(.28,.75)})`:`rgba(206,92,58,${rnd(.22,.6)})`;x.lineWidth=rnd(.5,1.9);x.beginPath();
   for(let t=-2;t<=N+2;t+=4){const o=Math.sin(t*f+ph)*am,X=horiz?t:p+o,Y=horiz?p+o:t;t==-2?x.moveTo(X,Y):x.lineTo(X,Y)}x.stroke()}
  for(let k=0;k<7;k++){const p=rnd(0,N),dk=Math.random()<.5;x.strokeStyle=dk?'rgba(50,0,8,.2)':'rgba(220,110,70,.18)';x.lineWidth=rnd(2,4.5);x.beginPath();
   for(let t=-2;t<=N+2;t+=6){const o=Math.sin(t*.03+p)*1.6;horiz?(t==-2?x.moveTo(t,p+o):x.lineTo(t,p+o)):(t==-2?x.moveTo(p+o,t):x.lineTo(p+o,t))}x.stroke()}   // vetas anchas
  for(let k=0;k<20;k++){x.fillStyle=`rgba(30,0,4,${rnd(.12,.3)})`;horiz?x.fillRect(rnd(0,N),rnd(0,N),rnd(2,7),.8):x.fillRect(rnd(0,N),rnd(0,N),.8,rnd(2,7))}   // poros
  x.fillStyle=lit>0?`rgba(255,175,150,${lit})`:`rgba(0,0,0,${-lit})`;x.fillRect(0,0,N,N);x.restore()}
 side([[0,0],[N,0],[N-fw,fw],[fw,fw]],true,.16);          // arriba (más iluminado)
 side([[0,0],[fw,fw],[fw,N-fw],[0,N]],false,.08);         // izquierda
 side([[N,0],[N,N],[N-fw,N-fw],[N-fw,fw]],false,-.16);    // derecha
 side([[fw,N-fw],[N-fw,N-fw],[N,N],[0,N]],true,-.26);     // abajo (más sombra)
 x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=1;x.beginPath();                                  // ingletes
 [[0,0,fw,fw],[N,0,N-fw,fw],[0,N,fw,N-fw],[N,N,N-fw,N-fw]].forEach(([a,b,d,e])=>{x.moveTo(a,b);x.lineTo(d,e)});x.stroke();
 x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=1.5;x.strokeRect(fw-.75,fw-.75,N-2*fw+1.5,N-2*fw+1.5);   // canto interior
 x.strokeStyle='rgba(255,190,170,.35)';x.lineWidth=1;x.strokeRect(.5,.5,N-1,N-1);                    // brillo exterior
 document.documentElement.style.setProperty('--wood','url('+c.toDataURL()+')');
 {const g=document.createElement('canvas');g.width=256;g.height=96;const y=g.getContext('2d');y.fillStyle='#d80a20';y.fillRect(0,0,256,96);
  for(let k=0;k<70;k++){const p=rnd(0,96),ph=rnd(0,6.28),d=Math.random()<.65;y.strokeStyle=d?`rgba(70,0,6,${rnd(.45,.9)})`:`rgba(255,110,50,${rnd(.35,.75)})`;y.lineWidth=rnd(1.2,4);y.beginPath();
   for(let t=0;t<=256;t+=8){const Y=p+Math.sin(t*.049+ph)*2.2;t?y.lineTo(t,Y):y.moveTo(t,Y)}y.stroke()}
  document.documentElement.style.setProperty('--veta','url('+g.toDataURL()+')')}
})();
