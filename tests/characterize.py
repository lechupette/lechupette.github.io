#!/usr/bin/env python3
"""Pruebas de caracterización de Parallax (etapa 0).

Corren el sitio de la carpeta --root con Supabase SIMULADO (page.route: nunca se
toca el Supabase real) y guardan una "foto" (JSON + capturas) del comportamiento.
Se corre contra el commit original y contra la rama; compare.py compara ambas.

Uso:  python3 tests/characterize.py --root /ruta/al/sitio --out /ruta/salida [--only puerta,mundo]
Navegador: variable PARALLAX_CHROMIUM (por defecto /tmp/chromium).
No afirma nada que no haya ejecutado: cada escenario guarda su propio "ok"/"error".
"""
import argparse, functools, hashlib, http.server, io, json, os, re, sys, threading, time
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
UUID = re.compile(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', re.I)
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
VIEWPORTS = {'escritorio': (1280, 800), 'vertical': (390, 844), 'horizontal': (844, 390)}
FIXED_ID = '11111111-1111-4111-8111-111111111111'

INIT = """
(()=>{
 let s=%SEED%>>>0;const prng=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
 window.__RQ=[];Math.random=()=>window.__RQ.length?window.__RQ.shift():prng();
 window.__NOQ=true;
 Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>%CORES%});Object.defineProperty(navigator,'deviceMemory',{get:()=>%CORES%});
 const C=window.__C={listeners:{},removed:{},intervals:[]};
 const key=o=>o===window?'window':o===document?'document':(o&&o.nodeType===1)?(o.id?'#'+o.id:o.nodeName.toLowerCase()):'otro';
 const a=EventTarget.prototype.addEventListener;
 EventTarget.prototype.addEventListener=function(t,f,o){const k=key(this)+':'+t;C.listeners[k]=(C.listeners[k]||0)+1;return a.call(this,t,f,o)};
 const rm=EventTarget.prototype.removeEventListener;
 EventTarget.prototype.removeEventListener=function(t,f,o){const k=key(this)+':'+t;C.removed[k]=(C.removed[k]||0)+1;return rm.call(this,t,f,o)};
 const si=window.setInterval;window.setInterval=function(f,d,...r){C.intervals.push(d);return si.call(this,f,d,...r)};
})();
"""

def png(seed):
    im = Image.new('RGB', (400, 300)); d = ImageDraw.Draw(im)
    for k in range(0, 400, 25):
        d.rectangle([k, 0, k + 12, 300], fill=((seed * 60) % 255, (k * 2) % 255, 200 - (seed % 9) * 20))
    d.ellipse([120, 70, 280, 230], fill=(250, 230, 40))
    b = io.BytesIO(); im.save(b, 'PNG'); return b.getvalue()

class Site:  # servidor estático local
    def __init__(self, root, port):
        self.static = []
        outer = self
        class H(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
            def do_GET(self):
                outer.static.append(self.path.split('?')[0]); super().do_GET()
        h = functools.partial(H, directory=str(root))
        self.srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), h)
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.url = f'http://127.0.0.1:{port}/index.html'
    def close(self): self.srv.shutdown()

