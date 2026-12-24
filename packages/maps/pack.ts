/**
 * Writes the map as the package for npm: `bun packages/maps/pack.ts <folder>`. The scripts and
 * the stylesheet are those of build.ts, with type declarations for each framework. The shape is that
 * of `@soroe/ui` (../ui/pack.ts says why each condition of `exports` is where it is).
 */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { generateDtsBundle } from 'dts-bundle-generator';

import { FRAMEWORKS, SOURCES, type Framework } from '../ui/build';
import { buildMaps, DATA } from './build';
import own from './package.json' with { type: 'json' };

const HERE = import.meta.dir;

/** The declarations of the map in one file, with the types of the framework. */
async function declarations(framework: Framework, temp: string): Promise<string> {
  const config = join(temp, `${framework}.json`);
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
      files: [join(HERE, 'types.ts')],
    }),
  );
  const [dts] = generateDtsBundle(
    [
      {
        filePath: join(HERE, 'types.ts'),
        libraries: { importedLibraries: [...FRAMEWORKS], allowedTypesLibraries: [] },
        output: { noBanner: true },
      },
    ],
    { preferredConfigPath: config },
  );
  if (dts === undefined) throw new Error(`no declarations for ${framework}`);
  return dts.replaceAll('#jsx/', `${SOURCES[framework]}/`);
}

/** The framework an app needs: from the major version the map are tested with. */
const since = (framework: Framework): string =>
  `>=${own.devDependencies[framework].split('.')[0] ?? ''}`;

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

/** The type of the outlines, written out: the same shape as `MapData`, without a framework's file. */
const dataTypes = (name: string): string => `export declare const ${name}: {
  source: string;
  precision: number;
  frame?: { west: number; south: number; east: number; north: number };
  insets?: readonly {
    from: { west: number; south: number; east: number; north: number };
    to: readonly [lon: number, lat: number];
  }[];
  heading?: Readonly<Record<string, string>>;
  shapes: readonly {
    id: string;
    rings: string;
    name?: string;
    names?: Readonly<Record<string, string>>;
    region?: string;
  }[];
};
`;

/** What a file of outlines gives: one map of its own name, and for Japan a second one. */
const namesIn = (data: string): string[] =>
  data === 'japan' ? [data, 'japanWithNorthernTerritories'] : [data];

export async function packMaps(outdir: string): Promise<void> {
  await buildMaps(outdir);
  // Not there until something is installed for this package alone
  await mkdir(join(HERE, 'node_modules'), { recursive: true });
  const temp = await mkdtemp(join(HERE, 'node_modules/.types-'));
  try {
    for (const framework of FRAMEWORKS)
      // oxlint-disable-next-line no-await-in-loop -- 型の生成は同期の重い処理なので、並べても速くならない
      await Bun.write(join(outdir, `${framework}.d.ts`), await declarations(framework, temp));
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
      ...DATA.flatMap((data) => [`${data}.js`, `${data}.d.ts`]),
      'styles',
      'styles.css',
      ...TEXTS,
    ],
    sideEffects: ['*.css'],
    exports: {
      ...Object.fromEntries(FRAMEWORKS.map((f) => [`./${f}`, entry(f)])),
      ...Object.fromEntries(
        DATA.map((data) => [`./${data}`, { types: `./${data}.d.ts`, default: `./${data}.js` }]),
      ),
      './styles.css': './styles.css',
      './package.json': './package.json',
    },
    // The tokens and the provider are those of Soroe UI: the two are released together
    peerDependencies: {
      '@soroe/ui': `>=${version}`,
      ...Object.fromEntries(FRAMEWORKS.map((f) => [f, since(f)])),
    },
    peerDependenciesMeta: Object.fromEntries(FRAMEWORKS.map((f) => [f, { optional: true }])),
  };
  await Promise.all(TEXTS.map((file) => Bun.write(join(outdir, file), Bun.file(join(HERE, file)))));
  const write = (file: string, value: object): Promise<number> =>
    Bun.write(join(outdir, file), `${JSON.stringify(value, null, 2)}\n`);
  await Promise.all([
    ...DATA.map((data) =>
      Bun.write(join(outdir, `${data}.d.ts`), namesIn(data).map(dataTypes).join('')),
    ),
    write('package.json', manifest),
    // As in @soroe/ui: Bun 1.5 keeps every stylesheet when `sideEffects` is a list, so each folder says it
    ...FRAMEWORKS.map((f) => write(`${f}/package.json`, { type: 'module', sideEffects: false })),
    write('styles/package.json', { sideEffects: true }),
  ]);
}

if (import.meta.main) {
  const outdir = process.argv[2];
  if (outdir === undefined) throw new Error('usage: bun packages/maps/pack.ts <folder>');
  await packMaps(outdir);
}
