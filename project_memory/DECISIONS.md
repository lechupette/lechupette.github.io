# Decisiones

## Confirmadas [DECISIÓN]
- D1 (2026-12-19): el backup `Parallax_BACKUP_PRE_REORGANIZATION` es un repo **privado** con el historial completo, intocable. (Privado lo eligió Claude al crearlo; el dueño puede cambiarlo.)
- D2: la reorganización se hace en la rama `reorganizacion`; nada parcial en `main`; commits pequeños; validar cada etapa.
- D3: preservar la experiencia original: no eliminar funcionalidades, no simplificar interacciones/animaciones, no cambiar detalles visuales, no borrar código por «innecesario».
- D4: no modificar tablas, funciones, políticas ni datos de Supabase durante la auditoría.
- D5: el sitio se edita a mano, sin build local (el traspaso del 16/12 lo daba por hecho; se mantiene).

- D6 (2026-12-19): el dueño aprobó el plan de PLAN_REORGANIZACION.md («OK»). Se avanza por etapas, validando cada una con `tests/` antes de seguir; las etapas marcadas de riesgo medio/alto o que cambian píxeles (7, 9) piden confirmación antes de aplicarse.

## Pendientes de aprobación [PROPUESTA]
Ver PLAN_REORGANIZACION.md. Ninguna se aplica sin aprobación explícita del dueño.
