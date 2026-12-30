#!/usr/bin/env python3
"""Convivencia de versiones tras la etapa 3 (D19): un index.html ANTERIOR (el de 9b30537, en la caché del navegador o en una pestaña que ya estaba
abierta) contra el despliegue NUEVO. Supabase SIMULADO; nunca se toca el real.

Cómo se modela «caché desactualizada»: el servidor sirve el árbol NUEVO y la página pide index.html, pero el navegador recibe los bytes del
index.html VIEJO (page.route -> fulfill). Es lo que ocurre con una copia en caché o una pestaña abierta antes del deploy: el resto de los pedidos
(world.js, imágenes, audio) sí van al servidor nuevo. (Playwright desactiva la caché HTTP cuando hay rutas; por eso no se prueba la política real de
Cache-Control: es un LÍMITE declarado.)

Escenarios: sin_compat_reproduce (CONTROL NEGATIVO: despliegue sin world.js → «No cargó»), con_compat_pestana_abierta, con_compat_descarga_falla,
nuevo_no_pide_world_js, convivencia_estado (el baneo de la ruleta lo respetan ambas versiones, en las dos direcciones).
Uso: python3 tests/check_stage3_compat.py --cand <rama> --orig <9b30537> [--only a,b] [--port N]
"""
import argparse, shutil, sys, tempfile, time
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import characterize as C
import check_stage3_loading as L
import stage3_lib as S
from playwright.sync_api import sync_playwright

check = L.check

def deploy(cand, with_world):
    d = Path(tempfile.mkdtemp(prefix='t3dep_')) / 'site'
    shutil.copytree(cand, d, ignore=shutil.ignore_patterns('.git', 'tests', 'project_memory', '__pycache__'))
    if not with_world: (d / 'world.js').unlink()
    return d

def stale(pg, old_index):
    pg.route('**/index.html', lambda r: r.fulfill(status=200, content_type='text/html; charset=utf-8', body=old_index))

def world_names():
    n = L.declared(); return [x for p in S.WORLD_PATHS for x in n[p]]

def is_old_page(pg):
    return pg.evaluate("typeof PARALLAX_CONFIG==='undefined'&&!!document.querySelector('script:not([src])')")

def sc_sin_compat(pw, a, old):
    scn = 'sin_compat_reproduce'; cx = L.Ctx(pw, deploy(a.cand, False), a.port); pg = cx.pg
    try:
        stale(pg, old); pg.goto(cx.site.url); C.door_ready(pg); C.survive(pg)
        pg.wait_for_selector('#rl', timeout=60000)
        check(scn, 'CONTROL NEGATIVO: sin world.js en el despliegue, la página vieja muestra «No cargó» (el problema que D19 evita)', pg.evaluate("!!document.querySelector('#rl')"))
        check(scn, 'y la página es efectivamente la vieja (sin PARALLAX_CONFIG) y pidió /world.js', is_old_page(pg) and '/world.js' in cx.site.static, cx.site.static[-6:])
    finally: cx.close()

def sc_con_compat(pw, a, old):
    scn = 'con_compat_pestana_abierta'; cx = L.Ctx(pw, deploy(a.cand, True), a.port); pg = cx.pg
    try:
        stale(pg, old); pg.goto(cx.site.url); C.door_ready(pg)
        check(scn, 'la página cargada es la VIEJA (index.html de 9b30537: sin PARALLAX_CONFIG, scripts inline)', is_old_page(pg))
        C.survive(pg); pg.wait_for_function("!document.documentElement.classList.contains('lock')", timeout=90000); pg.wait_for_timeout(1500)
        st = pg.evaluate(L.STATE, world_names())
        check(scn, 'con world.js congelado la página vieja ENTRA al mundo (sin lock) y quedan declarados todos los nombres del mundo (%d)' % len(st), all(v not in ('NODECL', 'TDZ') for v in st.values()), {k: v for k, v in st.items() if v in ('NODECL', 'TDZ')})
        check(scn, 'cero errores de página ni de consola', pg.errors == [], pg.errors)
        check(scn, 'hay tarjetas de galería (el mundo funciona, no solo carga)', pg.evaluate("document.querySelectorAll('#g .card').length") > 0)
        s = cx.site.static
        check(scn, 'pidió /world.js y NO pidió config.js ni js/world/* (la generación vieja no mezcla archivos de la nueva)', '/world.js' in s and '/config.js' not in s and not any('/js/' in p for p in s), s)
    finally: cx.close()

