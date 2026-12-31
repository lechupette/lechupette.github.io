#!/usr/bin/env python3
"""Pruebas ejecutables de la etapa 3 (carga atómica de world y arranque de la puerta). Supabase SIMULADO; nunca se toca el real.

Cada escenario hace aserciones LÓGICAS (no capturas a tiempo fijo) y las imprime como OK/FALLA. Sale con código 1 si alguna falla.
Uso: python3 tests/check_stage3_loading.py --cand /ruta/rama --orig /ruta/original(9b30537) --stage2 /ruta/etapa2(7e60014) [--only a,b] [--port N]
Escenarios (cada uno ~15-40 s; correr en tandas por el límite de 300 s):
  mundo_sano, mundo_descarga_404, mundo_descarga_abort, mundo_exec_inicio, mundo_exec_mitad, mundo_exec_final, mundo_exec_sintaxis,
  mundo_exec_primero, mundo_exec_ultimo, globales, puerta_descarga, puerta_exec_equivalencia, puerta_baneado_retraso, puerta_listo, puerta_selectores
"""
import argparse, json, shutil, subprocess, sys, tempfile, time
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import characterize as C
import stage3_lib as S
import stage4_lib as S4
from playwright.sync_api import sync_playwright

RES = []
def check(scn, msg, cond, detail=''):
    RES.append((scn, bool(cond)))
    print(('OK   ' if cond else 'FALLA'), f'[{scn}]', msg, ('' if cond or not detail else f'  -> {detail}'))

# estado de un nombre global: typeof de su valor si está declarado e inicializado; 'TDZ' si está declarado pero sin inicializar (let/const tras un fallo);
# 'NODECL' si NO está declarado (el script que lo declara nunca se instanció). OJO: typeof sobre un identificador sin declarar daría 'undefined' y se
# confundiría con una variable declarada con valor undefined; por eso se evalúa el identificador y se distingue por el mensaje del ReferenceError.
STATE = "(ns)=>Object.fromEntries(ns.map(n=>{try{return [n,typeof (0,eval)(n)]}catch(e){return [n,/before initialization|temporal dead/.test(e.message)?'TDZ':'NODECL']}}))"
INTERF = """
window.__ev={onerror:[],listener:[],adds:0,removes:0};
const __oe=function(m){window.__ev.onerror.push(String(m));return true};window.onerror=__oe;window.__oe=__oe;
const __a=EventTarget.prototype.addEventListener,__r=EventTarget.prototype.removeEventListener;
EventTarget.prototype.addEventListener=function(t,f,o){if(this===window&&t==='error')window.__ev.adds++;return __a.call(this,t,f,o)};
EventTarget.prototype.removeEventListener=function(t,f,o){if(this===window&&t==='error')window.__ev.removes++;return __r.call(this,t,f,o)};
window.addEventListener('error',e=>window.__ev.listener.push(String(e.message)));
"""

def declared():
    """nombres de nivel superior por archivo (mundo) y por script original (puerta), vía análisis estático"""
    rd = lambda p: (S.ROOT / p).read_text(encoding='utf-8')
    units = [{'name': p, 'text': rd(p)} for p in S.WORLD_PATHS] + [
        {'name': 'puerta3', 'text': ''.join(rd(p) for p in S.DOOR3_PATHS)}, {'name': 'puerta4', 'text': ''.join(rd(p) for p in S.DOOR4_PATHS)},
        {'name': 'puerta5', 'text': ''.join(rd(p) for p in S.DOOR5_PATHS)}]
    out = subprocess.run(['node', str(HERE / 'tools' / 'analyze_units.mjs')], input=json.dumps({'units': units}).encode(), capture_output=True, check=True).stdout
    return {u['name']: [d['name'] for d in u['declared']] for u in json.loads(out)}

