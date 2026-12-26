/**
 * Writes the editor as the package for npm: `bun packages/diagram/pack.ts <folder>`. The scripts and
 * the stylesheet are those of build.ts, with type declarations for each framework. The shape is that
 * of `@soroe/ui` (../ui/pack.ts says why each condition of `exports` is where it is).
 */
import { join } from 'node:path';

import { FRAMEWORKS, type Framework } from '../ui/build';
import { frameworkTypes } from '../ui/frameworkTypes';
import { buildDiagram } from './build';
import own from './package.json' with { type: 'json' };

const HERE = import.meta.dir;

/** What an app needs beside the editor: from the major version the editor is tested with. */
const since = (name: Framework): string => `>=${own.devDependencies[name].split('.')[0] ?? ''}`;

/** Which script runs where: as in `@soroe/ui`, so that both read the same provider. */
const entry = (framework: Framework): Record<string, string> => {
  const styled = `./${framework}/index.js`;
  const server = `./${framework}.server.js`;
  const bundled = { module: styled };
  return {
    types: `./${framework}.d.ts`,
    ...(framework === 'react' ? { 'react-server': styled } : {}),
    ...(framework === 'hono' ? {} : bundled),
    ...Object.fromEntries(
      ['workerd', 'worker', 'edge-light', 'deno', 'bun', 'node'].map((name) => [name, server]),
    ),
    browser: styled,
    ...bundled,
    default: server,
  };
};

const TEXTS = ['README.md', 'LICENSE'];

export async function packDiagram(outdir: string): Promise<void> {
  await buildDiagram(outdir);
  await Promise.all(
    FRAMEWORKS.map(async (framework) =>
      Bun.write(
        join(outdir, `${framework}.d.ts`),
        await frameworkTypes(join(HERE, 'types.ts'), framework),
      ),
    ),
  );
  await Bun.write(
    join(outdir, 'math.d.ts'),
    await frameworkTypes(join(HERE, 'src/math/mathjax.ts'), 'preact'),
  );
  const { name, version, description, keywords, license, homepage, bugs, repository } = own;
  const manifest = {
    name,
    version,
    description,
    keywords,
    license,
    type: 'module',
    homepage,
    bugs,
    repository,
    files: [
      ...FRAMEWORKS.flatMap((f) => [f, `${f}.server.js`, `${f}.d.ts`]),
      'math',
      'math.d.ts',
      'styles',
      'styles.css',
      ...TEXTS,
    ],
    sideEffects: ['*.css'],
    exports: {
      ...Object.fromEntries(FRAMEWORKS.map((f) => [`./${f}`, entry(f)])),
      './math': { types: './math.d.ts', default: './math/mathjax.js' },
      './styles.css': './styles.css',
      './package.json': './package.json',
    },
    // The tokens and the provider are those of Soroe UI: the two are released together.
    peerDependencies: {
      '@soroe/ui': `>=${version}`,
      ...Object.fromEntries(FRAMEWORKS.map((f) => [f, since(f)])),
      // The next one has another name and other files
      'mathjax-full': `^${own.devDependencies['mathjax-full']}`,
    },
    peerDependenciesMeta: Object.fromEntries(
      // One of the frameworks is there anyway, and MathJax only in an app with formulas
      [...FRAMEWORKS, 'mathjax-full'].map((peer) => [peer, { optional: true }]),
    ),
  };
  await Promise.all(TEXTS.map((file) => Bun.write(join(outdir, file), Bun.file(join(HERE, file)))));
  const write = (file: string, value: object): Promise<number> =>
    Bun.write(join(outdir, file), `${JSON.stringify(value, null, 2)}\n`);
  await Promise.all([
    write('package.json', manifest),
    // As in @soroe/ui: Bun 1.5 keeps every stylesheet when `sideEffects` is a list, so each folder says it
    ...FRAMEWORKS.map((f) => write(`${f}/package.json`, { type: 'module', sideEffects: false })),
    write('styles/package.json', { sideEffects: true }),
  ]);
}

if (import.meta.main) {
  const outdir = process.argv[2];
  if (outdir === undefined) throw new Error('usage: bun packages/diagram/pack.ts <folder>');
  await packDiagram(outdir);
}
