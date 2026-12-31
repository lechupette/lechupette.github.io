#!/usr/bin/env python3
"""Verifica que la etapa 3 (partición de index.html y world.js en archivos clásicos) fue puramente estructural. SIN abrir el navegador.

1. Reversibilidad: reconstruyendo index.html y world.js a partir de los archivos NUEVOS (invirtiendo las únicas sustituciones documentadas)
   se obtiene EXACTAMENTE el texto de la etapa 2 (STAGE2). verify_config_extraction.py continúa la cadena hasta la etapa 1 (c43d8e8).
2. Archivos y orden de carga: js/ contiene exactamente los 21 archivos del manifiesto; config.js los lista en orden de ejecución; world.js se conserva como archivo de COMPATIBILIDAD congelado (byte a byte == 9b30537, D19) y el código nuevo no lo pide;
   script1 y script2 siguen inline en <head>, config.js se carga antes del arranque; el único script inline del <body> es el arranque de la puerta
   (al final); no queda código duplicado inline.
3. Cargador: la copia de enter.js y la de index.html son idénticas; los grupos [5,1,3] coinciden con los 3 scripts originales.
4. Sintaxis: cada archivo del mundo y cada unidad de la puerta (los archivos de un script original concatenados) parsea como script clásico.
5. Globales: el conjunto (nombre, tipo) de nombres de nivel superior es IDÉNTICO antes y después; ningún nombre queda declarado en dos unidades
   (colisiones let/const/class/function/var); los nombres de tests/fixtures/globales.json existen.
6. Referencias hacia adelante: toda referencia desde una unidad a un nombre declarado en una unidad POSTERIOR debe estar en la lista blanca y
   ejecutarse de forma diferida (dentro de un manejador), nunca de forma síncrona (allí el hoisting entre archivos no existe).
Requiere node + `npm i acorn eslint-scope` (variable PARALLAX_NODE_MODULES, por defecto /tmp/br/node_modules). Sin eso FALLA (no se omite en silencio).
Uso (desde la raíz del repo): python3 tests/verify_stage3_split.py
"""
import json, re, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import stage3_lib as S
import stage4_lib as S4
# Etapa 4: estas comprobaciones prueban LA ETAPA 3, así que corren sobre una copia con la etapa 4 deshecha (verify_stage4.py prueba el árbol actual).
ROOT = S4.vista_etapa3(S.ROOT) if S4.hay_etapa4(S.ROOT) else S.ROOT
ok = True
def check(msg, cond):
    global ok; ok &= bool(cond); print(('OK   ' if cond else 'FALLA'), msg)
rd = lambda p: (ROOT / p).read_bytes().decode('utf-8')

# ---------- 1) reversibilidad ----------
idx2, w2 = S.git_show('index.html'), S.git_show('world.js')
idx_r, w_r = S.reconstruct(ROOT)
check(f'index.html reconstruido desde los archivos nuevos == etapa 2 ({S.STAGE2}), byte a byte', idx_r == idx2)
check(f'world.js reconstruido (concatenando los 12 archivos) == etapa 2 ({S.STAGE2}), byte a byte', w_r == w2)
check('la concatenación de js/world/*.js en orden de carga es EXACTAMENTE world.js original (sin sustituciones)', ''.join(rd(p) for p in S.WORLD_PATHS) == w2)

