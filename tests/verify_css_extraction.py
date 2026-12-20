#!/usr/bin/env python3
"""Verifica que la etapa 1 fue puramente estructural (sin ejecutar el navegador).

1. El CSS original (<style> de 9b30537:index.html) == css/estilos-1.css + <style> inline + css/estilos-2.css, byte a byte y en el mismo orden.
2. Bloque <link>/<style>/<link> de index.html == el commit de la etapa 1 (c43d8e8): el CSS no se tocó en etapas posteriores.
   Con --strict-rest (solo válido sobre el árbol de la etapa 1, c43d8e8): además, el resto de index.html es idéntico a 9b30537.
   (Las etapas posteriores cambian legítimamente otras partes de index.html; cada una trae su propio verify_*.)
Uso: python3 tests/verify_css_extraction.py [--strict-rest]   (desde la raíz del repo)
"""
import hashlib, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
orig = subprocess.run(['git', 'show', '9b30537:index.html'], cwd=ROOT, capture_output=True, check=True).stdout.decode('utf-8')
new = (ROOT / 'index.html').read_bytes().decode('utf-8')
o0, o1 = orig.index('<style>'), orig.index('</style>')
css = orig[o0 + 7:o1]
p1 = (ROOT / 'css/estilos-1.css').read_bytes().decode('utf-8'); p2 = (ROOT / 'css/estilos-2.css').read_bytes().decode('utf-8')
n0 = new.index('<style>'); n1 = new.index('</style>'); inline = new[n0 + 7:n1]
sha = lambda t: hashlib.sha256(t.encode()).hexdigest()
ok = True
rebuilt = p1 + inline + p2
print('1) CSS reconstruido == original:', rebuilt == css, '| sha256', sha(css)[:16], sha(rebuilt)[:16], '| bytes', len(css.encode()), len(rebuilt.encode())); ok &= rebuilt == css
print('   inline contiene solo la regla con url(#lensf):', inline.strip().startswith('#lensin{') and inline.count('\n') == 1); ok &= inline.strip().startswith('#lensin{') and inline.count('\n') == 1
print('   un solo <style> y ninguna regla repetida entre archivos:', new.count('<style>') == 1); ok &= new.count('<style>') == 1
BLOCK_RE = None
LINKS = '<link rel="stylesheet" href="css/estilos-1.css?v=1"><style>' + inline + '</style><link rel="stylesheet" href="css/estilos-2.css?v=1">'
s1 = subprocess.run(['git', 'show', 'c43d8e8:index.html'], cwd=ROOT, capture_output=True, check=True).stdout.decode('utf-8')
print('2) bloque de CSS de index.html == commit de la etapa 1 (c43d8e8):', LINKS in new and LINKS in s1); ok &= (LINKS in new and LINKS in s1)
if '--strict-rest' in sys.argv:
    rest_new = new.replace(LINKS, '@@CSS@@', 1); rest_old = orig[:o0] + '@@CSS@@' + orig[o1 + 8:]
    print('   (strict) resto de index.html idéntico a 9b30537:', rest_new == rest_old, '| sha256', sha(rest_old)[:16], sha(rest_new)[:16]); ok &= rest_new == rest_old
print('RESULTADO:', 'ESTRUCTURAL (sin cambios de contenido)' if ok else 'HAY DIFERENCIAS'); sys.exit(0 if ok else 1)