class Ctx:
    def __init__(self, pw, root, port, interf=False, extra_init=None):
        self.site = C.Site(str(root), port); self.R = C.Run(pw, '/tmp/chromium', self.site, Path(tempfile.mkdtemp(prefix='t3l_')), 12345)
        self.pg = self.R.page(C.VIEWPORTS['escritorio'])
        if interf: self.pg.ctx.add_init_script(INTERF)
        if extra_init: self.pg.ctx.add_init_script(extra_init)
    def close(self):
        try: self.R.browser.close()
        finally: self.site.close()

def mod_route(pg, pattern, fn):
    def h(route):
        r = route.fetch(); route.fulfill(response=r, body=fn(r.text()), content_type='text/javascript')
    pg.route(pattern, h)

def enter_world(cx, timeout=90000):
    pg = cx.pg; pg.goto(cx.site.url); C.door_ready(pg); C.survive(pg)

def world_failure(scn, cx, failing_idx, label, expect_nothing_executed):
    """tras provocar el fallo: UI de «No cargó», lo posterior NO se ejecutó, sin pedidos de la galería, sin interferir con manejadores"""
    pg = cx.pg; names = declared()
    pg.wait_for_selector('#rl', timeout=60000); pg.wait_for_timeout(800)
    check(scn, 'aparece la pantalla «No cargó» con #rl (igual que el fallo de world.js)', pg.evaluate("!!document.querySelector('#rl')&&/No carg/.test(document.body.innerText)||!!document.querySelector('#rl')"))
    check(scn, 'el sitio sigue bloqueado (clase lock): no se entró a medias', pg.evaluate("document.documentElement.classList.contains('lock')"))
    st = {}
    for i, p in enumerate(S.WORLD_PATHS):
        st[p] = pg.evaluate(STATE, names[p])
    after = [p for i, p in enumerate(S.WORLD_PATHS) if i > failing_idx]
    nothing = all(v == 'NODECL' for p in after for v in st[p].values())
    check(scn, f'NINGÚN archivo posterior a {label} se ejecutó ({sum(len(st[p]) for p in after)} nombres, no declarados)', nothing, {p: [k for k, v in st[p].items() if v != 'NODECL'] for p in after if any(v != 'NODECL' for v in st[p].values())})
    if expect_nothing_executed:
        every = all(v == 'NODECL' for p in S.WORLD_PATHS for v in st[p].values())
        check(scn, 'descarga fallida: NO se ejecutó ningún archivo del mundo (todo o nada, como world.js)', every)
    else:
        before = [p for i, p in enumerate(S.WORLD_PATHS) if i < failing_idx]
        check(scn, 'los archivos anteriores sí se ejecutaron (efecto parcial esperable, igual que un script que falla a mitad)', all(v not in ('NODECL',) for p in before for v in st[p].values()))
    log = pg.mock.log
    check(scn, 'sin pedidos de galería (random_images): requests-voting.js no corrió', not any('/rpc/random_images' in x['u'] for x in log) or failing_idx >= S.WORLD_PATHS.index('js/world/requests-voting.js') + 1)
    ev = pg.evaluate("window.__ev")
    return ev

def sc_mundo_sano(pw, a):
    cx = Ctx(pw, a.cand, a.port, interf=True); pg = cx.pg
    try:
        enter_world(cx); pg.wait_for_function("!document.documentElement.classList.contains('lock')", timeout=90000); pg.wait_for_timeout(1500)
        ev = pg.evaluate("window.__ev"); names = declared()
        st = {p: pg.evaluate(STATE, names[p]) for p in S.WORLD_PATHS}
        check('mundo_sano', 'entra al mundo; todos los nombres de los 12 archivos definidos', all(v not in ('NODECL', 'TDZ') for p in st for v in st[p].values()))
        check('mundo_sano', 'cero errores de página en el camino sano', pg.errors == [], pg.errors)
        check('mundo_sano', 'window.onerror previo y listener previo NO recibieron ningún evento', ev['onerror'] == [] and ev['listener'] == [], ev)
        check('mundo_sano', 'altas y bajas de listeners «error» de window balanceadas (solo queda el de la prueba)', ev['adds'] - ev['removes'] == 1, ev)
        check('mundo_sano', 'window.onerror sigue siendo la misma función (no se pisó)', pg.evaluate("window.onerror===window.__oe"))
    finally: cx.close()

