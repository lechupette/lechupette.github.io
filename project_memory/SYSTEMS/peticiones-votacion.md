# Peticiones y votación

- **Ubicación [HECHO]:** world.js:258–316
- **Responsabilidad [HECHO]:** `#qf` crea petición (`create_request` + `register_image` + POST Storage); zona «por aprobar» con `voting_images`/`vote_image`; `vid` en localStorage; refresca en `visibilitychange`.
- **Depende de:** Supabase RPC, localStorage `vid`, `<dialog>` `#qd`/`#vd`
- **Lo usan:** galería, visor
- **Estado compartido:** `VID`,`VC`,`vt`,`vbusy`
- **Riesgos / notas al separar:** El backend decide estados; el cliente solo manda. No cambiar semántica de RPC.
- **Archivos tras la etapa 3 [HECHO]:** `js/world/requests-voting.js`. Las líneas de «Ubicación» son las de 9b30537; ver el mapa en ARCHITECTURE.md.
- Etapa 4: `rpc` y la subida pasan por `SUPA` (`js/core/supa.js`).
