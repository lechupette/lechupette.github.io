#!/usr/bin/env python3
"""Compara dos corridas de characterize.py (A = referencia, B = candidato).

Uso: python3 tests/compare.py DIR_A DIR_B [--img-tol 1.0]
Sale con código 0 solo si no hay diferencias de JSON y las capturas difieren
menos que --img-tol (diferencia media absoluta por canal, 0-255).
"""
import argparse, gzip, json, sys
from pathlib import Path
from PIL import Image, ImageChops
import numpy as np

RECT_TOL = 6  # px: elementos animados (ventilador, peces) varían unos pixeles según el reloj

def diff(a, b, path=''):
    out = []
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a: out.append(f'{path}/{k}: solo en B = {str(b[k])[:80]}')
            elif k not in b: out.append(f'{path}/{k}: solo en A = {str(a[k])[:80]}')
            else: out += diff(a[k], b[k], f'{path}/{k}')
    elif isinstance(a, list) and isinstance(b, list):
        if len(a) != len(b): out.append(f'{path}: largo {len(a)} != {len(b)}')
        for i, (x, y) in enumerate(zip(a, b)): out += diff(x, y, f'{path}[{i}]')
    elif isinstance(a, (int, float)) and isinstance(b, (int, float)) and '/rect[' in path and abs(a - b) <= RECT_TOL: pass
    elif a != b: out.append(f'{path}: {str(a)[:80]} != {str(b)[:80]}')
    return out

def load(p):
    return json.loads(gzip.open(p, 'rt', encoding='utf-8').read()) if p.suffix == '.gz' else json.loads(p.read_text())

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('a'); ap.add_argument('b'); ap.add_argument('--img-tol', type=float, default=0.5)
    ap.add_argument('--max', type=int, default=25)
    ap.add_argument('--mask', help='JSON con diferencias de ruido conocidas (generado con --write-mask entre dos corridas de la MISMA versión)')
    ap.add_argument('--write-mask', help='escribe las diferencias A vs B como máscara de ruido y termina con código 0')
    ap.add_argument('--dyn-tol', type=float, default=6.0, help='tolerancia para capturas del mundo (peces, sol y hojas dependen del reloj)')
    n = ap.parse_args(); A, B = Path(n.a), Path(n.b); bad = 0
    mask = set(json.loads(Path(n.mask).read_text())) if n.mask else set()
    newmask = set()
    for f in sorted(list(A.glob('*.json')) + list(A.glob('*.json.gz'))):
        if f.name in ('resumen.json', 'noise_mask.json'): continue
        g = B / f.name
        if not g.exists(): print(f'FALTA en B: {f.name}'); bad += 1; continue
        d = diff(load(f), load(g))
        newmask |= {f.name + '|' + x.split(':')[0] for x in d}
        d = [x for x in d if f.name + '|' + x.split(':')[0] not in mask]
        print(f'{"OK  " if not d else "DIFF"} {f.name}' + (f' ({len(d)} diferencias)' if d else ''))
        for x in d[:n.max]: print('     ', x)
        bad += bool(d)
    for f in sorted(A.glob('*.png')):
        g = B / f.name
        if not g.exists(): print(f'FALTA captura en B: {f.name}'); bad += 1; continue
        x, y = Image.open(f).convert('RGB'), Image.open(g).convert('RGB')
        if x.size != y.size: print(f'DIFF {f.name}: tamaño {x.size} != {y.size}'); bad += 1; continue
        m = float(np.asarray(ImageChops.difference(x, y), dtype=np.float32).mean())
        tol = n.dyn_tol if f.name.startswith(('mundo_', 'dyn_')) else n.img_tol
        ok = m <= tol; bad += (not ok)
        print(f'{"OK  " if ok else "DIFF"} {f.name}: diferencia media {m:.3f} (tol {tol})')
    if n.write_mask:
        Path(n.write_mask).write_text(json.dumps(sorted(newmask), indent=0)); print(f'máscara de ruido: {len(newmask)} entradas -> {n.write_mask}'); sys.exit(0)
    print('RESULTADO:', 'IGUALES' if not bad else f'{bad} diferencias')
    sys.exit(1 if bad else 0)

if __name__ == '__main__': main()
