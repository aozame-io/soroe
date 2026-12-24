/**
 * Writes the viewer as the package for npm: `bun packages/code/pack.ts <folder>`. The scripts and
 * the stylesheet are those of build.ts, with type declarations for each framework. The shape is that
 * of `@soroe/ui` (../ui/pack.ts says why each condition of `exports` is where it is).
 */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateDtsBundle } from 'dts-bundle-generator';

import { FRAMEWORKS, SOURCES, type Framework } from '../ui/build';
import { buildCode } from './build';
import own from './package.json' with { type: 'json' };

const HERE = import.meta.dir;

/**
 * Without the names that nothing uses. The type of `codeFiles` comes from `@soroe/ui`, and with it the
 * imports of the files it is in: `JSX` twice, from two places, which TypeScript refuses.
 */
function onlyUsed(dts: string): string {
  const imports = /^import \{ (?<names>[^}]+) \} from (?<from>.+);$/gmu;
  const rest = dts.replaceAll(imports, '');
  return dts.replaceAll(imports, (_, names: string, from: string) => {
    const used = names
      .split(', ')
      .filter((name) => new RegExp(`(?<![.\\w])${name}\\b`, 'u').test(rest));
    return used.length === 0 ? '' : `import { ${used.join(', ')} } from ${from};`;
  });
}

/** The declarations of the viewer in one file, with the types of the framework. */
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
  return onlyUsed(dts.replaceAll('#jsx/', `${SOURCES[framework]}/`));
}

/** What an app needs beside the viewer: from the major version the viewer is tested with. */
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
const NOTICES = 'THIRD_PARTY_NOTICES.md';

async function licenseOf(name: string): Promise<string> {
  const manifest = fileURLToPath(import.meta.resolve(`${name}/package.json`));
  const text = await Bun.file(join(dirname(manifest), 'LICENSE')).text();
  return text.trim();
}

/** What is inside goes with its license: the one of the version that was bundled. */
async function notices(): Promise<string> {
  const [highlight, diff] = await Promise.all(['highlight.js', 'diff'].map(licenseOf));
  return `# Third-party notices

The scripts in \`highlight/\` are parts of [highlight.js](https://github.com/highlightjs/highlight.js)
${own.devDependencies['highlight.js']}, which reads the languages. Its license:

\`\`\`\`text
${highlight}
\`\`\`\`

The scripts of the diff viewer hold parts of [jsdiff](https://github.com/kpdecker/jsdiff)
${own.devDependencies.diff}, which compares the texts and reads patches. Its license:

\`\`\`\`text
${diff}
\`\`\`\`
`;
}

export async function packCode(outdir: string): Promise<void> {
  await buildCode(outdir);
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
      'highlight',
      'styles',
      'styles.css',
      ...TEXTS,
      NOTICES,
    ],
    sideEffects: ['*.css'],
    exports: {
      ...Object.fromEntries(FRAMEWORKS.map((f) => [`./${f}`, entry(f)])),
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
  if (outdir === undefined) throw new Error('usage: bun packages/code/pack.ts <folder>');
  await packCode(outdir);
}
