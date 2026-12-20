# Brazos articulados

- **Ubicación [HECHO]:** index.html:347–411
- **Responsabilidad [HECHO]:** Tres brazos (`brazo-*`/`mano-*`/`dedo-*`) animados con Web Animations; `apunta()` busca pose sin tocar tambor ni gato; reaccionan al toque.
- **Depende de:** `$`, `P`, `LISTA`, `cat`, resize/pointerdown (l.401, 405)
- **Lo usan:** puerta
- **Estado compartido:** `busy` (local, l.352)
- **Riesgos / notas al separar:** Layout con `lvh`/orientación; muy sensible a cambios de CSS. Probar vertical y horizontal.