class Mock:
    """Supabase simulado. Registra cada pedido normalizado."""
    def __init__(self):
        self.log = []
    def norm(self, s): return UUID.sub('<uuid>', s)
    def __call__(self, route):
        r = route.request; u = r.url; m = r.method
        if m == 'OPTIONS': return route.fulfill(status=204, headers=CORS)
        path = u.split('.supabase.co', 1)[1]
        hd = r.headers
        auth = hd.get('authorization', '')
        entry = {'m': m, 'u': self.norm(path), 'apikey': bool(hd.get('apikey')),
                 'auth': 'none' if not auth else ('publishable' if 'sb_publishable' in auth else 'bearer'),
                 'ct': (hd.get('content-type') or '').split(';')[0]}
        body = r.post_data_buffer
        if body is not None and entry['ct'] == 'application/json':
            try: entry['body'] = json.loads(self.norm(body.decode()))
            except Exception: entry['body'] = 'ilegible'
        elif body is not None: entry['body_bytes'] = len(body) > 0
        self.log.append(entry)
        J = lambda x, st=200: route.fulfill(status=st, json=x, headers=CORS)
        if '/rpc/random_images' in u:
            n = (json.loads(r.post_data) or {}).get('n', 10) if r.post_data else 10
            return J([f'{FIXED_ID}/{i:08d}-0000-4000-8000-000000000000.png' for i in range(n)])
        if '/rpc/create_request' in u: return J(FIXED_ID)
        if '/rpc/register_image' in u: return J(True)
        if '/rpc/voting_images' in u:
            return J([{'img_id': f'aaaaaaaa-0000-4000-8000-00000000000{i}', 'img_path': f'{FIXED_ID}/v{i}.png', 'ups': i, 'downs': 0, 'mine': 0} for i in (1, 2)])
        if '/rpc/vote_image' in u: return J('voting')
        if '/storage/v1/object/public/gallery/t/' in u: return route.fulfill(status=404, body='{}', headers=CORS)  # 0 miniaturas, como producción
        if '/storage/v1/object/public/gallery/' in u:
            return route.fulfill(body=png(len(u)), content_type='image/png', headers=CORS)
        if '/storage/v1/object/gallery' in u: return J({'Key': 'ok'})
        if '/auth/v1/token' in u: return J({'access_token': 'T', 'refresh_token': 'R'})
        if '/rest/v1/requests' in u and 'status=eq.pending' in u:
            return J([{'id': 'a', 'message': 'Hola, soy X', 'contact': 'x@y', 'created_at': '2026-12-01T10:00:00Z', 'images': [{'count': 2}]}])
        if '/rest/v1/images' in u and 'status=in.(approved,voting)' in u: return J([{'path': f'{FIXED_ID}/{i:08d}-0000-4000-8000-000000000000.png'} for i in range(3)])
        return J([])

GLOBS = json.loads((HERE / 'fixtures' / 'globales.json').read_text())
STYLE_SEL = ['html', 'body', '#ov', '#shot', '#cat', 'main', '#g', '.card', '#lupa', '#upb', '#vpb', '#eye', '#car', '#fan', '#help', '#adm', '#lb']
STYLE_PROP = ['display', 'position', 'zIndex', 'width', 'height', 'color', 'backgroundColor', 'fontFamily', 'fontSize', 'opacity', 'transform', 'overflow', 'cursor', 'pointerEvents', 'visibility']

COLLECT = """([sels,props,globs])=>{
 const ids=[...document.querySelectorAll('[id]')].map(e=>e.id).sort();
 const tags={};document.querySelectorAll('body *').forEach(e=>{if(['SCRIPT','STYLE','LINK'].includes(e.tagName))return;tags[e.tagName]=(tags[e.tagName]||0)+1});
 const styles={};for(const s of sels){const e=document.querySelector(s);if(!e){styles[s]=null;continue}const c=getComputedStyle(e);const r=e.getBoundingClientRect();styles[s]={...Object.fromEntries(props.map(p=>[p,c[p]])),rect:[r.x,r.y,r.width,r.height].map(v=>Math.round(v))}}
 const g={};for(const n of globs){try{g[n]=(0,eval)('typeof '+n)}catch(e){g[n]='err'}}
 const ls={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);let v=localStorage.getItem(k);if(/^\\d{10,}$/.test(v))v='<timestamp>';v=v.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,'<uuid>');ls[k]=v}}catch(e){}
 const q=window.__Q?{t:__Q.t,z:__Q.z}:null;
 const de=document.documentElement;
 return {ids,tags,styles,globals:g,localStorage:ls,quality:q,htmlClass:[...de.classList].sort(),
  layers:[...document.querySelectorAll('img.L')].map(i=>[i.getAttribute('src').replace(/\\?.*/,''),i.dataset.d||null]),
  cards:document.querySelectorAll('#g .card').length,
  hash:location.hash,listeners:Object.fromEntries(Object.entries(window.__C.listeners).map(([k,n])=>[k,n-(window.__C.removed[k]||0)]).filter(([k,n])=>n>0)),intervals:[...window.__C.intervals].sort((a,b)=>a-b)}}"""

