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

