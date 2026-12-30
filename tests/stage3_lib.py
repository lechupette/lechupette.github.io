#!/usr/bin/env python3
"""Etapa 3 de la reorganización: definición ÚNICA de la partición de index.html y world.js.

La usan el generador (tools/make_stage3.py) y las verificaciones (verify_stage3_split.py, verify_config_extraction.py).
Todo lo que sigue es texto/datos: nada se ejecuta al importar salvo lecturas de git.

Árbol de partida: commit STAGE2 (etapa 2). Números de línea = los de ese commit.
"""
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STAGE2 = '7e60014'          # último commit de la etapa 2 (antes de partir)
STAGE1 = 'c43d8e8'          # etapa 1 (verify_config_extraction revierte hasta acá)
ORIGINAL = '9b30537'        # sitio original

# ---- world.js -> 12 archivos (nombre, primera línea de world.js) ----
WORLD = [('layers', 1), ('sun', 25), ('lens', 80), ('fish', 194), ('parallax', 209), ('gallery', 247),
         ('requests-voting', 258), ('viewer', 317), ('leaves-fan', 331), ('clear-scene', 358), ('sniper', 367), ('tiles', 500)]
WORLD_PATHS = [f'js/world/{n}.js' for n, _ in WORLD]

# ---- index.html: script3 (líneas 80–262), script4 (línea 281–308) y script5 (líneas 311–428) -> 9 archivos ----
DOOR3 = [('core/audio', 80), ('door/roulette', 99), ('door/chrome-frame', 114), ('door/arms', 151), ('door/enter', 218)]   # termina en la 262
DOOR4 = [('core/wood', None)]
DOOR5 = [('door/angry-cat', 311), ('admin/admin', 327), ('admin/route', 426)]                                             # termina en la 428
DOOR3_PATHS = [f'js/{n}.js' for n, _ in DOOR3]
DOOR4_PATHS = [f'js/{n}.js' for n, _ in DOOR4]
DOOR5_PATHS = [f'js/{n}.js' for n, _ in DOOR5]
DOOR_PATHS = DOOR3_PATHS + DOOR4_PATHS + DOOR5_PATHS    # ORDEN DE EJECUCIÓN de la puerta (= orden original script3 → script4 → script5)

# ---- Cargador atómico (se copia TEXTUALMENTE en enter() y en el arranque de la puerta; las pruebas verifican que son idénticas) ----
# Descarga todo en paralelo (sin efectos); recién con todo en memoria ejecuta, sin ceder el control del navegador entre unidades.
# Cada unidad es un <script> inline cuyo texto es el de los archivos + un sufijo del cargador (marcador de «terminó» + sourceURL).
# MUNDO (sin `grupos`): unidad = un archivo. Éxito = marcador presente Y ningún evento `error` de window durante su ejecución;
#   ante cualquier fallo corta (no ejecuta nada posterior) y rechaza (→ fallo de enter()).
# PUERTA (con `grupos` [5,1,3] = los tres scripts inline originales): unidad = los archivos de un script ORIGINAL concatenados, o sea el texto
#   exacto del script original. Así conserva TODA la semántica del original (hoisting de funciones aunque el script falle a mitad, aborto en el
#   punto del error, los demás scripts siguen). El original ya lanza 3 errores para un baneado (dead() borra #shot): se reportan igual.
#   Solo un fallo de DESCARGA rechaza (→ mensaje «No cargó»).
LOADER = (
    " const cargar=async(rutas,v,grupos)=>{\n"
    "  const textos=await Promise.all(rutas.map(async p=>{const r=await fetch(p+'?v='+v);if(!r.ok)throw new Error('descarga '+p+' '+r.status);return r.text()}));\n"
    "  const unidades=[],nombres=[];\n"
    "  if(grupos){let a=0;grupos.forEach(g=>{unidades.push(textos.slice(a,a+g).join(''));nombres.push(rutas[a]);a+=g})}\n"
    "  else textos.forEach((t,i)=>{unidades.push(t);nombres.push(rutas[i])});\n"
    "  const errs=[],h=e=>errs.push(e);addEventListener('error',h);\n"
    "  try{for(let i=0;i<unidades.length;i++){\n"
    "   const x=document.createElement('script'),n=errs.length;\n"
    "   x.textContent=unidades[i]+'\\n;document.currentScript.dataset.ok=1\\n//# sourceURL='+nombres[i];\n"
    "   document.body.append(x);\n"
    "   if(!grupos&&(x.dataset.ok!=='1'||errs.length>n))throw new Error('ejecución '+nombres[i])}}\n"
    "  finally{removeEventListener('error',h)}};\n"
)

# ---- Edición de enter() (js/door/enter.js): únicas dos sustituciones sobre el texto original ----
ENTER_OLD1 = " const s=document.createElement('script');s.src=PARALLAX_CONFIG.rutas.world+'?v='+WORLD_V;\n"
ENTER_NEW1 = " const s={};\n" + LOADER
ENTER_OLD2 = " document.body.append(s)}\n"
ENTER_NEW2 = " cargar(PARALLAX_CONFIG.rutas.mundo,WORLD_V).then(s.onload,s.onerror)}\n"

