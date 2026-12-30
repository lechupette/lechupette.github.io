// ---- Ruleta: botón -> gatito (gatillo) -> barril girando ----
let rot=0;const cyl=$('#rg');
function spin(extra,ms){rot+=extra;cyl.style.transition=`transform ${ms}ms cubic-bezier(.12,.6,.2,1)`;cyl.style.transform=`rotate(${rot}deg)`}
function unban(){try{localStorage.removeItem('dead')}catch(e){}location.reload()}
function dead(){$('#ov').innerHTML='<div><h1>BANG.</h1><p>No entrás. Volvé mañana.</p><button id="unban" style="margin-top:22px">Desbanear (beta)</button></div>';$('#unban').onclick=unban}
function pull(){$('#ov').classList.add('pulled');$('#cat').style.pointerEvents='none';
 const hit=Math.random()<1/6,idx=hit?0:1+Math.floor(Math.random()*5),t0=AC.currentTime+.1;
 spin(1440+(((-idx*60-rot)%360)+360)%360,3000);
 let t=0,dt=.045;while(dt<.4){burst(t0+t,.5,.03,'highpass',2500+Math.random()*1500);t+=dt;dt*=1.13}
 setTimeout(()=>{
  if(hit){tiro();try{localStorage.setItem('dead',Date.now()+864e5)}catch(e){}setTimeout(dead,700)}
  else{burst(AC.currentTime,.5,.04,'highpass',1500);setTimeout(enter,700)}
 },3300)}
$('#shot').onclick=()=>{audio();burst(AC.currentTime,.6,.05,'highpass',2000);spin(180,900);$('#shot').style.display='none';$('#cat').style.display='block'};
$('#cat').onpointerdown=pull;