FULL = """()=>{const out={};const SKIP=['SCRIPT','STYLE','LINK','META','TITLE'];
 const walk=(e,p)=>{const c=getComputedStyle(e),o={};for(let i=0;i<c.length;i++){const k=c[i];let v=c.getPropertyValue(k);if(v.length>200){let h=2166136261;for(let j=0;j<v.length;j++){h^=v.charCodeAt(j);h=Math.imul(h,16777619)>>>0}v='<largo '+v.length+' hash '+h.toString(16)+'>'}o[k]=v}out[p]=o;
  const n={};for(const ch of e.children){if(SKIP.includes(ch.tagName))continue;const t=ch.tagName.toLowerCase();n[t]=(n[t]||0)+1;walk(ch,p+'>'+t+(ch.id?'#'+ch.id:'['+n[t]+']'))}};
 walk(document.documentElement,'html');return out}"""

class Run:
    def __init__(self, pw, exe, site, out, seed):
        self.pw, self.site, self.out, self.seed = pw, site, out, seed
        self.browser = pw.chromium.launch(executable_path=exe, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'])
    def page(self, vp, offline_world=False, cores=8, hold_world=False):
        ctx = self.browser.new_context(viewport={'width': vp[0], 'height': vp[1]}, service_workers='block')
        ctx.add_init_script(INIT.replace('%SEED%', str(self.seed)).replace('%CORES%', str(cores)))
        pg = ctx.new_page(); pg.errors = []; mock = Mock(); pg.mock = mock; pg.ctx = ctx
        pg.on('pageerror', lambda e: pg.errors.append('pageerror: ' + str(e)[:200]))
        pg.on('console', lambda m: m.type == 'error' and 'net::' not in m.text and 'Failed to load resource' not in m.text and pg.errors.append('console: ' + m.text[:200]))
        pg.route('**/*.supabase.co/**', mock)
        pg.route('**/fonts.googleapis.com/**', lambda r: r.fulfill(status=200, body='', content_type='text/css'))
        pg.route('**/fonts.gstatic.com/**', lambda r: r.abort())
        for pat in ('**/world.js*', '**/js/world/*'):   # esquema original y esquema de la etapa 3 (12 archivos)
            if offline_world: pg.route(pat, lambda r: r.abort())
            if hold_world: pg.route(pat, lambda r: None)  # el pedido queda pendiente: el estado «tiro» no compite con la carga
        return pg
    def shot(self, pg, name):
        pg.screenshot(path=str(self.out / f'{name}.png'), animations='disabled', caret='hide')
    def full(self, pg, label):
        import gzip
        data = pg.evaluate(FULL)
        with gzip.open(self.out / f'fullstyles_{label}.json.gz', 'wt', encoding='utf-8') as fh:
            json.dump(data, fh, sort_keys=True, ensure_ascii=False)
    def snap_atomic(self, pg, cond, label):
        # espera a que `cond` (JS) sea verdadera y vuelca COLLECT + FULL en la MISMA tarea: sin carreras con timers de la página
        import gzip
        js = "async ([cond,args])=>{const t0=performance.now();while(!(0,eval)(cond)){if(performance.now()-t0>30000)throw new Error('condición no alcanzada: '+cond);await new Promise(r=>setTimeout(r,3))}" \
             "const c=" + COLLECT + ";const f=" + FULL + ";return [c(args),f()]}"
        d, full = pg.evaluate(js, [cond, [STYLE_SEL, STYLE_PROP, GLOBS['globales_nivel_superior'] + GLOBS['extra_ventana']]])
        with gzip.open(self.out / f'fullstyles_{label}.json.gz', 'wt', encoding='utf-8') as fh: json.dump(full, fh, sort_keys=True, ensure_ascii=False)
        self._finish(pg, d); return d
    def _finish(self, pg, d):
        d['errors'] = list(pg.errors)
        log = pg.mock.log
        d['supabase_unicos'] = sorted({json.dumps(x, sort_keys=True, ensure_ascii=False) for x in log})
        LECTURAS = ('/rpc/random_images', '/rpc/voting_images')
        d['supabase_mutaciones'] = [x for x in log if x['m'] in ('POST', 'PATCH', 'PUT', 'DELETE') and not any(l in x['u'] for l in LECTURAS) and '/auth/' not in x['u']]
    def snap(self, pg):
        d = pg.evaluate(COLLECT, [STYLE_SEL, STYLE_PROP, GLOBS['globales_nivel_superior'] + GLOBS['extra_ventana']])
        d['errors'] = list(pg.errors)
        log = pg.mock.log
        d['supabase_unicos'] = sorted({json.dumps(x, sort_keys=True, ensure_ascii=False) for x in log})  # sin repeticiones: hay sondeos periódicos
        LECTURAS = ('/rpc/random_images', '/rpc/voting_images')
        d['supabase_mutaciones'] = [x for x in log if x['m'] in ('POST', 'PATCH', 'PUT', 'DELETE') and not any(l in x['u'] for l in LECTURAS) and '/auth/' not in x['u']]
        return d

def settle(pg, max_s=15):
    # espera a que la escena deje de moverse (misma posición de #car, #eye y la primera tarjeta durante 1,2 s)
    probe = "(()=>['#car','#eye','.card','#lupa'].map(s=>{const e=document.querySelector(s);if(!e)return '';const r=e.getBoundingClientRect(),c=getComputedStyle(e);return [r.x|0,r.y|0,r.width|0,c.opacity.slice(0,5)].join(',')}).join('|'))()"
    last, t0, same = None, time.time(), 0
    while time.time() - t0 < max_s:
        cur = pg.evaluate(probe)
        same = same + 1 if cur == last else 0
        if same >= 4: return True
        last = cur; pg.wait_for_timeout(300)
    return False

def door_ready(pg): pg.wait_for_selector('#shot.listo', timeout=30000); pg.wait_for_timeout(800)

def survive(pg, hit=False, R=None, label=None):
    pg.click('#shot'); pg.wait_for_timeout(1500)
    if R and label: R.full(pg, label)   # estado de la puerta con gato y brazos
    pg.evaluate(f"window.__RQ.push({0.01 if hit else 0.9})")
    pg.click('#cat', force=True)

def sc_puerta(R):
    res = {}
    for name, vp in VIEWPORTS.items():
        pg = R.page(vp); pg.goto(R.site.url); door_ready(pg)
        R.shot(pg, f'puerta_{name}'); res[name] = R.snap(pg); R.full(pg, f'puerta_{name}'); pg.ctx.close()
    return res

def sc_puerta_gato(R):
    # gato y brazos (antes del tiro) y tambor girando (durante el tiro), en los 3 tamaños
    res = {}
    for name, vp in VIEWPORTS.items():
        pg = R.page(vp, hold_world=True); pg.goto(R.site.url); door_ready(pg)
        pg.click('#shot'); pg.wait_for_timeout(2500)
        R.shot(pg, f'puerta_gato_{name}'); res[name + '_gato'] = R.snap(pg); R.full(pg, f'puerta_gato_{name}')
        pg.evaluate("window.__RQ.push(0.9)"); pg.click('#cat', force=True)
        # estado lógico fijo: tambor con exactamente 4 hijos directos (las balas se cargan de a una cada 550 ms)
        res[name + '_tiro'] = R.snap_atomic(pg, "document.querySelectorAll('#rg>g').length===4", f'puerta_tiro_{name}')
        R.shot(pg, f'dyn_puerta_tiro_{name}')  # la captura llega después: es dinámica (tolerancia del mundo)
        pg.ctx.close()
    return res

def sc_entrada_ok(R, keep=False):
    pg = R.page(VIEWPORTS['escritorio']); pg.goto(R.site.url); door_ready(pg)
    survive(pg, R=R, label='puerta_con_gato')
    pg.wait_for_function("!document.documentElement.classList.contains('lock')", timeout=90000)
    pg.wait_for_timeout(3000); R.shot(pg, 'mundo_escritorio')
    res = R.snap(pg); R.full(pg, 'mundo')
    if keep: return res, pg
    pg.ctx.close(); return res

def sc_muerte(R):
    pg = R.page(VIEWPORTS['escritorio']); pg.goto(R.site.url); door_ready(pg)
    survive(pg, hit=True); pg.wait_for_selector('#unban', state='attached', timeout=30000); pg.wait_for_timeout(2000)
    res = {'tras_disparo': R.snap(pg)}; R.full(pg, 'muerte')
    mark = len(R.site.static)
    pg.reload(); pg.wait_for_selector('#unban', state='attached', timeout=30000); pg.wait_for_timeout(2000)
    res['unban_visible_tras_recarga'] = pg.evaluate("(()=>{const r=document.querySelector('#unban').getBoundingClientRect();return r.width>0&&r.height>0})()")
    res['tras_recarga'] = R.snap(pg)
    res['world_js_pedido_tras_recarga'] = any(p.endswith('/world.js') or '/js/world/' in p for p in R.site.static[mark:])
    pg.ctx.close(); return res

def sc_sin_conexion(R):
    pg = R.page(VIEWPORTS['escritorio'], offline_world=True); pg.goto(R.site.url); door_ready(pg)
    survive(pg); pg.wait_for_selector('#rl', timeout=90000)
    res = R.snap(pg); R.full(pg, 'sin_conexion'); R.shot(pg, 'sin_conexion'); pg.ctx.close(); return res

def sc_interacciones(R):
    res, pg = sc_entrada_ok(R, keep=True)
    out = {'base': res}
    pg.click('#g .card:nth-child(2) img', force=True); pg.wait_for_timeout(1200)
    out['visor_abierto'] = pg.evaluate("getComputedStyle(document.querySelector('#lb')).display")
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    out['visor_tras_escape'] = pg.evaluate("getComputedStyle(document.querySelector('#lb')).display")
    pg.click('#upb', force=True); pg.wait_for_timeout(300)
    pg.fill('#qm', 'Mensaje de prueba de al menos diez caracteres'); pg.fill('#qc', 'prueba@ejemplo.com')
    pg.set_input_files('#qi', [{'name': 'a.png', 'mimeType': 'image/png', 'buffer': png(1)}, {'name': 'b.png', 'mimeType': 'image/png', 'buffer': png(2)}])
    pg.click('#qb'); pg.wait_for_function("document.querySelector('#qs').textContent.startsWith('Listo')||document.querySelector('#qs').textContent.startsWith('No se pudo')", timeout=15000)
    out['peticion_estado'] = pg.inner_text('#qs')
    pg.evaluate("document.querySelector('#qd').close()")
    pg.click('#vpb', force=True); pg.wait_for_selector('#vg > div', timeout=10000)
    out['votacion_tarjetas'] = pg.evaluate("document.querySelectorAll('#vg > div').length")
    pg.click('#vg > div:nth-child(1) button:nth-of-type(1)', force=True); pg.wait_for_timeout(800)
    out['votacion_texto'] = pg.inner_text('#vg > div:nth-child(1)')[:60]
    pg.evaluate("document.querySelector('#vd').close()"); pg.wait_for_timeout(300)
    pg.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)"); pg.wait_for_timeout(1500); settle(pg)
    R.shot(pg, 'mundo_final_scroll')
    out['ventilador_visible'] = pg.evaluate("(()=>{const e=document.querySelector('#fan');return !!e&&getComputedStyle(e).display!=='none'})()")
    try:
        pg.click('#fan', force=True, timeout=3000); pg.wait_for_timeout(1500)
        out['tras_ventilador'] = pg.evaluate("({blown:(0,eval)('blown'),busy:(0,eval)('busy')})")
    except Exception as e: out['tras_ventilador'] = 'sin ventilador clickeable: ' + str(e)[:80]
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(1500); out['final_estable'] = settle(pg)
    out['final'] = R.snap(pg); R.full(pg, 'interacciones_final'); pg.ctx.close(); return out

