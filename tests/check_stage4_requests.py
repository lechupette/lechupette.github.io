#!/usr/bin/env python3
"""Etapa 4: compara TODOS los pedidos a Supabase (y la reacción de la página) entre una referencia y el candidato.

Uso: python3 tests/check_stage4_requests.py --ref <árbol> --cand <árbol> [--only mundo,fallos,admin,sesion]
Supabase SIMULADO. Cada pedido se captura dos veces: lo que el código le pasa a fetch (URL, método, headers en orden, cuerpo completo o
largo+SHA-256) y lo que sale del navegador (todos los headers). Por paso se compara la lista ORDENADA y el estado de la página.
En los pasos con 6 hilos de miniaturas en paralelo, si el orden global difiere se exige el mismo multiconjunto, el mismo orden por archivo
y el mismo orden de todo lo que no es Storage (Auth, REST).
"""
import argparse, json, re, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import characterize as C
from playwright.sync_api import sync_playwright

# fetch espiado, UUID determinista y sondeos periódicos (3 s, 15 s, 30 min) disparados a mano para que la cantidad no dependa del reloj
SPY = """(()=>{
 window.__F=[];const f0=window.fetch;
 const hex=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
 window.fetch=function(u,o){if(String(u).includes('.supabase.co')){const b=o&&o.body,e={url:String(u),method:(o&&o.method)||'GET',
   headers:Object.entries((o&&o.headers)||{}),opts:Object.keys(o||{}).sort(),body:null};
   if(typeof b==='string')e.body=b;else if(b){e.body={size:b.size,type:b.type};window.__P.push(b.arrayBuffer().then(hex).then(h=>e.body.sha256=h))}window.__F.push(e)}
  return f0.apply(this,arguments)};
 window.__P=[];let n=0;crypto.randomUUID=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0');
 window.__IV={};const si=window.setInterval;window.setInterval=function(f,d,...r){if(d===3000||d===15000||d===1800000){(window.__IV[d]=window.__IV[d]||[]).push(f);return 0}return si.call(window,f,d,...r)};
})();"""
RID = '11111111-1111-4111-8111-111111111111'
IMG = lambda i: f'{RID}/{i:08d}-0000-4000-8000-000000000000.png'

class Mock:
    def __init__(self): self.net = []; self.reglas = []; self.cleaned = False
    def regla(self, patron, modo, metodo=None, veces=None): self.reglas.append([patron, modo, metodo, veces])
    def __call__(self, route):
        r = route.request; u = r.url; m = r.method
        if m == 'OPTIONS': return route.fulfill(status=204, headers=C.CORS)
        hd = {k: re.sub(r'127\.0\.0\.1:\d+', '127.0.0.1', v) for k, v in r.all_headers().items() if not k.startswith(':')}
        self.net.append({'m': m, 'u': u, 'h': dict(sorted(hd.items()))})
        J = lambda x, st=200: route.fulfill(status=st, json=x, headers=C.CORS)
        for reg in self.reglas:
            p, modo, met, veces = reg
            if re.search(p, u) and (met is None or met == m) and veces != 0:
                if veces: reg[3] -= 1
                if modo == 'abort': return route.abort()
                if modo == 'nojson': return route.fulfill(status=200, body='<html>', headers=C.CORS)
                if isinstance(modo, int): return J({'message': f'error {modo}', 'msg': f'error {modo}'}, modo)
                return J(modo[1])
        path = u.split('.supabase.co', 1)[1]
        if '/rpc/random_images' in path: return J([IMG(i) for i in range(4)])
        if '/rpc/create_request' in path: return J(RID)
        if '/rpc/register_image' in path: return J(True)
        if '/rpc/voting_images' in path: return J([{'img_id': f'v{i}', 'img_path': IMG(20 + i), 'ups': i, 'downs': 0, 'mine': 0} for i in (1, 2)])
        if '/rpc/vote_image' in path: return J('voting')
        if '/object/public/gallery/t/' in path:
            if m == 'HEAD' and '00000002' in path: return route.fulfill(status=200, headers=C.CORS, content_type='image/webp', body='')
            return route.fulfill(status=404, body='{}', headers=C.CORS)
        if '/object/public/gallery/' in path: return route.fulfill(body=C.png(int(path[-14:-4].strip('-/')[-2:] or 1) if path[-6:-4].isdigit() else 3), content_type='image/png', headers=C.CORS)
        if '/storage/v1/object/gallery' in path: return J({'Key': 'ok'})
        if '/auth/v1/token' in path: self.tok = getattr(self, 'tok', 0) + 1; return J({'access_token': f'JWT{self.tok}', 'refresh_token': f'REF{self.tok}'})
        if '/rest/v1/' in path and m != 'GET': return route.fulfill(status=204, headers=C.CORS)
        if '/rest/v1/requests' in path:
            if 'status=eq.pending' in path: return J([{'id': 'req1', 'message': 'Hola, soy X', 'contact': 'x@y', 'created_at': '2026-12-01T10:00:00Z', 'images': [{'count': 2}]}])
            return J([{'id': 'req2', 'message': 'En votación', 'contact': '', 'created_at': '2026-12-01T11:00:00Z', 'images': [{'id': f'i{i}', 'path': IMG(30 + i), 'votes': [{'v': 1}]} for i in (1, 2)]}])
        if 'status=in.(approved,voting)' in path: return J([{'path': IMG(i)} for i in (1, 2, 3)] + [{'path': f'{RID}/a.gif'}])
        if 'status=eq.rejected' in path:
            self.cleaned = not self.cleaned
            return J([{'id': 'r1', 'path': IMG(41)}, {'id': 'r2', 'path': IMG(42)}] if self.cleaned else [])
        if 'request_id=eq.' in path: return J([{'path': IMG(51)}, {'path': IMG(52)}])
        return J([])