def sc_descarga(pw, a, old):
    scn = 'con_compat_descarga_falla'; cx = L.Ctx(pw, deploy(a.cand, True), a.port); pg = cx.pg
    try:
        stale(pg, old); pg.route('**/world.js*', lambda r: r.abort()); pg.goto(cx.site.url); C.door_ready(pg); C.survive(pg)
        pg.wait_for_selector('#rl', timeout=60000)
        st = pg.evaluate(L.STATE, world_names()[:20])
        check(scn, 'si falla la descarga de world.js la página vieja muestra su «No cargó / Reintentar» de siempre y no se ejecutó nada del mundo', pg.evaluate("!!document.querySelector('#rl')") and all(v == 'NODECL' for v in st.values()), st)
    finally: cx.close()

def sc_nuevo(pw, a, old):
    scn = 'nuevo_no_pide_world_js'; cx = L.Ctx(pw, deploy(a.cand, True), a.port); pg = cx.pg
    try:
        pg.goto(cx.site.url); C.door_ready(pg); C.survive(pg); pg.wait_for_function("!document.documentElement.classList.contains('lock')", timeout=90000); pg.wait_for_timeout(1000)
        s = cx.site.static; parts = [p for p in s if p.startswith('/js/world/')]
        check(scn, 'la página NUEVA entra al mundo sin pedir world.js (el archivo de compatibilidad no se carga dos veces ni se usa)', '/world.js' not in s and len(parts) == 12 and s.count('/config.js') == 1 and not is_old_page(pg), s)
        check(scn, 'cero errores de página', pg.errors == [], pg.errors)
    finally: cx.close()

def sc_estado(pw, a, old):
    scn = 'convivencia_estado'; cx = L.Ctx(pw, deploy(a.cand, True), a.port); ctx = cx.pg.ctx
    try:
        def page(is_old):
            p = cx.pg if not hasattr(page, 'n') else ctx.new_page()
            page.n = True; p.route('**/*.supabase.co/**', lambda r: r.abort())
            if is_old: stale(p, old)
            return p
        def ban_from(p):
            p.goto(cx.site.url); C.door_ready(p); C.survive(p, hit=True); p.wait_for_selector('#unban', state='attached', timeout=40000)
        def sees_ban(p):
            p.goto(cx.site.url); p.wait_for_selector('#unban', state='attached', timeout=40000)
            return p.evaluate("(()=>{const r=document.querySelector('#unban').getBoundingClientRect();return r.width>0&&r.height>0})()")
        p1 = page(True); ban_from(p1); v = p1.evaluate("localStorage.getItem('dead')")
        check(scn, 'la página VIEJA se bana (clave localStorage «dead» numérica)', v is not None and v.isdigit(), v)
        p2 = page(False); check(scn, 'la página NUEVA, en el mismo navegador, respeta el baneo hecho por la vieja (#unban visible)', sees_ban(p2) and not is_old_page(p2))
        ctx.clear_cookies(); p2.evaluate("localStorage.clear()")
        p3 = page(False); ban_from(p3); v2 = p3.evaluate("localStorage.getItem('dead')")
        p4 = page(True); check(scn, 'y al revés: la página VIEJA respeta el baneo hecho por la nueva (formato de «dead» idéntico: %s)' % ('numérico' if v2 and v2.isdigit() else v2), sees_ban(p4) and is_old_page(p4) and bool(v2) and v2.isdigit())
    finally: cx.close()

SCN = {'sin_compat_reproduce': sc_sin_compat, 'con_compat_pestana_abierta': sc_con_compat, 'con_compat_descarga_falla': sc_descarga, 'nuevo_no_pide_world_js': sc_nuevo, 'convivencia_estado': sc_estado}

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--cand', required=True); ap.add_argument('--orig', required=True); ap.add_argument('--only'); ap.add_argument('--port', type=int, default=9300); a = ap.parse_args()
    assert Path(a.cand).resolve() != Path(a.orig).resolve(), 'origen y destino deben ser distintos'
    old = (Path(a.orig) / 'index.html').read_bytes()
    assert b"s.src='world.js?v='+WORLD_V" in old, 'a.orig no es el index.html de 9b30537'
    todo = a.only.split(',') if a.only else list(SCN)
    base = a.port
    with sync_playwright() as pw:
        for i, n in enumerate(todo):
            t0 = time.time(); a.port = base + i * 3
            try: SCN[n](pw, a, old)
            except Exception as e: check(n, 'el escenario terminó sin excepción', False, repr(e)[:300])
            print(f'     ({n}: {time.time() - t0:.0f}s)')
    bad = [s for s, ok in L.RES if not ok]
    print(f'RESULTADO: {sum(ok for _, ok in L.RES)}/{len(L.RES)} aserciones OK' + (f' | FALLAN en: {sorted(set(bad))}' if bad else '')); sys.exit(1 if bad else 0)
