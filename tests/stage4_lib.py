#!/usr/bin/env python3
"""Etapa 4 (cliente Supabase compartido): definición ÚNICA de lo que cambió respecto de la etapa 3 (commit STAGE3).

El cliente (js/core/supa.js) es el único archivo nuevo. Los demás cambios son las sustituciones exactas de TABLA.
`vista_etapa3()` deshace todo sobre una copia temporal: así las verificaciones de las etapas 2 y 3 siguen comparando byte a byte.
"""
import shutil, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STAGE3 = 'ddb13c2'
NUEVO = 'js/core/supa.js'
C = 'PARALLAX_CONFIG'
V_OLD, V_NEW = '1797634580', '1798733784'

# archivo -> [(texto en la etapa 3, texto en la etapa 4, veces)]
TABLA = {
 'config.js': [
  ("  puerta:Object.freeze([\n   'js/core/audio.js',\n", "  puerta:Object.freeze([\n   'js/core/supa.js',\n   'js/core/audio.js',\n", 1),
  (f"worldV:'{V_OLD}'", f"worldV:'{V_NEW}'", 1),
 ],
 'index.html': [
  ('src="config.js?v=2"', 'src="config.js?v=3"', 1),
  ('PARALLAX_CONFIG.worldV,[5,1,3])', 'PARALLAX_CONFIG.worldV,[1,5,1,3])', 1),
 ],
 'js/world/gallery.js': [
  (f"const SB={C}.supabase.url,KEY={C}.supabase.key,H={{apikey:KEY}};\n", "", 1),
  (f"const GU=p=>`${{SB}}${{{C}.rutas.storagePublic}}${{p}}`,TU=", "const GU=SUPA.publica,TU=", 1),
  (f"const r=await fetch(`${{SB}}${{{C}.rutas.rpc}}random_images`,{{method:'POST',headers:{{...H,'Content-Type':'application/json'}},body:JSON.stringify({{n:[10,18,32][__Q.t]}})}});",
   "const r=await SUPA.rpc('random_images',{n:[10,18,32][__Q.t]});", 1),
 ],
 'js/world/requests-voting.js': [
  (f"const rpc=(f,b)=>fetch(`${{SB}}${{{C}.rutas.rpc}}${{f}}`,{{method:'POST',headers:{{...H,'Content-Type':'application/json'}},body:JSON.stringify(b)}}).then(r=>r.json());",
   "const rpc=(f,b)=>SUPA.rpc(f,b).then(r=>r.json());", 1),
  (f"const r=await fetch(`${{SB}}${{{C}.rutas.storageBucket}}/${{p}}`,{{method:'POST',headers:{{...H,'Content-Type':f.type}},body:f}});",
   "const r=await SUPA.subir(p,f);", 1),
 ],
 'js/admin/admin.js': [
  (f"const SB={C}.supabase.url,KEY={C}.supabase.key;\n", "", 1),
  ("const H=()=>({apikey:KEY,Authorization:'Bearer '+T,'Content-Type':'application/json'});\n", "", 1),
  (f"const PUB=p=>`${{SB}}${{{C}.rutas.storagePublic}}${{p}}`;", "const PUB=SUPA.publica;", 1),
  ("const auth=async(b,t)=>(await fetch(`${SB}/auth/v1/token?grant_type=${t}`,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(b)})).json();",
   "const auth=async(b,t)=>(await SUPA.token(t,b)).json();", 1),
  ("const go=()=>fetch(SB+u,{...o,headers:{...H(),...(o.headers||{})}});", "const go=()=>SUPA.conSesion(T,u,o);", 1),
  (f"api({C}.rutas.storageBucket,{{method:'DELETE'", "api(SUPA.bucket,{method:'DELETE'", 2),
  (f"api({C}.rutas.storageBucket+'/'+THUMB(p)", "api(SUPA.bucket+'/'+THUMB(p)", 1),
  ("const r=await fetch(PUB(p));", "const r=await SUPA.publico(p);", 1),
  ("(await fetch(PUB(THUMB(path)),{method:'HEAD'})).ok", "(await SUPA.publico(THUMB(path),{method:'HEAD'})).ok", 1),
 ],
}

def _sustituir(s, pares, archivo):
    for old, new, n in pares:
        # las sustituciones que BORRAN una línea se deshacen reinsertándola delante de la primera ancla conocida
        assert s.count(old) == n, f'{archivo}: esperaba {n} de {old[:60]!r}, hay {s.count(old)}'
        s = s.replace(old, new)
    return s

# Anclas para reinsertar las líneas borradas: (texto de etapa 3 borrado) -> texto de etapa 3 que venía justo DESPUÉS
ANCLAS = {
 'js/world/gallery.js': ["const GU="],
 'js/admin/admin.js': ["const $=s=>", "const PUB="],
}

def aplicar(archivo, texto_etapa3):
    return _sustituir(texto_etapa3, TABLA[archivo], archivo)

def deshacer(archivo, texto_etapa4):
    s, anclas = texto_etapa4, list(ANCLAS.get(archivo, []))
    borradas = [(o, n) for o, new, n in TABLA[archivo] if new == '']
    for old, new, n in TABLA[archivo]:
        if new == '': continue
        assert s.count(new) == n, f'{archivo}: esperaba {n} de {new[:60]!r}, hay {s.count(new)}'
        s = s.replace(new, old)
    for (old, _), ancla in zip(borradas, anclas):
        assert s.count(ancla) >= 1 and old not in s, f'{archivo}: no se puede reinsertar {old[:40]!r}'
        s = s.replace(ancla, old + ancla, 1)
    return s

def aplicar_boot(boot):
    old, new, _ = TABLA['index.html'][1]
    assert boot.count(old) == 1
    return boot.replace(old, new)

def hay_etapa4(root=ROOT):
    return (Path(root) / NUEVO).exists()

def vista_etapa3(root=ROOT):
    """Copia temporal del árbol con la etapa 4 deshecha."""
    d = Path(tempfile.mkdtemp(prefix='vista_etapa3_'))
    for n in ('index.html', 'config.js', 'world.js'): shutil.copy(Path(root) / n, d / n)
    shutil.copytree(Path(root) / 'js', d / 'js')
    (d / NUEVO).unlink()
    for a in TABLA: (d / a).write_bytes(deshacer(a, (d / a).read_bytes().decode('utf-8')).encode('utf-8'))
    return d