class Pagina:
    def __init__(self, R, url, antes=''):
        self.pg = pg = R.page(C.VIEWPORTS['escritorio']); self.mock = Mock(); self.pasos = []; self.avisos = []
        pg.unroute('**/*.supabase.co/**'); pg.route('**/*.supabase.co/**', self.mock)
        pg.add_init_script(SPY + antes)
        pg.on('console', lambda m: m.type == 'warning' and 'supabase' not in m.text and 'GL' not in m.text and self.avisos.append(m.text[:80]))
        pg.on('dialog', lambda d: (self.avisos.append('alert: ' + d.message), d.accept()))
        self.fi = self.ni = 0
    def calma(self, ms=900, tope=20):
        ult, t0, desde = None, time.time(), time.time()
        while time.time() - t0 < tope:
            cur = (len(self.mock.net), self.pg.evaluate('window.__F.length'))
            if cur != ult: ult, desde = cur, time.time()
            elif time.time() - desde > ms / 1000: break
            self.pg.wait_for_timeout(100)
    def js(self, s): return self.pg.evaluate(s)
    def clic(self, sel): self.js(f'document.querySelector({json.dumps(sel)}).click()')
    def tick(self, d): self.js(f'(window.__IV[{d}]||[]).forEach(f=>f())')
    def paso(self, nombre, estado='null', ms=900):
        self.calma(ms)
        self.js('Promise.all(window.__P)')
        f = self.js('window.__F')
        net = self.mock.net
        self.pasos.append({'paso': nombre, 'fetch': f[self.fi:], 'red': net[self.ni:], 'estado': self.js(estado),
                           'errores': list(self.pg.errors), 'avisos': sorted(set(self.avisos))})
        self.fi, self.ni = len(f), len(net)
    def cerrar(self): self.pg.ctx.close(); return self.pasos

def al_mundo(R):
    p = Pagina(R, R.site.url); pg = p.pg; pg.goto(R.site.url); C.door_ready(pg); C.survive(pg)
    pg.wait_for_function("!document.documentElement.classList.contains('lock')", timeout=90000); pg.wait_for_timeout(1500)
    p.paso('entrar', "({cards:document.querySelectorAll('#g .card').length,src:[...document.querySelectorAll('#g img')].map(i=>i.src)})")
    return p

def enviar(p, nombre, archivos=None):
    p.js("document.querySelector('#qd').open||document.querySelector('#upb').click()")
    p.pg.fill('#qm', 'Mensaje de prueba de al menos diez caracteres'); p.pg.fill('#qc', ' prueba@ejemplo.com ')
    p.pg.set_input_files('#qi', archivos or [{'name': 'a.png', 'mimeType': 'image/png', 'buffer': C.png(1)}, {'name': 'b.gif', 'mimeType': 'image/gif', 'buffer': b'GIF89a' + bytes(40)}])
    p.clic('#qb'); p.paso(nombre, "[document.querySelector('#qs').textContent,document.querySelector('#qb').disabled]")

VG = "({texto:document.querySelector('#vg').innerText,n:document.querySelector('#vg').children.length})"

def sc_mundo(R):
    p = al_mundo(R)
    enviar(p, 'peticion_ok')
    p.clic('#vpb'); p.paso('abrir_votacion', VG)
    p.clic('#vg>div:nth-child(1) button:nth-of-type(1)'); p.paso('voto_arriba', VG)
    p.clic('#vg>div:nth-child(1) button:nth-of-type(1)'); p.paso('quitar_voto', VG)
    p.clic('#vg>div:nth-child(2) button:nth-of-type(2)'); p.paso('voto_abajo', VG)
    p.tick(3000); p.paso('sondeo_3s', VG)
    p.mock.regla('rpc/vote_image', ('json', 'approved'), veces=1)
    p.clic('#vg>div:nth-child(1) button:nth-of-type(1)'); p.paso('voto_decide', VG, 1500)
    p.clic('#lupa'); p.paso('lupa_recarga', "document.querySelectorAll('#g .card').length")
    return {'mundo': p.cerrar()}

