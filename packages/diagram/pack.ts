/**
 * Writes the editor as the package for npm: `bun packages/diagram/pack.ts <folder>`. The scripts and
 * the stylesheet are those of build.ts, with type declarations for each framework. The shape is that
 * of `@soroe/ui` (../ui/pack.ts says why each condition of `exports` is where it is).
 */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { generateDtsBundle } from 'dts-bundle-generator';

import { FRAMEWORKS, SOURCES, type Framework } from '../ui/build';
import { buildDiagram } from './build';
import own from './package.json' with { type: 'json' };

const HERE = import.meta.dir;

/** The declarations of a source file and all it uses in one file, with the types of the framework. */
async function declarations(framework: Framework, temp: string, source: string): Promise<string> {
  const config = join(temp, 'tsconfig.json');
  const file = join(HERE, source);
  await Bun.write(
    config,
    JSON.stringify({
      compilerOptions: {
        target: 'ESNext',
        lib: ['ESNext', 'DOM', 'DOM.Iterable'],
        module: 'ESNext',
        moduleResolution: 'bundler',
        jsx: 'react-jsx',
        strict: true,
        exactOptionalPropertyTypes: true,
        skipLibCheck: true,
        customConditions: [framework],
        types: [],
      },
      files: [file],
    }),
  );
  const [dts] = generateDtsBundle(
    [
      {
        filePath: file,
        libraries: { importedLibraries: [...FRAMEWORKS], allowedTypesLibraries: [] },
        output: { noBanner: true },
      },
    ],
    { preferredConfigPath: config },
  );
  if (dts === undefined) throw new Error(`no declarations of ${source}`);
  return dts.replaceAll('#jsx/', `${SOURCES[framework]}/`);
}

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
  // Not there until something is installed for this package alone
  await mkdir(join(HERE, 'node_modules'), { recursive: true });
  const temp = await mkdtemp(join(HERE, 'node_modules/.types-'));
  try {
    const write = async (file: string, framework: Framework, source: string): Promise<void> => {
      await Bun.write(join(outdir, file), await declarations(framework, temp, source));
    };
    for (const framework of FRAMEWORKS)
      // oxlint-disable-next-line no-await-in-loop -- 型の生成は同期の重い処理なので、並べても速くならない
      await write(`${framework}.d.ts`, framework, 'types.ts');
    await write('math.d.ts', 'preact', 'src/math/mathjax.ts');
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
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
