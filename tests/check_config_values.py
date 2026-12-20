#!/usr/bin/env python3
"""Compara en ejecución los valores de configuración del original y del candidato.
Uso: python3 tests/check_config_values.py --a /ruta/original --b /ruta/candidato
Entra al mundo (Supabase simulado) y lee SB, KEY, WORLD_V, H, GU/TU y la URL con la que se pidió world.js."""
import argparse, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import characterize as C
from playwright.sync_api import sync_playwright

PROBE = """()=>({SB:(0,eval)('SB'),KEY:(0,eval)('KEY'),WORLD_V:(0,eval)('WORLD_V'),H:(0,eval)('H'),
 GU:(0,eval)("GU('x/y.png')"),TU:(0,eval)("TU('x/y.png')"),TU_gif:(0,eval)("TU('x/y.gif')"),
 world_script:[...document.scripts].map(s=>s.getAttribute('src')).filter(x=>x&&x.startsWith('world.js')),
 config_presente:typeof window.PARALLAX_CONFIG,config_congelada:window.PARALLAX_CONFIG?Object.isFrozen(PARALLAX_CONFIG):null})"""

def run(root, port):
    site = C.Site(root, port); out = {}
    with sync_playwright() as pw:
        R = C.Run(pw, '/tmp/chromium', site, Path('/tmp/t3_cfg'), 12345); R.out.mkdir(parents=True, exist_ok=True)
        pg = R.page(C.VIEWPORTS['escritorio']); pg.goto(site.url); C.door_ready(pg); C.survive(pg)
        pg.wait_for_function("!document.documentElement.classList.contains('lock')", timeout=90000); pg.wait_for_timeout(1500)
        out = pg.evaluate(PROBE); out['errores'] = list(pg.errors)
        # pedidos a world.js
        out['pidio_world_js'] = [p for p in site.static if p.endswith('/world.js')]
        out['pidio_config_js'] = [p for p in site.static if p.endswith('/config.js')]
        R.browser.close()
    site.close(); return out

ap = argparse.ArgumentParser(); ap.add_argument('--a', required=True); ap.add_argument('--b', required=True); n = ap.parse_args()
A, B = run(n.a, 8851), run(n.b, 8852)
print('original :', json.dumps(A, ensure_ascii=False)[:600]); print('candidato:', json.dumps(B, ensure_ascii=False)[:600])
IGN = {'config_presente', 'config_congelada', 'pidio_config_js'}   # solo existen en el candidato (esperado)
diff = {k: (A[k], B[k]) for k in A if k not in IGN and A[k] != B[k]}
print('diferencias (sin contar lo propio de config.js):', diff or 'NINGUNA')
print('config.js presente y congelada en el candidato:', B['config_presente'] == 'object' and B['config_congelada'] is True, '| pedido una vez:', len(B['pidio_config_js']) == 1)
sys.exit(1 if diff else 0)
