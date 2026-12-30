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

