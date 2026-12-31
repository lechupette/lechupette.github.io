# Panel admin

- **Ubicación [HECHO]:** index.html:500–619 (script5), `#adm`
- **Responsabilidad [HECHO]:** Login Auth (`/auth/v1/token`), listas de peticiones/votación, aprobar/rechazar, borrar, generador de miniaturas (`hacerMini`, 6 hilos), limpieza de rechazadas. Se activa con `#admin` (`route()`).
- **Depende de:** Supabase REST/Auth/Storage con JWT; localStorage `adm`
- **Lo usan:** `enter()` (reutiliza)
- **Estado compartido:** `ADM`
- **Riesgos / notas al separar:** Depende de `SUPA` (etapa 4) para todo pedido; redeclara solo `$`. Ocupa ~11 KB que cualquier visitante descarga. Texto de usuario con `textContent` (seguro).
- **Archivos tras la etapa 3 [HECHO]:** `js/admin/admin.js` (`startAdmin`), `js/admin/route.js` (`route`, `ADM`); marcado `#adm` en `index.html`. Las líneas de «Ubicación» son las de 9b30537; ver el mapa en ARCHITECTURE.md.
