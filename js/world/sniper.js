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