def sc_admin(R):
    pg = R.page(VIEWPORTS['escritorio']); pg.goto(R.site.url + '#admin'); pg.wait_for_timeout(1200)
    out = {'login_visible': pg.is_visible('#adm #login'), 'adm_abierto': pg.evaluate("document.querySelector('#adm').classList.contains('open')")}
    R.full(pg, 'admin_login'); pg.fill('#adm #em', 'a@b.c'); pg.fill('#adm #pw', 'x'); pg.click('#adm #lf button')
    pg.wait_for_selector('#adm .pend', timeout=10000)
    out['peticion'] = pg.inner_text('#adm .pend p'); R.shot(pg, 'admin')
    R.full(pg, 'admin_pendientes')
    pg.click('#adm .tab[data-t=man]'); pg.wait_for_timeout(300)
    pg.click('#adm #mini'); pg.wait_for_timeout(6000)
    out['estado_mini'] = pg.evaluate("document.querySelector('#adm #mini').textContent")
    pg.evaluate("location.hash=''"); pg.wait_for_timeout(400)
    out['cerrado_al_salir'] = not pg.evaluate("document.querySelector('#adm').classList.contains('open')")
    out['final'] = R.snap(pg); pg.ctx.close(); return out

def sc_entrada_calidad_baja(R):
    pg = R.page(VIEWPORTS['escritorio'], cores=2); pg.goto(R.site.url); door_ready(pg)
    survive(pg)
    pg.wait_for_function("!document.documentElement.classList.contains('lock')", timeout=90000)
    pg.wait_for_timeout(3000); R.shot(pg, 'mundo_calidad_baja')
    res = R.snap(pg); R.full(pg, 'mundo_calidad_baja'); pg.ctx.close(); return res