def sc_fallos(R):
    p = al_mundo(R); m = p.mock
    for nombre, modo in (('500', 500), ('red', 'abort'), ('no_json', 'nojson'), ('vacio', ('json', []))):
        m.reglas = []; m.regla('rpc/random_images', modo); p.clic('#lupa'); p.paso('galeria_' + nombre, "document.querySelectorAll('#g .card').length", 1800)
    for nombre, patron, modo in (('create_500', 'rpc/create_request', 500), ('create_red', 'rpc/create_request', 'abort'), ('create_no_json', 'rpc/create_request', 'nojson'),
                                 ('register_false', 'rpc/register_image', ('json', False)), ('register_401', 'rpc/register_image', 401), ('register_red', 'rpc/register_image', 'abort'),
                                 ('subida_403', 'object/gallery/', 403), ('subida_red', 'object/gallery/', 'abort')):
        m.reglas = []; m.regla(patron, modo); enviar(p, nombre)
    p.js("document.querySelector('#qd').close()")
    m.reglas = []; m.regla('rpc/voting_images', 500); p.clic('#vpb'); p.paso('votacion_500', VG)
    for nombre, modo in (('red', 'abort'), ('no_json', 'nojson')):
        m.reglas = []; m.regla('rpc/voting_images', modo); p.tick(3000); p.paso('votacion_' + nombre, VG)
    m.reglas = []; p.tick(3000); p.paso('votacion_recupera', VG)
    for i, (nombre, modo) in enumerate((('500', 500), ('closed', ('json', 'closed')), ('red', 'abort'))):
        m.reglas = []; m.regla('rpc/vote_image', modo); p.clic('#vg>div:last-child button:nth-of-type(1)'); p.paso('voto_' + nombre, VG, 1500)
    return {'fallos': p.cerrar()}

ADM = "({err:document.querySelector('#adm #err').textContent,app:!document.querySelector('#adm #app').hidden,toast:document.querySelector('#adm #toast').textContent,reqs:document.querySelector('#adm #reqs').innerText,vot:document.querySelector('#adm #vot').innerText,adm:localStorage.getItem('adm')})"

def entrar_admin(p, nombre):
    p.pg.fill('#adm #em', '  A@B.c '); p.pg.fill('#adm #pw', 'clave-falsa'); p.clic('#adm #lf button'); p.paso(nombre, ADM, 2500)

def sc_admin(R):
    p = Pagina(R, R.site.url); pg = p.pg; m = p.mock; pg.goto(R.site.url + '#admin'); pg.wait_for_selector('#adm #login', state='visible'); p.paso('login_visible', ADM)
    m.regla('auth/v1/token', 400); entrar_admin(p, 'clave_mala')
    m.reglas = []; m.regla('auth/v1/token', 'abort'); entrar_admin(p, 'login_sin_red')
    m.reglas = []; m.regla('object/gallery/t/.*00000003', 500, metodo='POST'); entrar_admin(p, 'login_ok_y_miniaturas')
    m.reglas = []
    p.clic('#adm #reqs .ok'); p.paso('aceptar_peticion', ADM)
    p.clic('#adm #reqs .no'); p.paso('rechazar_peticion', ADM)
    p.clic('#adm #vot .grid .card .ok'); p.paso('aprobar_imagen', ADM, 2500)
    p.clic('#adm #vot .grid .card .no'); p.paso('rechazar_imagen', ADM)
    p.clic('#adm #vot .req>.row .ok'); p.paso('aprobar_todas', ADM, 2500)
    p.clic('#adm #vot .req>.row .no'); p.paso('rechazar_todas', ADM)
    p.clic('#adm #mini'); p.paso('boton_miniaturas', ADM, 2500)
    p.clic('#adm #clean'); p.paso('limpiar_rechazadas', ADM)
    m.cleaned = False; m.regla('object/gallery$', 500, metodo='DELETE'); p.clic('#adm #clean'); p.paso('limpiar_falla', ADM)
    m.reglas = []; m.cleaned = False; m.regla('images\\?request_id', 'abort', metodo='GET'); p.clic('#adm #reqs .no'); p.paso('rechazar_sin_red', ADM)
    m.reglas = []; p.clic('#adm #rf'); p.paso('actualizar', ADM)
    p.tick(15000); p.paso('sondeo_15s', ADM)
    p.tick(1800000); p.paso('renovar_30min', ADM)
    p.clic('#adm #rf'); p.paso('actualizar_con_token_nuevo', ADM)
    p.clic('#adm #out'); pg.wait_for_timeout(1500); p.fi = 0; p.paso('cerrar_sesion', ADM)
    return {'admin': p.cerrar()}

