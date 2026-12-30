// ---- Despejar escena: desliza las capas del paisaje (menos cielo, sol y mugre) y las vuelve a traer ----
// La disparan el botón de la lupa y un click (sin arrastrar) en el ojo de pez. Alcanza también a las copias dentro del lente.
let cleared=false;
function toggleScene(){cleared=!cleared;
 document.querySelectorAll('.L[data-d]:not([data-keep])').forEach(e=>{const i=+e.dataset.i||0;
  e.style.transitionDelay=(i*.1)+'s';
  e.style.transform=cleared?`translateX(${i%2?-130:130}vw)`:''})}


