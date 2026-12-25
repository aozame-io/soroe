/**
 * Writes the Markdown parts as the package for npm: `bun packages/markdown/pack.ts <folder>`. The scripts and
 * the stylesheet are those of build.ts, with type declarations for each framework. The shape is that
 * of `@soroe/ui` (../ui/pack.ts says why each condition of `exports` is where it is).
 */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateDtsBundle } from 'dts-bundle-generator';
import reader from 'marked/package.json' with { type: 'json' };

import { FRAMEWORKS, SOURCES, type Framework } from '../ui/build';
import { onlyUsed } from '../ui/dtsImports';
import { buildMarkdown } from './build';
import own from './package.json' with { type: 'json' };

const HERE = import.meta.dir;

/** The declarations of all parts in one file, with the types of the framework. */
async function declarations(
  framework: Framework,
  temp: string,
  from = 'types.ts',
): Promise<string> {
  const config = join(temp, `${framework}.${from}.json`);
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
      files: [join(HERE, from)],
    }),
  );
  const [dts] = generateDtsBundle(
    [
      {
        filePath: join(HERE, from),
        libraries: { importedLibraries: [...FRAMEWORKS], allowedTypesLibraries: [] },
        output: { noBanner: true },
      },
    ],
    { preferredConfigPath: config },
  );
  if (dts === undefined) throw new Error(`no declarations for ${framework}`);
  return onlyUsed(dts.replaceAll('#jsx/', `${SOURCES[framework]}/`));
}

/** The declarations of the two ways in: all parts but the rich text editor, and that one. */
async function writeTypes(outdir: string, framework: Framework, temp: string): Promise<void> {
  await Bun.write(join(outdir, `${framework}.d.ts`), await declarations(framework, temp));
  await Bun.write(
    join(outdir, `${framework}.rich.d.ts`),
    await declarations(framework, temp, 'typesRich.ts'),
  );
}

/** The framework an app needs: from the major version the parts are tested with. */
const since = (framework: Framework): string =>
  `>=${own.devDependencies[framework].split('.')[0] ?? ''}`;

/** Which script runs where: as in `@soroe/ui`, so that both read the same provider. */
const entry = (framework: Framework, rich = false): Record<string, string> => {
  const styled = `./${framework}/${rich ? 'rich' : 'index'}.js`;
  const server = `./${framework}${rich ? '.rich' : ''}.server.js`;
  const bundled = { module: styled };
  return {
    types: `./${framework}${rich ? '.rich' : ''}.d.ts`,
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
const NOTICES = 'THIRD_PARTY_NOTICES.md';

/** What src/pm.ts brings into `prosemirror.js`, with what those packages need themselves. */
const ENGINE = [
  'prosemirror-commands',
  'prosemirror-history',
  'prosemirror-inputrules',
  'prosemirror-keymap',
  'prosemirror-model',
  'prosemirror-schema-list',
  'prosemirror-state',
  'prosemirror-transform',
  'prosemirror-view',
  'orderedmap',
  'rope-sequence',
  'w3c-keyname',
];

/** The packages this one asks for, which ask for the others of the engine. */
const ASKING = [
  'prosemirror-state',
  'prosemirror-model',
  'prosemirror-history',
  'prosemirror-keymap',
];

/** The folder of an installed package, also of one that only ProseMirror asks for. */
function folderOf(name: string): string {
  // oxlint-disable-next-line no-restricted-syntax -- looks from the next place only when one throws
  for (const from of [import.meta.url, ...ASKING.map((asking) => import.meta.resolve(asking))]) {
    try {
      return dirname(fileURLToPath(import.meta.resolve(`${name}/package.json`, from)));
    } catch {
      // Not from here: the next one may ask for it
    }
  }
  throw new Error(`${name} is not installed`);
}

/** What is inside the scripts goes with its license: the one of the version that was bundled. */
async function notices(): Promise<string> {
  const license = await Bun.file(
    join(dirname(fileURLToPath(import.meta.resolve('marked/package.json'))), 'LICENSE'),
  ).text();
  const engine = await Promise.all(
    ENGINE.map(async (name) => {
      const folder = folderOf(name);
      const manifest: unknown = await Bun.file(join(folder, 'package.json')).json();
      const version =
        typeof manifest === 'object' && manifest !== null && 'version' in manifest
          ? String(manifest.version)
          : '';
      const text = await Bun.file(join(folder, 'LICENSE')).text();
      return { name, version, license: text.trim() };
    }),
  );
  // Most of them have the same text: each text once, with the packages it is for
  const texts = Map.groupBy(engine, (each) => each.license);
  return [
    '# Third-party notices',
    '',
    '`marked.js` and the three `*.server.js` contain [marked](https://github.com/markedjs/marked)',
    `${reader.version}, which reads the Markdown. Its license:`,
    '',
    '````text',
    license.trim(),
    '````',
    '',
    '`prosemirror.js` and the three `*.rich.server.js` contain parts of [ProseMirror](https://prosemirror.net)',
    'and of what it is built on, which the rich text editor edits with.',
    ...[...texts].flatMap(([text, packages]) => [
      '',
      `${packages.map((each) => `${each.name} ${each.version}`).join(', ')}:`,
      '',
      '````text',
      text,
      '````',
    ]),
    '',
  ].join('\n');
}

export async function packMarkdown(outdir: string): Promise<void> {
  await buildMarkdown(outdir);
  // Not there until something is installed for this package alone
  await mkdir(join(HERE, 'node_modules'), { recursive: true });
  const temp = await mkdtemp(join(HERE, 'node_modules/.types-'));
  try {
    // oxlint-disable-next-line no-restricted-syntax -- 型の生成は同期の重い処理なので、並べても速くならない
    for (const framework of FRAMEWORKS)
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await writeTypes(outdir, framework, temp);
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
      ...FRAMEWORKS.flatMap((f) => [
        f,
        `${f}.server.js`,
        `${f}.d.ts`,
        `${f}.rich.server.js`,
        `${f}.rich.d.ts`,
      ]),
      'marked.js',
      'prosemirror.js',
      'styles',
      'styles.css',
      ...TEXTS,
      NOTICES,
    ],
    sideEffects: ['*.css'],
    exports: {
      ...Object.fromEntries(
        FRAMEWORKS.flatMap((f) => [
          [`./${f}`, entry(f)],
          [`./${f}/rich`, entry(f, true)],
        ]),
      ),
      './styles.css': './styles.css',
      './package.json': './package.json',
    },
    // The colors and sizes are the tokens of Soroe UI: the two are released together
    peerDependencies: {
      '@soroe/ui': `>=${version}`,
      ...Object.fromEntries(FRAMEWORKS.map((f) => [f, since(f)])),
    },
    peerDependenciesMeta: Object.fromEntries(FRAMEWORKS.map((f) => [f, { optional: true }])),
  };
  await Promise.all([
    ...TEXTS.map((file) => Bun.write(join(outdir, file), Bun.file(join(HERE, file)))),
    Bun.write(join(outdir, NOTICES), await notices()),
  ]);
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
  if (outdir === undefined) throw new Error('usage: bun packages/markdown/pack.ts <folder>');
  await packMarkdown(outdir);
}
