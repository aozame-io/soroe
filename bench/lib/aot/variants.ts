// Builds the soroe CLI in several ahead-of-time forms.
// usage: bun variants.ts <soroe-dir> <out-dir>   (soroe-dir = the copy a fixture uses)
import { mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

const [wc, out] = process.argv.slice(2);
if (!wc || !out) throw new Error('usage: variants.ts <soroe-dir> <out-dir>');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// soroe finds its client sources / renderers via import.meta.dir (older commits) or
// import.meta.resolve('#internal/...') (src/shared/ownPaths.ts). Pin both to the source
// file's real directory so a bundled or compiled CLI still finds them on disk.
// package.json `imports`: "#internal/*": "./src/*" (older commits have none)
const imports = (
  (await Bun.file(join(wc, 'package.json')).json()) as { imports?: Record<string, string> }
).imports?.['#internal/*'];
const internalDir = join(wc, (imports ?? './src/*').replace(/\*$/u, ''));
const pinDir: Bun.BunPlugin = {
  name: 'pin-import-meta-dir',
  setup(b) {
    // packages: 'external' also leaves package.json `imports` (#vendor/*, #package.json) as is,
    // which the bundle can't resolve from its own folder: resolve them to the files (bundled).
    b.onResolve({ filter: /^#/ }, ({ path, importer }) => ({
      path: Bun.resolveSync(path, dirname(importer)),
    }));
    b.onLoad({ filter: /[\\/]src[\\/].*\.tsx?$/ }, async ({ path }) => {
      const src = await Bun.file(path).text();
      // ownPath('#internal/...') resolves through package.json `imports` from the file's own folder
      const dir = JSON.stringify(dirname(path));
      const contents = src
        .replaceAll('import.meta.dir', dir)
        // literal specifiers resolve now: a compiled CLI can't read package.json `imports` at run time
        .replaceAll(/import\.meta\.resolve\((['"])([^'"]+)\1\)/gu, (_m, _q: string, spec: string) =>
          JSON.stringify(Bun.pathToFileURL(Bun.resolveSync(spec, dirname(path))).href),
        )
        // the rest (ownPath('#internal/...')): map #internal/* by hand, for the same reason
        .replaceAll(
          'import.meta.resolve(',
          `((s) => Bun.pathToFileURL(Bun.resolveSync(s.startsWith('#internal/') ? ${JSON.stringify(internalDir)} + s.slice(10) : s, ${dir})).href)(`,
        );
      return { contents, loader: path.endsWith('x') ? 'tsx' : 'ts' };
    });
  },
};
const entry = join(wc, 'src/cli.ts');
const common = {
  entrypoints: [entry],
  target: 'bun' as const,
  plugins: [pinDir],
  packages: 'external' as const,
};
// Not possible: bytecode without --compile needs format 'cjs', and cli.ts uses top-level await.
const variants: Record<string, Parameters<typeof Bun.build>[0]> = {
  bundle: { ...common, outdir: join(out, 'bundle') },
  'bundle-minify': { ...common, outdir: join(out, 'bundle-minify'), minify: true },
  compile: { ...common, compile: { outfile: join(out, 'compile/soroe') } },
  'compile-bytecode': {
    ...common,
    bytecode: true,
    format: 'esm',
    compile: { outfile: join(out, 'compile-bytecode/soroe') },
  },
};
for (const [name, opts] of Object.entries(variants)) {
  const t = performance.now();
  const r = await Bun.build({ ...opts, throw: false });
  console.log(
    name,
    r.success ? 'ok' : 'FAIL',
    Math.round(performance.now() - t),
    'ms',
    r.success ? '' : r.logs.slice(0, 3).map(String).join(' | '),
  );
}

// `bun compile` (= bun build --compile --aot) has no plugin API, so compile the bundle above,
// whose import.meta.dir is already pinned. User config / preview / stories are loaded from disk
// at run time, hence --aot-allow-code-from-disk.
for (const [name, extra] of [
  ['aot', []],
  ['aot-trim', ['--trim']],
] as const) {
  const t = performance.now();
  const p = Bun.spawnSync(
    [
      'bun',
      'compile',
      join(out, 'bundle/cli.js'),
      '--outfile',
      join(out, name, 'soroe'),
      '--aot-allow-code-from-disk',
      ...extra,
    ],
    { stdout: 'pipe', stderr: 'pipe' },
  );
  console.log(
    name,
    p.exitCode === 0 ? 'ok' : 'FAIL',
    Math.round(performance.now() - t),
    'ms',
    p.exitCode === 0 ? '' : p.stderr.toString().slice(-500),
  );
}