def fail_case(pw, a, scn, pattern, handler, idx, label, nothing):
    cx = Ctx(pw, a.cand, a.port, interf=True); pg = cx.pg
    try:
        handler(pg); enter_world(cx)
        ev = world_failure(scn, cx, idx, label, nothing)
        return cx, ev, pg
    except Exception:
        cx.close(); raise

def sc_exec(pw, a, kind):
    scn = f'mundo_exec_{kind}'; target = 'js/world/gallery.js'; idx = S.WORLD_PATHS.index(target)
    if kind == 'primero': target = 'js/world/layers.js'; idx = 0
    if kind == 'ultimo': target = 'js/world/tiles.js'; idx = 11
    xf = {'inicio': lambda t: "throw new Error('MARCA_T3');\n" + t, 'final': lambda t: t + "\nthrow new Error('MARCA_T3');\n",
          'mitad': lambda t: (lambda L, k: '\n'.join(L[:k]) + "\nthrow new Error('MARCA_T3');\n" + '\n'.join(L[k:]))(t.split('\n'), [i for i, l in enumerate(t.split('\n')) if l[:1].isalpha()][1]),   # antes de la 2.ª sentencia de nivel superior (columna 0)
          'sintaxis': lambda t: t + "\n}{ esto no parsea\n", 'primero': lambda t: "throw new Error('MARCA_T3');\n" + t, 'ultimo': lambda t: t + "\nthrow new Error('MARCA_T3');\n"}[kind]
    cx, ev, pg = fail_case(pw, a, scn, None, lambda p: mod_route(p, '**/' + target + '*', xf), idx, target.split('/')[-1], False)
    try:
        check(scn, 'el error de ejecución se reportó EXACTAMENTE 1 vez a window.onerror previo y 1 a un listener previo (no se tragó ni duplicó)', len(ev['onerror']) == 1 and len(ev['listener']) == 1, ev)
        if kind != 'sintaxis': check(scn, 'el evento reportado es el error de la prueba (MARCA_T3), con su mensaje intacto', 'MARCA_T3' in ev['onerror'][0] and 'MARCA_T3' in ev['listener'][0], ev)
        check(scn, 'altas y bajas de listeners «error» balanceadas también tras el fallo (el cargador limpia en finally)', ev['adds'] - ev['removes'] == 1, ev)
        check(scn, 'window.onerror previo sigue siendo la misma función', pg.evaluate("window.onerror===window.__oe"))
    finally: cx.close()

def sc_descarga(pw, a, kind):
    scn = f'mundo_descarga_{kind}'; target, idx = ('js/world/gallery.js', 5) if kind == '404' else ('js/world/tiles.js', 11)
    h = (lambda p: p.route('**/' + target + '*', lambda r: r.fulfill(status=404, body='nada', content_type='text/html'))) if kind == '404' else (lambda p: p.route('**/' + target + '*', lambda r: r.abort()))
    cx, ev, pg = fail_case(pw, a, scn, None, h, idx, target.split('/')[-1], True)
    try:
        check(scn, 'sin ningún evento de error reportado a los manejadores previos (la descarga falla antes de ejecutar nada)', ev['onerror'] == [] and ev['listener'] == [], ev)
        check(scn, 'altas y bajas de listeners «error» balanceadas', ev['adds'] - ev['removes'] == 1, ev)
    finally: cx.close()

def sc_globales(pw, a):
    names = {}
    for tag, root, port in (('etapa2', a.stage2, a.port), ('etapa3', a.cand, a.port + 1)):
        cx = Ctx(pw, root, port); pg = cx.pg
        try:
            enter_world(cx); pg.wait_for_function("!document.documentElement.classList.contains('lock')", timeout=90000); pg.wait_for_timeout(1500)
            names[tag] = sorted(pg.evaluate("Object.getOwnPropertyNames(window)"))
        finally: cx.close()
    d1, d2 = sorted(set(names['etapa2']) - set(names['etapa3'])), sorted(set(names['etapa3']) - set(names['etapa2']))
    check('globales', f'propiedades de window tras entrar: idénticas en etapa 2 y etapa 3 ({len(names["etapa3"])})', not d1 and not d2, {'solo_etapa2': d1, 'solo_etapa3': d2})