# ---- Arranque de la puerta (al final del <body>, donde estaba script5) ----
BOOT = (
    "<script>(()=>{\n" + LOADER +
    " cargar(PARALLAX_CONFIG.rutas.puerta,PARALLAX_CONFIG.worldV,[5,1,3]).catch(e=>{console.error(e);const o=document.getElementById('ov');o.classList.add('ready');"
    "o.innerHTML='<div><h1>BANG.</h1><p>No cargó. Revisá tu conexión.</p><button id=\"rl\" style=\"margin-top:22px\">Reintentar</button></div>';"
    "document.getElementById('rl').onclick=()=>location.reload()})})()\n"
    "</script>"
)

CONFIG_TAG_OLD = 'src="config.js?v=1"'
CONFIG_TAG_NEW = 'src="config.js?v=2"'


def git_show(path, rev=STAGE2):
    return subprocess.run(['git', 'show', f'{rev}:{path}'], cwd=ROOT, capture_output=True, check=True).stdout.decode('utf-8')


def split_world(text):
    L = text.split('\n')
    starts = [s for _, s in WORLD] + [len(L) + 1]
    out = []
    for i, (n, s) in enumerate(WORLD):
        t = '\n'.join(L[s - 1:starts[i + 1] - 1]) + ('\n' if i < len(WORLD) - 1 else '')
        out.append((f'js/world/{n}.js', t))
    assert ''.join(t for _, t in out) == text, 'la concatenación de las partes de world.js no reproduce el original'
    return out


def split_index(text):
    """Devuelve (nuevo_index_html, [(ruta, texto)] de la puerta en orden de ejecución). Parte del texto de la etapa 2."""
    L = text.split('\n')
    assert L[78] == '<script>' and L[262] == '</script><div id="adm">' and L[280].startswith('<script>// ---- Marco de madera')
    assert L[308] == '</script>' and L[309] == '<script>' and L[428] == '</script>' and L[429] == '</body></html>'
    lines = lambda a, b: '\n'.join(L[a - 1:b])           # líneas a..b inclusive
    parts = []
    b3 = [s for _, s in DOOR3] + [263]
    for i, (n, s) in enumerate(DOOR3):
        t = lines(s, b3[i + 1] - 1) + '\n'
        if i == 0: t = '\n' + t                           # el salto de línea que sigue a <script> forma parte del texto del script
        parts.append((f'js/{n}.js', t))
    parts.append(('js/core/wood.js', L[280][len('<script>'):] + '\n' + lines(282, 308) + '\n'))
    b5 = [s for _, s in DOOR5] + [429]
    for i, (n, s) in enumerate(DOOR5):
        t = lines(s, b5[i + 1] - 1) + '\n'
        if i == 0: t = '\n' + t
        parts.append((f'js/{n}.js', t))
    # enter(): dos sustituciones documentadas
    for k, (p, t) in enumerate(parts):
        if p == 'js/door/enter.js':
            assert t.count(ENTER_OLD1) == 1 and t.count(ENTER_OLD2) == 1
            parts[k] = (p, t.replace(ENTER_OLD1, ENTER_NEW1).replace(ENTER_OLD2, ENTER_NEW2))
    P1 = '\n'.join(L[:78]) + '\n'
    assert P1.count(CONFIG_TAG_OLD) == 1
    P1 = P1.replace(CONFIG_TAG_OLD, CONFIG_TAG_NEW)
    mid1 = '<div id="adm">\n' + '\n'.join(L[263:280]) + '\n'
    suffix = '\n' + '\n'.join(L[429:])
    return P1 + mid1 + BOOT + suffix, parts


def reconstruct(root):
    """A partir de los archivos NUEVOS (index.html + js/**) reconstruye el texto de index.html y world.js de la etapa 2, sin mirar git."""
    root = Path(root)
    rd = lambda p: (root / p).read_bytes().decode('utf-8')
    world = ''.join(rd(p) for p in WORLD_PATHS)
    parts = {p: rd(p) for p in DOOR_PATHS}
    en = parts['js/door/enter.js']
    assert en.count(ENTER_NEW1) == 1 and en.count(ENTER_NEW2) == 1, 'enter.js no tiene las dos sustituciones esperadas'
    parts['js/door/enter.js'] = en.replace(ENTER_NEW1, ENTER_OLD1).replace(ENTER_NEW2, ENTER_OLD2)
    s3 = ''.join(parts[p] for p in DOOR3_PATHS)
    s4 = ''.join(parts[p] for p in DOOR4_PATHS)
    s5 = ''.join(parts[p] for p in DOOR5_PATHS)
    idx = rd('index.html')
    assert idx.count(BOOT) == 1 and idx.count('<div id="adm">') == 1
    b = idx.index(BOOT); a = idx.index('<div id="adm">')
    P1, mid1, suffix = idx[:a], idx[a:b], idx[b + len(BOOT):]
    assert P1.count(CONFIG_TAG_NEW) == 1
    P1 = P1.replace(CONFIG_TAG_NEW, CONFIG_TAG_OLD)
    orig_idx = P1 + '<script>' + s3 + '</script>' + mid1 + '<script>' + s4 + '</script>\n<script>' + s5 + '</script>' + suffix
    return orig_idx, world
