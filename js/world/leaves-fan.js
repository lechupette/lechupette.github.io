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

