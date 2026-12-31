#!/usr/bin/env python3
"""Verifica que la etapa 2 (config.js) fue puramente estructural, sin abrir el navegador.

1. Valores: los literales originales (URL, key, WORLD_V, rutas) == los de config.js; y los pares URL/key de index.html y world.js eran idénticos entre sí
   (es decir, la duplicación que se elimina era una duplicación real, no dos configuraciones distintas).
2. Reversibilidad: aplicando al revés la tabla de sustituciones sobre index.html / world.js nuevos se obtiene EXACTAMENTE el texto de la etapa 1 (c43d8e8).
3. No quedan literales de URL/key en index.html ni world.js; config.js se carga antes del primer uso.
Uso (desde la raíz del repo): python3 tests/verify_config_extraction.py
"""
import json, re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
import stage3_lib as S3
import stage4_lib as S4
# Etapa 4: se deshace primero la etapa 4 sobre una copia temporal y la cadena 3 → 2 → 1 sigue igual.
if S4.hay_etapa4(ROOT): ROOT_GIT, ROOT = ROOT, S4.vista_etapa3(ROOT)
else: ROOT_GIT = ROOT
# Etapa 3: si el árbol está partido (js/world existe), index.html y world.js se RECONSTRUYEN desde los archivos nuevos (invirtiendo las sustituciones de la
# etapa 3, ver verify_stage3_split.py) y de ahí se sigue la cadena de reversión de la etapa 2 hasta la etapa 1, igual que antes.
SPLIT = (ROOT / 'js' / 'world').exists()
CUR = dict(zip(('index.html', 'world.js'), S3.reconstruct(ROOT))) if SPLIT else None
BASE = 'c43d8e8'   # commit de la etapa 1 (index.html sin CSS inline; world.js idéntico a 9b30537)
C = 'PARALLAX_CONFIG'
URL = "'https://yntydgijvqfljotkmrwj.supabase.co'"; KEY = "'sb_publishable_0RMkaYRnG_xiTOxkmRhuSA_DtfDpvLf'"
IDX = [
 ("</script></head><body>", '</script><script src="config.js?v=1"></script></head><body>', 1),
 ("const WORLD_V='1797634580';", f"const WORLD_V={C}.worldV;", 1),
 ("s.src='world.js?v='+WORLD_V;", f"s.src={C}.rutas.world+'?v='+WORLD_V;", 1),
 (f"const SB={URL},KEY={KEY};", f"const SB={C}.supabase.url,KEY={C}.supabase.key;", 1),
 ("const PUB=p=>`${SB}/storage/v1/object/public/gallery/${p}`;", f"const PUB=p=>`${{SB}}${{{C}.rutas.storagePublic}}${{p}}`;", 1),
 ("api('/storage/v1/object/gallery',{method:'DELETE'", f"api({C}.rutas.storageBucket,{{method:'DELETE'", 2),
 ("api('/storage/v1/object/gallery/'+THUMB(p)", f"api({C}.rutas.storageBucket+'/'+THUMB(p)", 1),
]
WJS = [
 (f"const SB={URL},KEY={KEY},H={{apikey:KEY}};", f"const SB={C}.supabase.url,KEY={C}.supabase.key,H={{apikey:KEY}};", 1),
 ("const GU=p=>`${SB}/storage/v1/object/public/gallery/${p}`,", f"const GU=p=>`${{SB}}${{{C}.rutas.storagePublic}}${{p}}`,", 1),
 ("`${SB}/rest/v1/rpc/random_images`", f"`${{SB}}${{{C}.rutas.rpc}}random_images`", 1),
 ("`${SB}/rest/v1/rpc/${f}`", f"`${{SB}}${{{C}.rutas.rpc}}${{f}}`", 1),
 ("`${SB}/storage/v1/object/gallery/${p}`", f"`${{SB}}${{{C}.rutas.storageBucket}}/${{p}}`", 1),
]
def git_show(f): return subprocess.run(['git', 'show', f'{BASE}:{f}'], cwd=ROOT_GIT, capture_output=True, check=True).stdout.decode('utf-8')
def read(f): return CUR[f] if SPLIT else (ROOT / f).read_bytes().decode('utf-8')
ok = True
def check(msg, cond):
    global ok; ok &= bool(cond); print(('OK   ' if cond else 'FALLA'), msg)

cfg = json.loads(subprocess.run(['node', '-e', "global.window={};require('vm').runInThisContext(require('fs').readFileSync('config.js','utf8'));const c=window.PARALLAX_CONFIG;const fz=o=>Object.isFrozen(o)&&Object.values(o).every(v=>typeof v!=='object'||fz(v));console.log(JSON.stringify({c,frozen:fz(c)}))"], cwd=ROOT, capture_output=True, check=True).stdout)
c = cfg['c']
oi, ow = git_show('index.html'), git_show('world.js')
# 1) valores
pair = lambda s: re.findall(r"const SB='([^']+)',KEY='([^']+)'", s)
check('los pares URL/key originales de index.html y world.js eran idénticos entre sí', pair(oi) == pair(ow) and len(pair(oi)) == 1 and len(pair(ow)) == 1)
check('URL y key de config.js == originales', pair(oi)[0] == (c['supabase']['url'], c['supabase']['key']))
check('WORLD_V de config.js == original', re.findall(r"const WORLD_V='([^']+)'", oi) == [c['worldV']])
check("rutas de config.js == fragmentos originales", all(v in (oi + ow) for v in (c['rutas']['rpc'], c['rutas']['storagePublic'], c['rutas']['storageBucket'])) and "'world.js?v='" in oi and (('world' not in c['rutas']) if SPLIT else c['rutas']['world'] == 'world.js'))
check('config.js congelado (Object.freeze profundo)', cfg['frozen'])
# 2) reversibilidad
for f, table, orig in (('index.html', IDX, oi), ('world.js', WJS, ow)):
    s = read(f)
    for old, new, n in table:
        check(f'{f}: «{new[:58]}…» aparece {n} vez/veces', s.count(new) == n)
        s = s.replace(new, old)
    check(f'{f}: revirtiendo la tabla se obtiene EXACTAMENTE el texto de la etapa 1 ({BASE})', s == orig)
# 3) sin literales; orden de carga
for f in ('index.html', 'world.js'):
    check(f'{f}: sin literales de URL/key de Supabase' + (' (texto reconstruido)' if SPLIT else ''), 'supabase.co' not in read(f) and 'sb_publishable' not in read(f))
if SPLIT:
    check('js/**: sin literales de URL/key de Supabase', all('supabase.co' not in p.read_text(encoding='utf-8') and 'sb_publishable' not in p.read_text(encoding='utf-8') for p in (ROOT / 'js').rglob('*.js')))
h = read('index.html')
check('config.js se carga antes del primer uso de PARALLAX_CONFIG', h.index('src="config.js?v=1"') < h.index(C))
check('world.js no define PARALLAX_CONFIG (solo la usa)', 'PARALLAX_CONFIG=' not in read('world.js') and 'PARALLAX_CONFIG =' not in read('world.js'))
print('RESULTADO:', 'ESTRUCTURAL (sin cambios de contenido)' if ok else 'HAY DIFERENCIAS'); sys.exit(0 if ok else 1)
