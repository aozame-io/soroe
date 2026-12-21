// Turns an apps fixture into a big catalog: N copies of src/components under src/gen/c<i>/
// (own titles, and for Lit own tag names), like a design system with hundreds of components.
// usage: bun scale-apps.ts <fixture-dir> <copies>
import { cpSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, nArg] = process.argv.slice(2);
if (!dir || !nArg) throw new Error('usage: scale-apps.ts <fixture-dir> <copies>');
const src = join(dir, 'src/components');
for (let i = 1; i <= Number(nArg); i++) {
  const out = join(dir, 'src/gen', `c${i}`);
  cpSync(src, out, { recursive: true });
  for (const f of readdirSync(out)) {
    const p = join(out, f);
    let s = readFileSync(p, 'utf8')
      .replaceAll("'../../shared/", "'../../../shared/")
      .replaceAll("'../styles'", "'../../styles'")
      .replaceAll("'../dom'", "'../../dom'")
      .replace(/title: '([^']+)'/, `title: 'Gen/C${i}/$1'`);
    if (dir.endsWith('lit')) s = s.replaceAll(/\bui-/g, `ui${i}-`);
    writeFileSync(p, s);
  }
}
