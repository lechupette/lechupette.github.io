#!/usr/bin/env python3
"""Genera la partición de la etapa 3 a partir del texto de la etapa 2 (commit 7e60014). Reproducible: no lee el árbol de trabajo.
Uso (desde la raíz del repo): python3 tests/tools/make_stage3.py
Escribe js/**, reescribe index.html y config.js. NO toca world.js: desde D19 es el archivo de compatibilidad CONGELADO (idéntico a 9b30537) para los index.html anteriores a la etapa 3; no se regenera ni se elimina. No toca nada más."""
import sys, json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import stage3_lib as S
R = S.ROOT
world = S.git_show('world.js'); idx = S.git_show('index.html'); cfg = S.git_show('config.js')
new_idx, door = S.split_index(idx)
files = S.split_world(world) + door
for p, t in files:
    f = R / p; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(t.encode('utf-8'))
(R / 'index.html').write_bytes(new_idx.encode('utf-8'))
# config.js: la clave `world` desaparece (la ruta world.js ya no la usa el código nuevo; el archivo se conserva congelado, D19) y se agregan las listas de archivos en orden de ejecución
old_world = "  world:'world.js',\n"
assert cfg.count(old_world) == 1
lst = lambda ps: 'Object.freeze([\n' + ',\n'.join(f"   '{p}'" for p in ps) + '\n  ])'
cfg = cfg.replace(old_world, '')
cfg = cfg.replace("  storageBucket:'/storage/v1/object/gallery'\n",
    "  storageBucket:'/storage/v1/object/gallery',\n"
    "  // Etapa 3: archivos de JavaScript clásicos EN ORDEN DE EJECUCIÓN. Los descarga en paralelo y ejecuta de a uno (en una sola tarea,\n"
    "  // deteniéndose ante cualquier error) el cargador atómico: el de index.html (puerta) y el de enter() (mundo). Antes: scripts inline y world.js.\n"
    f"  puerta:{lst(S.DOOR_PATHS)},\n  mundo:{lst(S.WORLD_PATHS)}\n")
old_c = " // Versión (cache-buster) con la que index.html pide world.js. Cambiarla cuando cambie world.js.\n"
assert cfg.count(old_c) == 1
cfg = cfg.replace(old_c, " // Versión (cache-buster) con la que se piden TODOS los archivos de js/ (puerta y mundo). Cambiarla cuando cambie cualquiera de ellos.\n")
(R / 'config.js').write_bytes(cfg.encode('utf-8'))
# world.js se conserva a propósito (D19): ya no se elimina.
tot = sum(len(t.encode()) for _, t in files)
print(len(files), 'archivos js/ escritos;', tot, 'bytes en total')
for p, t in files: print(f'  {p:28s} {len(t.encode()):6d} B  {t.count(chr(10))} líneas')