def sc_sesion(R):
    res = {}
    previo = ";localStorage.getItem('sembrado')||(localStorage.setItem('sembrado','1'),localStorage.setItem('adm',JSON.stringify({r:'VIEJO'})));"
    for nombre, reglas in (('renueva_al_entrar', []), ('refresh_rechazado', [('auth/v1/token', 400, None, None)]),
                           ('refresh_sin_red', [('auth/v1/token', 'abort', None, None)]),
                           ('401_una_vez', [('rest/v1/requests', 401, None, 1)]), ('401_siempre', [('rest/v1/requests', 401, None, None)]),
                           ('500_listas', [('rest/v1/requests', 500, None, None)]), ('red_listas', [('rest/v1/requests', 'abort', None, None)])):
        p = Pagina(R, R.site.url, antes=previo)
        for r in reglas: p.mock.regla(*r)
        p.pg.goto(R.site.url + '#admin'); p.pg.wait_for_timeout(1000); p.paso('arranque', ADM, 2000)
        if nombre == '401_siempre':
            p.mock.reglas = []; p.mock.regla('rest/v1/requests', 401); p.mock.regla('auth/v1/token', 400); p.clic('#adm #rf'); p.paso('401_y_refresh_rechazado', ADM)
        res['sesion_' + nombre] = p.cerrar()
    return res

SCEN = {'mundo': sc_mundo, 'fallos': sc_fallos, 'admin': sc_admin, 'sesion': sc_sesion}
# (también 'arranque': con sesión guardada lanza las mismas miniaturas en paralelo; qué codifica primero varía entre corridas)
CONCURRENTE = {'arranque', 'login_ok_y_miniaturas', 'aprobar_imagen', 'aprobar_todas', 'boton_miniaturas'}

def correr(root, names, port):
    site = C.Site(root, port); out = {}
    with sync_playwright() as pw:
        R = C.Run(pw, '/tmp/chromium', site, Path('/tmp/st4'), 12345)
        for n in names: out.update(SCEN[n](R))
        R.browser.close()
    site.close(); return out

def por_archivo(l):
    d = {}
    for e in l: d.setdefault(re.sub(r'/t/|\.webp$|\.png$', '/', e.get('url', e.get('u'))), []).append(e.get('method', e.get('m')))
    return d

def sin_storage(l): return [e for e in l if '/storage/' not in e.get('url', e.get('u'))]

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--ref', required=True); ap.add_argument('--cand', required=True)
    ap.add_argument('--only', default=''); ap.add_argument('--dump')
    a = ap.parse_args(); names = a.only.split(',') if a.only else list(SCEN)
    A, B = correr(a.ref, names, 8861), correr(a.cand, names, 8862)
    if a.dump: Path(a.dump).write_text(json.dumps({'ref': A, 'cand': B}, indent=1, ensure_ascii=False))
    bad = 0; J = lambda x: json.dumps(x, sort_keys=True, ensure_ascii=False)
    for sc in A:
        tf = tr = 0; malos = []; reorden = []
        if len(A[sc]) != len(B[sc]): malos.append('cantidad de pasos')
        for x, y in zip(A[sc], B[sc]):
            tf += len(x['fetch']); tr += len(x['red'])
            for k in ('fetch', 'red', 'estado', 'errores', 'avisos'):
                if J(x[k]) == J(y[k]): continue
                if k in ('fetch', 'red') and x['paso'] in CONCURRENTE and sorted(map(J, x[k])) == sorted(map(J, y[k])) and por_archivo(x[k]) == por_archivo(y[k]) and J(sin_storage(x[k])) == J(sin_storage(y[k])):
                    reorden.append(f"{x['paso']}/{k}"); continue
                i = next((i for i, (p, q) in enumerate(zip(x[k], y[k])) if J(p) != J(q)), None) if isinstance(x[k], list) else None
                malos.append(f"{x['paso']}/{k}: " + (f'n={len(x[k])} vs {len(y[k])}; primer distinto {J(x[k][i])[:200]} | {J(y[k][i])[:200]}' if i is not None else f'{J(x[k])[:200]} | {J(y[k])[:200]}'))
        bad += len(malos)
        print(f"{'OK  ' if not malos else 'DIFF'} {sc}: {len(A[sc])} pasos, {tf} llamadas a fetch, {tr} pedidos en la red" + (f' (orden entre hilos distinto: {reorden})' if reorden else ''))
        for l in malos[:12]: print('     ', l)
    print('RESULTADO:', 'IGUALES' if not bad else f'{bad} diferencias'); sys.exit(1 if bad else 0)

if __name__ == '__main__': main()
