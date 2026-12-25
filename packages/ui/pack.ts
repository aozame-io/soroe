/**
 * Writes the design system as the package that goes to npm: `bun packages/ui/pack.ts <folder>`.
 * The scripts and the stylesheet are those of build.ts, with type declarations for each framework.
 * scripts/release.ts publishes the folder that package.json names in `publishConfig`.
 */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { generateDtsBundle } from 'dts-bundle-generator';

import {
  buildUi,
  FRAMEWORKS,
  NAMED,
  NO_STYLE,
  PROVIDER_STYLES,
  SINGLE,
  SOURCES,
  styleName,
  type Framework,
} from './build';
import own from './package.json' with { type: 'json' };
import { FRAME_ENTRY, PLAIN } from './plainEntries';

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
  return (
    dts
      // Two source files import the same type of Preact from two places
      .replace("import { Fragment, JSX } from 'preact/jsx-runtime';", '')
      .replaceAll('#jsx/', `${SOURCES[framework]}/`)
      .replaceAll(/^(?<name>\treadonly \w+: )"<.*";$/gmu, '$<name>string;')
  ); // the drawing of an icon
}

/** The declarations of a script that has no framework in it: `@soroe/ui/frame`, `/drag`, `/draw`, `/page` and `/picture`. */
function plainDeclarations(entryFile: string, config: string): string {
  const [dts] = generateDtsBundle(
    [{ filePath: join(HERE, 'jsx', entryFile), output: { noBanner: true } }],
    { preferredConfigPath: config },
  );
  if (dts === undefined) throw new Error(`no declarations for ${entryFile}`);
  return dts;
}

/** The framework an app needs: from the major version the components are tested with. */
const since = (framework: Framework): string =>
  `>=${own.devDependencies[framework].split('.')[0] ?? ''}`;

/** What runs a server without a bundler, in the names of `exports` and `imports`. */
const SERVERS = ['workerd', 'worker', 'edge-light', 'deno', 'bun', 'node'];

/**
 * What is taken where (the conditions of `exports` and `imports`, the first that fits): `styled` where a
 * bundler reads the scripts, `server` where something runs them as they are. A bundler takes the
 * components that import their CSS, also for the HTML it draws on a server: Next.js mixes what a server
 * component imports with what a client component imports, and two copies would not share the provider.
 * For hono/jsx a server comes first, bundled or not, because its provider has to bring the styles.
 */
const where = (framework: Framework, styled: string, server: string): Record<string, string> => {
  const bundled = { module: styled };
  return {
    ...(framework === 'react' ? { 'react-server': styled } : {}),
    ...(framework === 'hono' ? {} : bundled),
    ...Object.fromEntries(SERVERS.map((name) => [name, server])),
    browser: styled,
    ...bundled,
    default: server,
  };
};

/** Which script runs where. Only Preact has all components in one file for a server too (build.ts). */
const entry = (framework: Framework): Record<string, string> => {
  const styled = `./${framework}/index.js`;
  const single = SINGLE.some((name) => name === framework);
  return {
    types: `./${framework}.d.ts`,
    ...where(framework, styled, single ? `./${framework}.server.js` : styled),
  };
};

/**
 * What the scripts of a framework import under a name (`imports` of the package.json beside them): their
 * CSS where a bundler reads them, and an empty script where nothing can import CSS. The order is that
 * of `exports`, so that the two never disagree. The CSS is outside their folder, where `imports` reaches
 * only through the package's own name. hono's provider gets all the CSS as text where the components
 * bring none.
 */
const named = (framework: Framework): Record<string, Record<string, string>> => ({
  [styleName('*')]: where(framework, `${own.name}/styles/*`, `./${NO_STYLE}`),
  ...(framework === 'hono'
    ? { [PROVIDER_STYLES]: where(framework, './noStyles.js', './allStyles.js') }
    : {}),
});

const TEXTS = ['README.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md'];
/** The typeface: `fonts.css` names the files beside it. The license of the fonts goes with them. */
const FONTS = ['soroe-sans.woff2', 'soroe-mono.woff2', 'OFL.txt'];

/**
 * `fonts.css` as an app links it: the two families that `--soroe-font` and `--soroe-font-mono` name first.
 * It is a file of its own, so that an app with its own typeface does not carry these.
 */
