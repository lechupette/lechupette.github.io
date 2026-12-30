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