# ---------- 2) archivos y orden de carga ----------
found = sorted(str(p.relative_to(ROOT)) for p in (ROOT / 'js').rglob('*') if p.is_file())
check('js/ contiene exactamente los 21 archivos del manifiesto (ni más ni menos)', found == sorted(S.WORLD_PATHS + S.DOOR_PATHS) and len(found) == 21)
# D19 (cambia la especificación anterior «world.js ya no existe», que dejaba sin servicio a los index.html viejos en caché/pestañas abiertas):
check('world.js es el archivo de COMPATIBILIDAD congelado: byte a byte idéntico a 9b30537 (D19), para los index.html anteriores a la etapa 3', (ROOT / 'world.js').exists() and rd('world.js') == S.git_show('world.js', S.ORIGINAL))
_pat = re.compile('[' + chr(39) + chr(34) + chr(96) + '/]world\\.js|world\\.js\\?')
_req = [p for p in ['index.html', 'config.js'] + sorted(str(x.relative_to(ROOT)) for x in (ROOT / 'js').rglob('*.js')) if _pat.search(rd(p))]
check('el código nuevo NO pide world.js (solo lo piden las páginas viejas): ni index.html, ni config.js, ni js/**' + (f' -> {_req}' if _req else ''), not _req)
cfg = json.loads(subprocess.run(['node', '-e', "global.window={};require('vm').runInThisContext(require('fs').readFileSync('config.js','utf8'));"
    "const c=window.PARALLAX_CONFIG;const fz=o=>Object.isFrozen(o)&&Object.values(o).every(v=>typeof v!=='object'||v===null||fz(v));"
    "console.log(JSON.stringify({c,frozen:fz(c)}))"], cwd=ROOT, capture_output=True, check=True).stdout)
c = cfg['c']
check('config.js: rutas.puerta == manifiesto (orden de ejecución)', c['rutas']['puerta'] == S.DOOR_PATHS)
check('config.js: rutas.mundo == manifiesto (orden de ejecución)', c['rutas']['mundo'] == S.WORLD_PATHS)
check("config.js: ya no tiene la clave rutas.world; worldV sin cambios", 'world' not in c['rutas'] and c['worldV'] == re.findall(r"const WORLD_V='([^']+)'", S.git_show('index.html', S.ORIGINAL))[0])
check('config.js congelado (profundo, incluidas las listas)', cfg['frozen'])
h = rd('index.html')
blocks = re.findall(r'<script(?: [^>]*)?>.*?</script>', h, re.S)
o_blocks = re.findall(r'<script(?: [^>]*)?>.*?</script>', idx2, re.S)
check('index.html: scripts 1 y 2 (inline en <head>) y config.js idénticos a la etapa 2 y en el mismo orden',
      blocks[0] == o_blocks[0] and blocks[1] == o_blocks[1] and blocks[2].replace('?v=2', '?v=1') == o_blocks[2] and h.index(blocks[1]) < h.index(blocks[2]) < h.index('</head>'))
check('index.html: tras config.js queda UN solo script inline (el arranque de la puerta) y es el último elemento del <body>', len(blocks) == 4 and blocks[3] == S.BOOT and h.rstrip().endswith(S.BOOT + '\n</body></html>'))
check('index.html: el arranque de la puerta viene después del marcado del panel admin (DOM completo)', h.index('<div id="adm">') < h.index(S.BOOT) and 'id="alb"' in h[:h.index(S.BOOT)])
check('sin scripts inline duplicados: ningún archivo js/ aparece dentro de index.html', all(rd(p)[:300].strip() not in h for p in S.DOOR_PATHS + S.WORLD_PATHS))
check('orden: archivos de la puerta = script3 → script4 → script5 originales (5 + 1 + 3)', S.DOOR_PATHS == S.DOOR3_PATHS + S.DOOR4_PATHS + S.DOOR5_PATHS and (len(S.DOOR3), len(S.DOOR4), len(S.DOOR5)) == (5, 1, 3))

# ---------- 3) cargador ----------
check('el cargador de enter.js es TEXTUALMENTE idéntico al del arranque de la puerta', S.LOADER in rd('js/door/enter.js') and S.LOADER in h)
check('el arranque pasa los grupos [5,1,3] = tamaños de los scripts originales', 'puerta,PARALLAX_CONFIG.worldV,[5,1,3])' in h)
check('enter() llama al cargador SIN grupos (mundo: estricto, una unidad por archivo)', 'cargar(PARALLAX_CONFIG.rutas.mundo,WORLD_V).then(s.onload,s.onerror)' in rd('js/door/enter.js'))

# ---------- 4-6) análisis estático con acorn/eslint-scope ----------
def analyze(units):
    p = subprocess.run(['node', str(HERE / 'tools' / 'analyze_units.mjs')], input=json.dumps({'units': units}).encode(), capture_output=True)
    if p.returncode: print('FALLA  analizador:', p.stderr.decode()[-400:]); sys.exit(2)
    return json.loads(p.stdout)
