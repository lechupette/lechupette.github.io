#!/usr/bin/env python3
"""Etapa 4: carga del cliente compartido, y medición de la convivencia con un index.html de la etapa 3. Supabase SIMULADO.
Uso: python3 tests/check_stage4_loading.py --cand <rama> --stage3 <árbol ddb13c2>
Las líneas MEDIDO describen un LÍMITE conocido (no son requisitos): la etapa 3 nunca debe publicarse sola antes que la 4.
"""
import argparse, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import characterize as C
import check_stage3_loading as L
import check_stage3_compat as K
from playwright.sync_api import sync_playwright
check = L.check

def entrar(cx):
    pg = cx.pg; C.door_ready(pg); C.survive(pg); pg.wait_for_function("!document.documentElement.classList.contains('lock')", timeout=90000); pg.wait_for_timeout(1500)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--cand', required=True); ap.add_argument('--stage3', required=True); a = ap.parse_args()
    with sync_playwright() as pw:
        cx = L.Ctx(pw, a.cand, 9500); pg = cx.pg
        pg.goto(cx.site.url); entrar(cx); s = cx.site.static; js = [p for p in s if p.startswith('/js/')]
        check('una_vez', 'supa.js se pide una sola vez, antes que ningún archivo del mundo (incluida la entrada al mundo)', js.count('/js/core/supa.js') == 1 and js.index('/js/core/supa.js') < min(i for i, p in enumerate(js) if '/world/' in p), js)
        check('una_vez', 'SUPA es un objeto congelado y no hay errores', pg.evaluate("Object.isFrozen((0,eval)('SUPA'))") and not pg.errors, pg.errors)
        cx.close()
        cx = L.Ctx(pw, a.cand, 9502); pg = cx.pg
        pg.route('**/js/core/supa.js*', lambda r: r.abort()); pg.goto(cx.site.url); pg.wait_for_selector('#ov #rl', timeout=30000)
        st = pg.evaluate(L.STATE, ['SUPA', 'audio', 'enter', 'angryCat', 'startAdmin', 'route'])
        check('descarga', 'si falla la descarga del cliente: «No cargó», no se ejecuta nada de la puerta y no hay pedidos a Supabase', all(v == 'NODECL' for v in st.values()) and not pg.mock.log, st)
        cx.close()
        # --- límite: index.html de la etapa 3 en caché contra el despliegue de la etapa 4 (el servidor ignora ?v=, como GitHub Pages) ---
        old = (Path(a.stage3) / 'index.html').read_bytes(); oldcfg = (Path(a.stage3) / 'config.js').read_bytes()
        for port, con_config in ((9504, False), (9506, True)):
            cx = L.Ctx(pw, a.cand, port); pg = cx.pg; K.stale(pg, old)
            if con_config: pg.route('**/config.js*', lambda r: r.fulfill(status=200, content_type='text/javascript', body=oldcfg))
            nombre = 'index y config.js viejos en caché' if con_config else 'index viejo en caché, config.js nuevo'
            try:
                pg.goto(cx.site.url + '#admin'); pg.wait_for_timeout(5000)
                adm = pg.evaluate("document.querySelector('#adm').classList.contains('open')")
                print(f'MEDIDO [{nombre}] #admin abre: {adm} | errores: {pg.errors[:2]}')
                pg.goto(cx.site.url); pg.reload(); C.door_ready(pg); C.survive(pg)
                try: pg.wait_for_function("!document.documentElement.classList.contains('lock')", timeout=40000)
                except Exception: pass
                pg.wait_for_timeout(2000)
                print(f"MEDIDO [{nombre}] entra al mundo: {pg.evaluate('!document.documentElement.classList.contains(\"lock\")')}")
                print(f"MEDIDO [{nombre}] tarjetas en la galería: {pg.evaluate('document.querySelectorAll(\"#g .card\").length')} | errores: {pg.errors[-2:]}")
            except Exception as e: print(f'MEDIDO [{nombre}] no llega a la puerta/mundo: {str(e)[:150]} | errores: {pg.errors[:2]}')
            cx.close()
    bad = [s for s, ok in L.RES if not ok]
    print(f'RESULTADO: {sum(ok for _, ok in L.RES)}/{len(L.RES)} aserciones OK'); sys.exit(1 if bad else 0)

if __name__ == '__main__': main()
