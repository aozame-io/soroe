// Makes a "prebuilt JS" copy of a soroe checkout: what the npm package would ship if
// src/**/*.ts(x) were transpiled to dist/**/*.js (one file per file, nothing bundled, deps untouched).
// usage: bun make.ts <soroe-checkout> <out-dir>
// Only package.json (exports / imports / files) and the bin shim's path to the CLI change.
// packages/* (the addons) are copied as they are: ci.ts installs them next to the core.
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [wc, out] = process.argv.slice(2);
if (!wc || !out) throw new Error('usage: make.ts <soroe-checkout> <out-dir>');
rmSync(out, { recursive: true, force: true });
const tracked = Bun.spawnSync(['git', 'ls-files'], { cwd: wc })
  .stdout.toString()
  .trim()
  .split('\n');
// examples/react too: ci.ts builds the user's project from it (not part of the package)
for (const f of tracked)
  if (
    /^(bin|src|packages|examples\/react)\/|^(package\.json|README\.md|THIRD_PARTY_NOTICES\.md|tsconfig\.json)$/.test(
      f,
    )
  )
    cpSync(join(wc, f), join(out, f));
// vendor/ (bundled test libraries, made by bun install's postinstall) is not tracked
if (existsSync(join(wc, 'vendor')))
  cpSync(join(wc, 'vendor'), join(out, 'vendor'), { recursive: true });

const code = tracked.filter(
  (f) => f.startsWith('src/') && /\.tsx?$/.test(f) && !f.endsWith('.d.ts'),
);
const t = performance.now();
const r = Bun.spawnSync(
  [
    'bun',
    'build',
    '--no-bundle',
    '--target',
    'bun',
    '--root',
    'src',
    '--outdir',
    'dist',
    ...code.map((f) => f),
  ],
  { cwd: out, stdout: 'pipe', stderr: 'pipe' },
);
if (r.exitCode !== 0) throw new Error(r.stderr.toString());
console.log(`transpiled ${code.length} files in ${Math.round(performance.now() - t)} ms`);
// non-code files (CSS, .astro) next to the JS
for (const f of tracked)
  if (f.startsWith('src/') && !/\.tsx?$/.test(f))
    cpSync(join(out, f), join(out, f.replace(/^src\//, 'dist/')));
rmSync(join(out, 'src'), { recursive: true, force: true });

const toDist = (p: string) => p.replace(/^\.\/src\//, './dist/').replace(/\.tsx?$/, '.js');
const pkg = JSON.parse(readFileSync(join(out, 'package.json'), 'utf8'));
for (const [k, v] of Object.entries(pkg.exports as Record<string, string>))
  pkg.exports[k] = toDist(v);
// ownPath('#internal/x') is written without extension (Bun adds .js); names written in full
// (`state.svelte.ts`) get their own pattern
pkg.imports = {
  '#internal/*.svelte.ts': './dist/*.svelte.js',
  ...Object.fromEntries(
    Object.entries((pkg.imports ?? {}) as Record<string, string>).map(([k, v]) => [
      k,
      v.replace(/^\.\/src\//, './dist/'),
    ]),
  ),
};
pkg.files = pkg.files.map((f: string) => (f === 'src' ? 'dist' : f));
writeFileSync(join(out, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`);
const shim = join(out, 'bin/cli.js');
writeFileSync(shim, readFileSync(shim, 'utf8').replace("'../src/cli.ts'", "'../dist/cli.js'"));
if (!existsSync(join(out, 'dist/cli.js'))) throw new Error('dist/cli.js missing');
// smoke: CLI starts and every exported entry resolves
const v = Bun.spawnSync(['bun', join(out, 'dist/cli.js'), '--version']);
if (v.exitCode !== 0) throw new Error(`prebuilt CLI failed: ${v.stderr}`);
for (const p of Object.values(pkg.exports as Record<string, string>))
  if (!existsSync(join(out, p))) throw new Error(`missing ${p}`);
console.log(`prebuilt copy at ${out} (soroe ${v.stdout.toString().trim()})`);