async function fonts(outdir: string): Promise<void> {
  const css = await Bun.file(join(HERE, 'src/tokens/fonts.css')).text();
  await Promise.all([
    Bun.write(
      join(outdir, 'fonts.css'),
      css.replace(/\/\*[\s\S]*?\*\/\n/u, '').replaceAll('url("../fonts/', 'url("./fonts/'),
    ),
    ...FONTS.map((name) =>
      Bun.write(join(outdir, 'fonts', name), Bun.file(join(HERE, 'src/fonts', name))),
    ),
  ]);
}

export async function packUi(outdir: string): Promise<void> {
  await buildUi(outdir);
  await fonts(outdir);
  // Not there until something is installed for this package alone
  await mkdir(join(HERE, 'node_modules'), { recursive: true });
  const temp = await mkdtemp(join(HERE, 'node_modules/.types-'));
  try {
    // oxlint-disable-next-line no-restricted-syntax -- 型の生成は同期の重い処理なので、並べても速くならない
    for (const framework of FRAMEWORKS)
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await Bun.write(join(outdir, `${framework}.d.ts`), await declarations(framework, temp));
    // Any of the configurations: nothing of a framework is in them
    const config = join(temp, 'preact.json');
    await Bun.write(join(outdir, 'frame.d.ts'), plainDeclarations(FRAME_ENTRY, config));
    // oxlint-disable-next-line no-restricted-syntax -- 型の生成は同期の重い処理なので、並べても速くならない
    for (const [name, entryFile] of Object.entries(PLAIN))
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await Bun.write(join(outdir, `${name}.d.ts`), plainDeclarations(entryFile, config));
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
  const manifest = {
    name: own.name,
    version: own.version,
    description:
      'Accessible UI components for React, Preact and hono/jsx from one source. No dependencies.',
    keywords: ['components', 'design-system', 'ui', 'accessibility', 'react', 'preact', 'hono'],
    license: 'MIT',
    type: 'module',
    homepage: 'https://github.com/aozame-io/soroe/tree/main/packages/ui#readme',
    bugs: 'https://github.com/aozame-io/soroe/issues',
    repository: {
      type: 'git',
      url: 'git+https://github.com/aozame-io/soroe.git',
      directory: 'packages/ui',
    },
    files: [
      ...FRAMEWORKS.flatMap((f) => [f, `${f}.d.ts`]),
      ...SINGLE.map((f) => `${f}.server.js`),
      ...Object.keys(PLAIN).flatMap((name) => [`${name}.js`, `${name}.d.ts`]),
      'frame.js',
      'frame.d.ts',
      'styles',
      'styles.css',
      'emoji',
      'icons',
      'fonts',
      'fonts.css',
      ...TEXTS,
    ],
    sideEffects: ['*.css'],
    exports: {
      ...Object.fromEntries(FRAMEWORKS.map((f) => [`./${f}`, entry(f)])),
      ...Object.fromEntries(
        Object.keys(PLAIN).map((name) => [
          `./${name}`,
          { types: `./${name}.d.ts`, default: `./${name}.js` },
        ]),
      ),
      './frame': { types: './frame.d.ts', default: './frame.js' },
      // For the scripts themselves (`imports` above); an app imports components, which bring theirs
      './styles/*.css': './styles/*.css',
      './styles.css': './styles.css',
      './fonts.css': './fonts.css',
      './package.json': './package.json',
    },
    peerDependencies: Object.fromEntries(FRAMEWORKS.map((f) => [f, since(f)])),
    peerDependenciesMeta: Object.fromEntries(FRAMEWORKS.map((f) => [f, { optional: true }])),
  };
  await Promise.all(TEXTS.map((name) => Bun.write(join(outdir, name), Bun.file(join(HERE, name)))));
  const write = (file: string, value: object): Promise<number> =>
    Bun.write(join(outdir, file), `${JSON.stringify(value, null, 2)}\n`);
  await Promise.all([
    write('package.json', manifest),
    // Bun 1.5 keeps every stylesheet of the package when `sideEffects` is a list. Each folder says it
    // for its own files instead, which all bundlers read.
    ...FRAMEWORKS.map((f) =>
      write(`${f}/package.json`, {
        type: 'module',
        sideEffects: false,
        ...(NAMED.some((name) => name === f) ? { imports: named(f) } : {}),
      }),
    ),
    write('styles/package.json', { sideEffects: true }),
    write('emoji/package.json', { type: 'module', sideEffects: false }),
    write('icons/package.json', { type: 'module', sideEffects: false }),
  ]);
}

if (import.meta.main) {
  const outdir = process.argv[2];
  if (outdir === undefined) throw new Error('usage: bun packages/ui/pack.ts <folder>');
  await packUi(outdir);
}