group = lambda paths: ''.join(rd(p) for p in paths)
new_units = [{'name': p, 'text': rd(p)} for p in S.WORLD_PATHS] + [
    {'name': 'puerta:script3', 'text': group(S.DOOR3_PATHS)}, {'name': 'puerta:script4', 'text': group(S.DOOR4_PATHS)}, {'name': 'puerta:script5', 'text': group(S.DOOR5_PATHS)}]
inl = re.findall(r'<script>(.*?)</script>', idx2, re.S)           # [script1, script2, script3, script4, script5] del original
old_units = [{'name': 'world.js', 'text': w2}] + [{'name': f'script{i + 1}', 'text': t} for i, t in enumerate(inl)]
new_res, old_res = analyze(new_units), analyze(old_units)
check('las 15 unidades nuevas (12 del mundo + 3 de la puerta) parsean como script clásico', len(new_res) == 15)
new_inline = [{'name': f'script{i + 1}', 'text': t} for i, t in enumerate(re.findall(r'<script>(.*?)</script>', h, re.S)[:2])]
new_res += analyze(new_inline)                                    # script1 y script2 siguen inline
nm = lambda res, pick: sorted((d['name'], d['kind']) for u in res if pick(u['name']) for d in u['declared'])
old_names = nm(old_res, lambda n: True); new_names = nm(new_res, lambda n: True)
check(f'mismo conjunto de nombres globales de nivel superior (nombre, tipo) antes y después: {len(old_names)} nombres', old_names == new_names)
seen = {}
for u in new_res:
    for d in u['declared']: seen.setdefault(d['name'], []).append(u['name'])
dup = {k: v for k, v in seen.items() if len(v) > 1}
check('colisiones: ningún nombre de nivel superior (let/const/class/function/var) declarado en más de una unidad' + (f' -> {dup}' if dup else ''), not dup)
fx = json.loads((HERE / 'fixtures' / 'globales.json').read_text())
declared = {n for n, _ in new_names}
check('todos los nombres de tests/fixtures/globales.json existen como declaraciones de nivel superior', set(fx['globales_nivel_superior']) <= declared)
check('window.__Q (script2 inline) y window.updateLens (lens.js) siguen asignándose', 'window.__Q' in rd('index.html') and 'window.updateLens' in rd('js/world/lens.js'))
where = {}
for u in new_res:
    for d in u['declared']: where[d['name']] = u['name']
ORDER = [u['name'] for u in new_res if u['name'].startswith('js/world/')]
ORDER_D = ['puerta:script3', 'puerta:script4', 'puerta:script5']
WL = {('js/world/lens.js', 'toggleScene'), ('js/world/requests-voting.js', 'openLb'), ('js/world/requests-voting.js', 'closeLb'), ('js/world/requests-voting.js', 'toggleScene')}
fwd, sync_bad = set(), []
for order in (ORDER, ORDER_D):
    pos = {n: i for i, n in enumerate(order)}
    for u in new_res:
        if u['name'] not in pos: continue
        for r in u['refs']:
            dn = where.get(r['name'])
            if dn in pos and pos[dn] > pos[u['name']]:
                fwd.add((u['name'], r['name']))
                if r['sync']: sync_bad.append((u['name'], r['name'], r['line']))
check(f'referencias hacia adelante == lista blanca exacta ({len(WL)}): ' + ', '.join(f'{a.split("/")[-1]}→{b}' for a, b in sorted(WL)) + (f' | encontradas: {sorted(fwd)}' if fwd != WL else ''), fwd == WL)
check('ninguna referencia hacia adelante se ejecuta de forma síncrona (todas diferidas, dentro de manejadores)' + (f' -> {sync_bad}' if sync_bad else ''), not sync_bad)
tot = sum((ROOT / p).stat().st_size for p in S.WORLD_PATHS + S.DOOR_PATHS)
print(f'INFO  21 archivos js/ = {tot} bytes; pedidos extra al cargar: +11 (mundo 1→12) y +9 (puerta: 3 scripts inline → 9 archivos) = +20')
print('RESULTADO:', 'ESTRUCTURAL (sin cambios de contenido)' if ok else 'HAY DIFERENCIAS'); sys.exit(0 if ok else 1)
