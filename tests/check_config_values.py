#!/usr/bin/env python3
"""Compara en ejecución los valores de configuración del original y del candidato.
Uso: python3 tests/check_config_values.py --a /ruta/original --b /ruta/candidato
Entra al mundo (Supabase simulado) y lee SB, KEY, WORLD_V, H, GU/TU y la URL con la que se pidió world.js."""
import argparse, json, sys
from urllib.parse import urlparse, parse_qs
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import characterize as C
from playwright.sync_api import sync_playwright

# Etapa 4: SB, KEY y H ya no son globales. URL, key y header se leen del pedido que REALMENTE sale (igual para original y candidato).
PROBE = """()=>({WORLD_V:(0,eval)('WORLD_V'),
 GU:(0,eval)("GU('x/y.png')"),TU:(0,eval)("TU('x/y.png')"),TU_gif:(0,eval)("TU('x/y.gif')"),
 world_script:[...document.scripts].map(s=>s.getAttribute('src')).filter(x=>x&&x.startsWith('world.js')),
 config_presente:typeof window.PARALLAX_CONFIG,config_congelada:window.PARALLAX_CONFIG?Object.isFrozen(PARALLAX_CONFIG):null})"""

def run(root, port):
    site = C.Site(root, port); out = {}
    with sync_playwright() as pw:
        R = C.Run(pw, '/tmp/chromium', site, Path('/tmp/t3_cfg'), 12345); R.out.mkdir(parents=True, exist_ok=True)
        reqs = []; pg = R.page(C.VIEWPORTS['escritorio']); pg.on('request', lambda r: reqs.append(r.url)); sb = []; pg.on('request', lambda r: '.supabase.co/rest/v1/rpc/random_images' in r.url and r.method == 'POST' and sb.append(r)); pg.goto(site.url); C.door_ready(pg); C.survive(pg)
        pg.wait_for_function("!document.documentElement.classList.contains('lock')", timeout=90000); pg.wait_for_timeout(1500)
        out = pg.evaluate(PROBE); out['errores'] = list(pg.errors)
        u = urlparse(sb[0].url); h = sb[0].headers
        out['SB'] = f'{u.scheme}://{u.netloc}'; out['KEY'] = h.get('apikey'); out['H'] = {k: h[k] for k in ('apikey', 'authorization') if k in h}
        # pedidos a world.js
        out['pidio_world_js'] = [p for p in site.static if p.endswith('/world.js')]
        # etapa 3: cache-buster (?v=) con el que se pidió TODO el código (world.js en el original; js/** en la etapa 3). Debe ser el mismo valor, el de WORLD_V.
        code = [u for u in reqs if urlparse(u).path.endswith('/world.js') or '/js/' in urlparse(u).path]
        out['v_usados_en_codigo'] = sorted({parse_qs(urlparse(u).query).get('v', ['(sin v)'])[0] for u in code})
        out['pedidos_codigo'] = len(code)
        out['pidio_config_js'] = [p for p in site.static if p.endswith('/config.js')]
        R.browser.close()
    site.close(); return out

ap = argparse.ArgumentParser(); ap.add_argument('--a', required=True); ap.add_argument('--b', required=True); n = ap.parse_args()
A, B = run(n.a, 8851), run(n.b, 8852)
print('original :', json.dumps(A, ensure_ascii=False)[:600]); print('candidato:', json.dumps(B, ensure_ascii=False)[:600])
IGN = {'config_presente', 'config_congelada', 'pidio_config_js', 'world_script', 'pidio_world_js', 'pedidos_codigo'}   # propios de cada esquema (config.js solo en el candidato; world.js vs js/**: la cantidad de pedidos cambia 1→21 a propósito)
diff = {k: (A[k], B[k]) for k in A if k not in IGN and A[k] != B[k]}
# Etapa 4: el cache-buster se cambió a propósito. Se admite SOLO ese cambio y con esos valores exactos.
import stage4_lib as S4
for k, par in (('WORLD_V', (S4.V_OLD, S4.V_NEW)), ('v_usados_en_codigo', ([S4.V_OLD], [S4.V_NEW]))):
    if diff.get(k) == par: del diff[k]; print(f'INFO  {k}: cambio esperado de cache-buster {par[0]} -> {par[1]}')
print('diferencias (sin contar lo propio de config.js):', diff or 'NINGUNA')
print('config.js presente y congelada en el candidato:', B['config_presente'] == 'object' and B['config_congelada'] is True, '| pedido una vez:', len(B['pidio_config_js']) == 1)
sys.exit(1 if diff else 0)
