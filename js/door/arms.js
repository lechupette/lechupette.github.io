// ---- Todo junto: la pantalla inicial recién se muestra cuando fuentes, botón, marco, gato y brazos están listos ----
const LISTA=(()=>{const fuentes=Promise.all([document.fonts.load("400 20px 'Noto Serif'"),document.fonts.load("700 20px 'Noto Serif'")]).catch(()=>0);
 const imgs=[...document.querySelectorAll('#shot img,#cat,.br img')].map(i=>i.decode().catch(()=>0));
 const todo=Promise.all([fuentes,document.fonts.ready,...imgs]).then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 return Promise.race([todo,new Promise(r=>setTimeout(r,6000))])})();
LISTA.then(()=>{$('#shot').classList.add('listo');$('#ov').classList.add('ready')});
// ---- Los brazos apuntan al gato, sin tocar al tambor ni al gato y sin dejar cortes a la vista ----
{const cat=$('#cat'),rad=Math.PI/180,ovl=$('#ov');
 // tip: punta del dedo (fracción de la imagen); dedo: ángulo natural del dedo; ar: alto/ancho
 const B={izq:{tip:[.997,.942],dedo:33,eje:20,largo:1.06},der:{tip:[.004,.940],dedo:155,eje:162,largo:1.06},abajo:{tip:[.760,.005],dedo:-83,eje:-48,largo:.87}};
 for(const k in B)B[k].ar=+$('#br-'+k).dataset.ar;
 const ST={},mask={},busy={};
 const armar=()=>{for(const k in B){const br=$('#br-'+k),cv=document.createElement('canvas'),w=cv.width=120,hh=cv.height=Math.round(120*B[k].ar),x=cv.getContext('2d');
   for(const im of br.querySelectorAll('img'))x.drawImage(im,0,0,w,hh);mask[k]=x.getImageData(0,0,w,hh)}};
 // puntos opacos del brazo en pantalla para una pose, y puntos del borde recto de la foto (el corte)
 const pose=(k,P)=>{const a=B[k],m=mask[k],w=P.w,hh=w*a.ar,ox=a.tip[0]*w,oy=a.tip[1]*hh,c=Math.cos(P.gi*rad),s=Math.sin(P.gi*rad),pts=[],cut=[];
  const put=(i,j,arr)=>{const lx=(i+.5)/m.width*w-ox,ly=(j+.5)/m.height*hh-oy;arr.push(P.tx+lx*c-ly*s,P.ty+lx*s+ly*c)};
  for(let j=0;j<m.height;j+=3)for(let i=0;i<m.width;i+=3)if(m.data[(j*m.width+i)*4+3]>100)put(i,j,pts);
  const op=(i,j)=>m.data[(j*m.width+i)*4+3]>100;
  for(let t=0;t<Math.max(m.width,m.height);t+=2){
   if(k==='izq'){if(t<m.height&&(op(0,t)||op(1,t)))put(0,t,cut);if(t<m.width&&(op(t,0)||op(t,1)))put(t,0,cut)}
   else if(k==='der'){if(t<m.height&&(op(m.width-1,t)||op(m.width-2,t)))put(m.width-1,t,cut);if(t<m.width&&(op(t,0)||op(t,1)))put(t,0,cut)}
   else if(t<m.width&&(op(t,m.height-1)||op(t,m.height-2)))put(t,m.height-1,cut)}
  return {pts,cut}};
 const prueba=(k,P,env,goal)=>{const {pts,cut}=pose(k,P),W=innerWidth,H=innerHeight;let bad=0,vis=0,x,y;
  for(let q=0;q<pts.length;q+=2){x=pts[q];y=pts[q+1];if(x>0&&x<W&&y>0&&y<H)vis++;
   if(Math.hypot(x-env.cx0,y-env.cy0)<env.rc||(x>env.l&&x<env.r&&y>env.t&&y<env.b)||(env.obs&&env.obs.has((x>>3)+','+(y>>3))))bad++}
  let oc=0;for(let q=0;q<cut.length;q+=2)if(cut[q]>-1&&cut[q]<W+1&&cut[q+1]>-1&&cut[q+1]<H+1)oc++;
  return {c:(bad+oc)*30+(vis<pts.length/2*.28?5e3:0)+(1-vis/(pts.length/2||1))*300+Math.abs(P.w-goal)*.3,pts,P}};
 const apunta=()=>{const g=cat.offsetWidth;if(!g||!mask.izq)return;
  const r=cat.getBoundingClientRect(),ch=cat.offsetHeight,cx=r.left+r.width/2,cy=r.bottom-ch/2,cs=$('#rg').closest('svg').getBoundingClientRect(),m6=g*.06;
  const env={cx0:cs.left+cs.width/2,cy0:cs.top+cs.height/2,rc:Math.min(cs.width,cs.height)/2*.98+4,l:cx-g/2-m6,r:cx+g/2+m6,t:cy-ch/2-m6,b:cy+ch/2+m6+g};
  const dist=(tx,ty,ang)=>{const c=Math.cos(ang),s=Math.sin(ang);return Math.min(c>.05?tx/c:c<-.05?(tx-innerWidth)/c:1e9,s>.05?ty/s:s<-.05?(ty-innerHeight)/s:1e9)};
  let hb=null;
  for(const gi of [80,88,96,104,112,120])for(const d of [.62,.8,1,1.3,1.7,2.1]){const f=(B.abajo.dedo+gi)*rad,tx=cx-Math.cos(f)*g*d,ty=cy-Math.sin(f)*g*d;if(tx<0)continue;
   for(const ws of [1,1.25,1.6]){const w=Math.max(g*.9,tx*1.65*ws),X=prueba('abajo',{tx,ty,gi,w},env,g*1.3);X.c+=Math.max(0,ty-(cy-g*.08))*4+Math.max(0,(cy-g*.6)-ty)*4;if(!hb||X.c<hb.c)hb=X}}
  const obs=new Set();for(let q=0;q<hb.pts.length;q+=2)for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)obs.add(((hb.pts[q]>>3)+u)+','+((hb.pts[q+1]>>3)+v));
  env.obs=obs;
  const lado=k=>{const L=k==='izq',a=B[k];let best=null;
   for(const th of [8,14,20,26,32,38,44,50,56,62,68])for(const d of [.62,.75,.9,1.1,1.35,1.7]){
    const ang=L?th:180-th,tx=cx-Math.cos(ang*rad)*g*d,ty=cy-Math.sin(ang*rad)*g*d;if(tx<0||ty<0||tx>innerWidth)continue;
    const gi=ang-a.dedo,n=dist(tx,ty,(a.eje+gi)*rad)*1.35/a.largo;
    for(const ws of [1,1.3,1.7]){const X=prueba(k,{tx,ty,gi,w:Math.max(g*1.0,n*ws)},env,g*1.9);if(!best||X.c<best.c)best=X}}
   return best};
  const best={I:lado('izq'),D:lado('der')};
  const fin={izq:best.I.P,der:best.D.P,abajo:hb.P};
  for(const k in B){const P=fin[k],ap=$('#ap-'+k),hh=P.w*B[k].ar;ST[k]={f:B[k].dedo+P.gi,g,gi:P.gi};
   ovl.classList.add('apuntado');Object.assign(ap.style,{width:P.w+'px',left:P.tx-B[k].tip[0]*P.w+'px',top:P.ty-B[k].tip[1]*hh+'px',transformOrigin:B[k].tip[0]*100+'% '+B[k].tip[1]*100+'%',transform:`rotate(${P.gi}deg)`})}};
 // tocar un brazo: señala al gato de arriba a abajo, se queja y vuelve a apuntar
 const toca=(k,px,py)=>{const s=ST[k],m=mask[k];if(!s||!m)return 0;const ap=$('#ap-'+k),a=B[k],w=ap.offsetWidth,hh=ap.offsetHeight,ox=a.tip[0]*w,oy=a.tip[1]*hh,t=-s.gi*rad,
   dx=px-parseFloat(ap.style.left)-ox,dy=py-parseFloat(ap.style.top)-oy,lx=ox+dx*Math.cos(t)-dy*Math.sin(t),ly=oy+dx*Math.sin(t)+dy*Math.cos(t);
   const ix=Math.round(lx/w*m.width),iy=Math.round(ly/hh*m.height);
   for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const X=ix+i,Y=iy+j;if(X>=0&&Y>=0&&X<m.width&&Y<m.height&&m.data[(Y*m.width+X)*4+3]>60)return 1}return 0};
 const reaccion=async k=>{busy[k]=1;const s=ST[k],ap=$('#ap-'+k),br=ap.firstElementChild,mano=br.querySelector('.mano'),v=[Math.cos(s.f*rad)*s.g*.14,Math.sin(s.f*rad)*s.g*.14],T=(el,kf,ms,o={})=>el.animate(kf,{duration:ms,easing:'ease-in-out',...o}).finished;
  const jab=ms=>T(ap,[{translate:'0 0'},{translate:v[0]+'px '+v[1]+'px'},{translate:'0 0'}],ms,{iterations:3});
  try{await jab(900);
   await Promise.all([T(ap,[{translate:'0 0'},{translate:-v[0]*.7+'px '+-v[1]*.7+'px'},{translate:'0 0'}],1000),
    T(br,[{rotate:'0deg'},{rotate:'-5deg'},{rotate:'5deg'},{rotate:'-4deg'},{rotate:'4deg'},{rotate:'0deg'}],1000),
    T(mano,[{rotate:'0deg'},{rotate:'14deg'},{rotate:'-14deg'},{rotate:'11deg'},{rotate:'-11deg'},{rotate:'0deg'}],1000)]);
   await jab(600)}catch(e){}busy[k]=0};
 addEventListener('pointerdown',e=>{if(!ovl.classList.contains('cat-on')||ovl.classList.contains('pulled'))return;
  for(const k in B)if(!busy[k]&&toca(k,e.clientX,e.clientY)){e.preventDefault();reaccion(k);return}},true);
 // los brazos aparecen juntos, recién cuando están decodificados y ubicados
 LISTA.then(()=>{armar();apunta();ovl.classList.add('armas')});
 new ResizeObserver(apunta).observe(cat);addEventListener('resize',apunta)}


