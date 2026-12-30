// Análisis estático de «unidades de ejecución» (solo herramienta de pruebas; requiere `npm i acorn eslint-scope`).
// Entrada (stdin): {"units":[{"name":...,"text":...}]}  Salida (stdout): por unidad, nombres declarados en el nivel superior y referencias a
// nombres NO declarados en la propia unidad, con línea y si se ejecutan de forma SÍNCRONA (nivel superior o IIFE) o diferida (dentro de una función).
import { createRequire } from 'module';
const req = createRequire((process.env.PARALLAX_NODE_MODULES || '/tmp/br/node_modules') + '/');
const acorn = req('acorn'), escope = req('eslint-scope');
let raw = ''; process.stdin.on('data', d => raw += d); process.stdin.on('end', () => {
  const { units } = JSON.parse(raw), out = [];
  const setParents = (n, p) => { if (!n || typeof n.type !== 'string') return; n.parent = p; for (const k of Object.keys(n)) { if (k === 'parent') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => c && c.type && setParents(c, n)); else if (v && typeof v.type === 'string') setParents(v, n); } };
  for (const u of units) {
    const ast = acorn.parse(u.text, { ecmaVersion: 2022, sourceType: 'script', locations: true, ranges: true });
    setParents(ast, null);
    const g = escope.analyze(ast, { ecmaVersion: 2022, sourceType: 'script' }).globalScope;
    const declared = g.variables.filter(v => v.defs.length > 0).map(v => ({ name: v.name, kind: v.defs[0].type }));
    const isIIFE = s => { const b = s.block; return (b.type === 'FunctionExpression' || b.type === 'ArrowFunctionExpression') && b.parent && b.parent.type === 'CallExpression' && b.parent.callee === b; };
    const sync = ref => { let s = ref.from; while (s && s.type !== 'global') { if (s.type === 'function') { if (!isIIFE(s)) return false; } s = s.upper; } return true; };
    const refs = g.through.map(r => ({ name: r.identifier.name, line: r.identifier.loc.start.line, sync: sync(r) }));
    out.push({ name: u.name, declared, refs });
  }
  process.stdout.write(JSON.stringify(out));
});