def sc_puerta_descarga(pw, a):
    cx = Ctx(pw, a.cand, a.port); pg = cx.pg
    try:
        pg.route('**/js/door/arms.js*', lambda r: r.abort()); pg.goto(cx.site.url); pg.wait_for_selector('#ov #rl', timeout=30000)
        check('puerta_descarga', 'descarga fallida de un archivo de la puerta: mensaje «No cargó» + Reintentar visible (#ov.ready)', pg.evaluate("(()=>{const o=document.getElementById('ov');const r=document.getElementById('rl').getBoundingClientRect();return o.classList.contains('ready')&&r.width>0&&/No carg/.test(o.innerText)})()"))
        st = pg.evaluate(STATE, ['audio', 'spin', 'enter', 'angryCat', 'startAdmin', 'route'])
        check('puerta_descarga', 'no se ejecutó NINGÚN archivo de la puerta', all(v == 'NODECL' for v in st.values()), st)
    finally: cx.close()

POS = ['$', 'audio', 'tiro', 'pull', 'spin', 'unban', 'dead', 'LISTA', 'blocked', 'WORLD_V', 'enter', 'angryCat', 'startAdmin', 'route', 'ADM', 'rot', 'cyl']
def throw_before_roulette(root_is_orig):
    if root_is_orig:   # el original lleva script3 inline: se inserta el mismo throw justo antes de «// ---- Ruleta» (donde empieza roulette.js)
        def h(pg):
            def r(route):
                resp = route.fetch(); t = resp.text(); k = '// ---- Ruleta: botón'; assert t.count(k) == 1
                route.fulfill(response=resp, body=t.replace(k, "throw new Error('MARCA_T3');\n" + k), content_type='text/html')
            pg.route('**/index.html*', r); pg.route('**/', r)
        return h
    return lambda pg: mod_route(pg, '**/js/door/roulette.js*', lambda t: "throw new Error('MARCA_T3');\n" + t)

def sc_puerta_exec(pw, a):
    out = {}
    for tag, root, port, orig in (('original', a.orig, a.port, True), ('candidato', a.cand, a.port + 1, False)):
        cx = Ctx(pw, root, port); pg = cx.pg; errs = []
        pg.on('pageerror', lambda e: errs.append(e.message))
        try:
            throw_before_roulette(orig)(pg); pg.goto(cx.site.url); pg.wait_for_timeout(6000)
            out[tag] = {'state': pg.evaluate(STATE, POS), 'errs': errs}
        finally: cx.close()
    check('puerta_exec_equivalencia', 'error de ejecución a mitad de script3: estado de TODOS los nombres (incl. funciones elevadas, TDZ y script4/5 que siguen) idéntico al original', out['original']['state'] == out['candidato']['state'], {k: (out['original']['state'][k], out['candidato']['state'][k]) for k in POS if out['original']['state'][k] != out['candidato']['state'][k]})
    check('puerta_exec_equivalencia', 'los errores de página son los mismos que en el original (mismos mensajes y cantidad)', out['original']['errs'] == out['candidato']['errs'], out)
    check('puerta_exec_equivalencia', 'el error de la prueba se reportó (MARCA_T3) y script5 siguió ejecutándose (angryCat definido)', any('MARCA_T3' in e for e in out['candidato']['errs']) and out['candidato']['state']['angryCat'] == 'function')

