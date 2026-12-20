# css/

Extraído de `index.html` en la etapa 1 como cambio **puramente estructural** (mismo texto, mismas reglas, mismo orden de cascada). No editar el orden: el CSS original estaba entrelazado (reglas de la puerta, del mundo y del admin mezcladas) y varias reglas dependen de venir después de otras.

Orden de carga (en `index.html`): `estilos-1.css` → `<style>` inline con la regla `#lensin{… filter:url(#lensf)}` → `estilos-2.css`.
La regla de `#lensin` queda inline a propósito: `url(#lensf)` es una referencia de fragmento al `<filter id="lensf">` del documento y no se pudo comprobar en Safari/Firefox que una hoja externa la resuelva igual. Si se confirma en esos navegadores, se puede unir en una etapa aparte.

Cache: los `<link>` llevan `?v=1`. Al editar estos archivos, subir el número (GitHub Pages cachea ~10 min).
Verificación: `python3 tests/verify_css_extraction.py` (byte a byte contra 9b30537) y `tests/characterize.py` + `tests/compare.py` (ver `tests/README.md`).