SCEN = {'puerta': sc_puerta, 'puerta_gato': sc_puerta_gato, 'entrada_ok': sc_entrada_ok, 'entrada_calidad_baja': sc_entrada_calidad_baja, 'muerte': sc_muerte, 'sin_conexion': sc_sin_conexion, 'interacciones': sc_interacciones, 'admin': sc_admin}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', required=True); ap.add_argument('--out', required=True)
    ap.add_argument('--only', default=''); ap.add_argument('--port', type=int, default=8765); ap.add_argument('--seed', type=int, default=12345)
    a = ap.parse_args(); out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    exe = os.environ.get('PARALLAX_CHROMIUM', '/tmp/chromium')
    site = Site(a.root, a.port); names = [n for n in (a.only.split(',') if a.only else SCEN)]
    summary = {}
    with sync_playwright() as pw:
        R = Run(pw, exe, site, out, a.seed)
        for n in names:
            t = time.time()
            try: data = SCEN[n](R); status = 'ok'
            except Exception as e: data = {'error': str(e)[:300]}; status = 'ERROR'
            (out / f'{n}.json').write_text(json.dumps(data, indent=1, sort_keys=True, ensure_ascii=False))
            summary[n] = status; print(f'{n}: {status} ({time.time()-t:.0f}s)', flush=True)
        R.browser.close()
    site.close()
    (out / 'resumen.json').write_text(json.dumps(summary, indent=1))
    sys.exit(0 if all(v == 'ok' for v in summary.values()) else 1)

if __name__ == '__main__': main()