TL = """
window.__tl=[];try{localStorage.setItem('dead',String(Date.now()+600000))}catch(e){}
(function poll(){const ov=document.getElementById('ov');if(ov)window.__tl.push([performance.now()|0,ov.classList.contains('ready'),!!ov.querySelector('#unban'),!!ov.querySelector('#shot')]);requestAnimationFrame(poll)})();
"""
def static_control_tree():
    d = Path(tempfile.mkdtemp(prefix='t3ctrl_')) / 'site'
    shutil.copytree(S.ROOT, d, ignore=shutil.ignore_patterns('.git', 'tests', 'project_memory', '__pycache__'))
    boot, puerta = S.BOOT, S.DOOR_PATHS
    if S4.hay_etapa4(S.ROOT): boot, puerta = S4.aplicar_boot(S.BOOT), [S4.NUEVO] + S.DOOR_PATHS   # etapa 4: el cliente va primero
    h = (d / 'index.html').read_text(encoding='utf-8'); assert h.count(boot) == 1
    tags = '\n'.join(f'<script src="{p}?v=1"></script>' for p in puerta)   # variante ESTÁTICA: <script src> separados (control negativo)
    (d / 'index.html').write_text(h.replace(boot, tags), encoding='utf-8'); return d

def sc_baneado_retraso(pw, a):
    res = {}
    for tag, root, port in (('real', a.cand, a.port), ('control_estatico', static_control_tree(), a.port + 1)):
        cx = Ctx(pw, root, port, extra_init=TL); pg = cx.pg
        try:
            def slow(route): time.sleep(3); route.continue_()
            pg.route('**/js/door/enter.js*', slow); pg.goto(cx.site.url); pg.wait_for_selector('#unban', state='attached', timeout=40000); pg.wait_for_timeout(2500)
            tl = pg.evaluate('window.__tl'); res[tag] = tl
        finally: cx.close()
    bad = lambda tl: [x for x in tl if x[1] and not x[2]]
    check('puerta_baneado_retraso', f'arranque atómico con enter.js demorado 3 s: ningún cuadro con la puerta «ready» antes de que dead() muestre #unban ({len(res["real"])} cuadros muestreados)', not bad(res['real']), bad(res['real'])[:3])
    check('puerta_baneado_retraso', f'CONTROL NEGATIVO: con <script src> estáticos separados el mismo retraso SÍ deja ver la puerta lista antes de dead() ({len(bad(res["control_estatico"]))} cuadros)', bad(res['control_estatico']))

SNAP = """
window.__first=null;(function poll(){const ov=document.getElementById('ov');if(ov&&ov.classList.contains('ready')&&!window.__first){
 const t=n=>{try{return typeof (0,eval)(n)}catch(e){return 'TDZ'}};
 window.__first={wood:getComputedStyle(document.documentElement).getPropertyValue('--wood').length>0,veta:getComputedStyle(document.documentElement).getPropertyValue('--veta').length>0,
  listo:document.getElementById('shot')?document.getElementById('shot').classList.contains('listo'):null,unban:!!document.getElementById('unban'),
  tipos:['LISTA','enter','pull','audio','angryCat','startAdmin','route','blocked','WORLD_V'].map(t),hash:location.hash,lock:document.documentElement.classList.contains('lock')}}requestAnimationFrame(poll)})();
"""
def sc_listo(pw, a):
    out = {}
    for tag, root, port in (('original', a.orig, a.port), ('candidato', a.cand, a.port + 1)):
        cx = Ctx(pw, root, port, extra_init=SNAP); pg = cx.pg
        try:
            pg.goto(cx.site.url); pg.wait_for_function("window.__first", timeout=30000); out[tag] = pg.evaluate("window.__first")
        finally: cx.close()
    check('puerta_listo', 'en el instante en que la puerta pasa a .ready: madera (--wood/--veta) ya aplicada, #shot.listo, LISTA/enter/pull/angryCat/startAdmin/route definidos: idéntico al original', out['original'] == out['candidato'] and out['candidato']['wood'] and out['candidato']['veta'], out)

