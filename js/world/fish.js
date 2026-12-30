// ---- Carrusel de peces (pez.png) ----
// Dos círculos reales (exterior e interior), cada uno UN solo camino que vive en las dos esquinas: un cuarto de círculo abajo a la
// izquierda y otro arriba a la derecha. El pez sale por un borde y entra por el opuesto en el otro arco (portal real, con copias
// de la parte que ya está cruzando). Hay un pez en cada círculo; al clickearlo pasa al otro círculo.
// Nado: cada pez nada solo a velocidad natural (base, rad/s). Al scrollear (rueda o scroll) nada más rápido hacia el lado
// empujado (k = rad por px scrolleado, max = tope de rad/s). Si el scroll lo empuja contra su sentido, invierte su nado (el png no se espeja ni se voltea) y sigue nadando despacio hacia ese lado cuando el scroll para. flip = empuje mínimo (rad/s) para que dé la vuelta.
// r=radio exterior (fracción del alto de pantalla), in=radio interior (fracción del exterior), ms=duración del cambio de círculo.
const FISH={n:2,r:.23,in:.6,base:.35,k:.0021,max:8,flip:.5,ms:1200};
const fish=Array.from({length:FISH.n},(_,i)=>{
 const s0=i%2?-1:1,f={els:[],a:(i+.5)*Math.PI/FISH.n,c:s0,d:s0,dir:s0,t:-1e9,x:0,y:0,r:0,x0:0,y0:0,r0:0};
 for(let k=0;k<3;k++){const e=new Image();e.src=P+'pez.png';e.className='L bl fish';e.draggable=false;
  e.style.cssText='left:0;top:0;z-index:9;pointer-events:auto;cursor:pointer;display:none';
  e.onclick=ev=>{ev.stopPropagation();f.c=-f.c;f.d=-f.d;f.dir=-f.dir;f.t=performance.now();f.x0=f.x;f.y0=f.y;f.r0=f.r};
  document.body.append(e);f.els.push(e)}
 return f});
