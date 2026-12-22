/**
 * Writes the design system as a package an app can install: `bun packages/ui/pack.ts <folder>`.
 * The scripts and the stylesheet are those of build.ts, with type declarations for each framework.
 * It is not on npm (package.json is `private`); a project can take the folder with `file:`.
 */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { generateDtsBundle } from 'dts-bundle-generator';

import { buildUi, FRAMEWORKS, SOURCES, type Framework } from './build';
import own from './package.json' with { type: 'json' };

const HERE = import.meta.dir;

/** The declarations of all components in one file, with the types of the framework. */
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
  return dts
    .replaceAll('#jsx/', `${SOURCES[framework]}/`)
    .replaceAll(/^(?<name>\treadonly \w+: )"<.*";$/gmu, '$<name>string;'); // the drawing of an icon
}

/** The framework an app needs: from the major version the components are tested with. */
const since = (framework: Framework): string =>
  `>=${own.devDependencies[framework].split('.')[0] ?? ''}`;

export async function packUi(outdir: string): Promise<void> {
  await buildUi(outdir);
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
  const manifest = {
    name: own.name,
    version: own.version,
    private: true,
    description: own.description,
    license: 'MIT',
    type: 'module',
    sideEffects: ['*.css'],
    exports: {
      ...Object.fromEntries(
        FRAMEWORKS.map((f) => [`./${f}`, { types: `./${f}.d.ts`, default: `./${f}.js` }]),
      ),
      './styles.css': './styles.css',
    },
    peerDependencies: Object.fromEntries(FRAMEWORKS.map((f) => [f, since(f)])),
    peerDependenciesMeta: Object.fromEntries(FRAMEWORKS.map((f) => [f, { optional: true }])),
  };
  await Bun.write(join(outdir, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}

if (import.meta.main) {
  const outdir = process.argv[2];
  if (outdir === undefined) throw new Error('usage: bun packages/ui/pack.ts <folder>');
  await packUi(outdir);
}