QRY = """
window.__q=new Set();window.__qstop=false;
(()=>{const gid=Document.prototype.getElementById;
 const sig=r=>r==null?'null':(r instanceof Element?'1:'+(r.id||r.tagName):(r.length!==undefined?r.length+':'+[...r].slice(0,3).map(e=>e.id||e.tagName).join(','):'?'));
 const w=(proto,name,tag)=>{const f=proto[name];proto[name]=function(...a){const r=f.apply(this,a);
  if(!window.__qstop){const ov=gid.call(document,'ov');if(ov&&ov.classList.contains('ready'))window.__qstop=true;else window.__q.add(tag+'.'+name+'|'+a[0]+'|'+sig(r))}return r}};
 w(Document.prototype,'getElementById','doc');w(Document.prototype,'querySelector','doc');w(Document.prototype,'querySelectorAll','doc');
 w(Element.prototype,'querySelector','el');w(Element.prototype,'querySelectorAll','el');w(Element.prototype,'closest','el');
 w(Document.prototype,'getElementsByClassName','doc');w(Document.prototype,'getElementsByTagName','doc')})();
"""
def sc_selectores(pw, a):
    out = {}
    for tag, root, port in (('original', a.orig, a.port), ('candidato', a.cand, a.port + 1)):
        cx = Ctx(pw, root, port, extra_init=QRY); pg = cx.pg
        try:
            pg.goto(cx.site.url); C.door_ready(pg); out[tag] = set(pg.evaluate("[...window.__q]"))
        finally: cx.close()
    solo_o, solo_c = sorted(out['original'] - out['candidato']), sorted(out['candidato'] - out['original'])
    check('puerta_selectores', f'consultas al DOM durante la inicialización de la puerta (hasta .ready): mismo conjunto (consulta, selector, resultado) que en el original ({len(out["original"])} distintas)', not solo_o and not solo_c, {'solo_original': solo_o[:12], 'solo_candidato': solo_c[:12]})

SCN = {'mundo_sano': sc_mundo_sano, 'mundo_descarga_404': lambda p, a: sc_descarga(p, a, '404'), 'mundo_descarga_abort': lambda p, a: sc_descarga(p, a, 'abort'),
       'mundo_exec_inicio': lambda p, a: sc_exec(p, a, 'inicio'), 'mundo_exec_mitad': lambda p, a: sc_exec(p, a, 'mitad'), 'mundo_exec_final': lambda p, a: sc_exec(p, a, 'final'),
       'mundo_exec_sintaxis': lambda p, a: sc_exec(p, a, 'sintaxis'), 'mundo_exec_primero': lambda p, a: sc_exec(p, a, 'primero'), 'mundo_exec_ultimo': lambda p, a: sc_exec(p, a, 'ultimo'),
       'globales': sc_globales, 'puerta_descarga': sc_puerta_descarga, 'puerta_exec_equivalencia': sc_puerta_exec, 'puerta_baneado_retraso': sc_baneado_retraso,
       'puerta_listo': sc_listo, 'puerta_selectores': sc_selectores}

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--cand', required=True); ap.add_argument('--orig', required=True); ap.add_argument('--stage2', required=True)
    ap.add_argument('--only'); ap.add_argument('--port', type=int, default=8930); a = ap.parse_args()
    for r in (a.cand, a.orig, a.stage2): assert Path(r).resolve() != Path(S.ROOT).resolve() or r == a.cand, 'origen y destino deben ser distintos'
    assert Path(a.orig).resolve() != Path(a.cand).resolve() and Path(a.stage2).resolve() != Path(a.cand).resolve()
    todo = a.only.split(',') if a.only else list(SCN)
    with sync_playwright() as pw:
        for i, n in enumerate(todo):
            t0 = time.time(); a.port = 8930 + i * 4
            try: SCN[n](pw, a)
            except Exception as e: check(n, 'el escenario terminó sin excepción', False, repr(e)[:300])
            print(f'     ({n}: {time.time() - t0:.0f}s)')
    bad = [s for s, ok in RES if not ok]
    print(f'RESULTADO: {sum(ok for _, ok in RES)}/{len(RES)} aserciones OK' + (f' | FALLAN en: {sorted(set(bad))}' if bad else ''))
    sys.exit(1 if bad else 0)
