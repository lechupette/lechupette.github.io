#!/usr/bin/env python3
"""Verifica la etapa 4 (cliente Supabase compartido) sin navegador, sobre el árbol ACTUAL.

1. Alcance: deshaciendo las sustituciones de stage4_lib.TABLA se obtiene byte a byte la etapa 3; nada más cambió en el sitio.
2. Carga: el cliente es la primera unidad de la puerta, se declara una sola vez y el mundo no lo vuelve a pedir.
3. Centralización: solo supa.js usa URL, key, prefijos de RPC/Storage y los headers de autenticación; fetch solo donde se espera.
4. Globales: desaparecen SB, KEY y H, aparece SUPA; sin colisiones ni referencias a los nombres quitados.
5. world.js sigue idéntico a 9b30537 y no depende del cliente.
Requiere node + `npm i acorn eslint-scope`. Uso (desde la raíz del repo): python3 tests/verify_stage4.py
"""
import json, re, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import stage3_lib as S3, stage4_lib as S
ROOT = S.ROOT
ok = True
def check(msg, cond):
    global ok; ok &= bool(cond); print(('OK   ' if cond else 'FALLA'), msg)
rd = lambda p, r=ROOT: (r / p).read_bytes().decode('utf-8')
old = lambda p: S3.git_show(p, S.STAGE3)

# 1) alcance
v = S.vista_etapa3()
for a in S.TABLA: check(f'{a}: deshaciendo la etapa 4 == {S.STAGE3}, byte a byte', rd(a, v) == old(a))
ls = subprocess.run(['git', 'ls-tree', '-r', '--name-only', S.STAGE3], cwd=ROOT, capture_output=True, check=True, text=True).stdout.split()
sitio = [p for p in ls if not p.startswith(('tests/', 'project_memory/'))]
otros = [p for p in sitio if p not in S.TABLA and (ROOT / p).read_bytes() != subprocess.run(['git', 'show', f'{S.STAGE3}:{p}'], cwd=ROOT, capture_output=True, check=True).stdout]
check(f'los otros {len(sitio) - len(S.TABLA)} archivos del sitio son idénticos a {S.STAGE3}' + (f' -> {otros}' if otros else ''), not otros)
js = sorted(str(p.relative_to(ROOT)) for p in (ROOT / 'js').rglob('*') if p.is_file())
check('en js/ el único archivo nuevo es el cliente', js == sorted([p for p in ls if p.startswith('js/')] + [S.NUEVO]))

# 2) carga
cfg = json.loads(subprocess.run(['node', '-e', "global.window={};require('vm').runInThisContext(require('fs').readFileSync('config.js','utf8'));console.log(JSON.stringify(window.PARALLAX_CONFIG))"], cwd=ROOT, capture_output=True, check=True).stdout)
puerta, mundo, h = cfg['rutas']['puerta'], cfg['rutas']['mundo'], rd('index.html')
check('el cliente es el PRIMER archivo de la puerta y figura una sola vez', puerta[0] == S.NUEVO and puerta.count(S.NUEVO) == 1 and S.NUEVO not in mundo)
check('el arranque usa grupos [1,5,1,3] y suman la cantidad de archivos', 'PARALLAX_CONFIG.worldV,[1,5,1,3])' in h and sum([1, 5, 1, 3]) == len(puerta))
check('cambiaron los cache-busters (worldV y config.js?v=3)', cfg['worldV'] == S.V_NEW != S.V_OLD and 'src="config.js?v=3"' in h)
check('el cargador de enter.js sigue siendo idéntico al de index.html', S3.LOADER in h and S3.LOADER in rd('js/door/enter.js'))
todo = {p: rd(p) for p in js}
check('SUPA se declara exactamente una vez', sum(len(re.findall(r'\b(?:const|let|var)\s+SUPA\b', t)) for t in list(todo.values()) + [h]) == 1)

# 3) centralización
resto = {p: t for p, t in todo.items() if p != S.NUEVO} | {'index.html': h}
for nombre, pat in [('URL/key de config', r'\.supabase\b'), ('prefijos rpc/Storage de config', r'rutas\.(rpc|storage)'),
                    ('headers de autenticación', r'apikey|Authorization|Bearer'), ('rutas RPC/Auth/Storage escritas a mano', r'/rest/v1/rpc|/auth/v1|/storage/v1'),
                    ('literales del proyecto Supabase', r'supabase\.co|sb_publishable')]:
    donde = [p for p, t in resto.items() if re.search(pat, t)]
    check(f'fuera del cliente no hay {nombre}' + (f' -> {donde}' if donde else ''), not donde)
fetches = {p: len(re.findall(r'\bfetch\(', t)) for p, t in (todo | {'index.html': h}).items() if re.search(r'\bfetch\(', t)}
check(f'fetch solo en el cliente, el cargador de código y el sonido: {fetches}', fetches == {S.NUEVO: 2, 'js/door/enter.js': 1, 'js/core/audio.js': 1, 'index.html': 1})

# 4) globales
def analyze(units):
    p = subprocess.run(['node', str(HERE / 'tools' / 'analyze_units.mjs')], input=json.dumps({'units': units}).encode(), capture_output=True, check=True)
    return json.loads(p.stdout)
def unidades(r, conf_puerta, grupos):
    out, a = [{'name': p, 'text': rd(p, r)} for p in mundo], 0
    for i, g in enumerate(grupos): out.append({'name': f'puerta{i}', 'text': ''.join(rd(p, r) for p in conf_puerta[a:a + g])}); a += g
    return out
nuevo, viejo = analyze(unidades(ROOT, puerta, [1, 5, 1, 3])), analyze(unidades(v, puerta[1:], [5, 1, 3]))
nombres = lambda res: [d['name'] for u in res for d in u['declared']]
a, b = set(nombres(viejo)), set(nombres(nuevo))
check(f'globales: solo se quitan SB, KEY, H y solo se agrega SUPA (quitados {sorted(a - b)}, agregados {sorted(b - a)})', a - b == {'SB', 'KEY', 'H'} and b - a == {'SUPA'})
check('ningún nombre de nivel superior declarado dos veces', len(nombres(nuevo)) == len(b))
malas = [(u['name'], r['name'], r['line']) for u in nuevo for r in u['refs'] if r['name'] in ('SB', 'KEY', 'H')]
check('ninguna referencia libre a SB, KEY o H' + (f' -> {malas}' if malas else ''), not malas)

# 5) compatibilidad
w = (ROOT / 'world.js').read_bytes()
check('world.js idéntico byte a byte a 9b30537', w == subprocess.run(['git', 'show', '9b30537:world.js'], cwd=ROOT, capture_output=True, check=True).stdout)
check('world.js no menciona SUPA ni el cliente', b'SUPA' not in w and b'supa.js' not in w)
print('RESULTADO:', 'ETAPA 4 VERIFICADA' if ok else 'HAY DIFERENCIAS'); sys.exit(0 if ok else 1)
