/**
 * Writes the viewer as the package for npm: `bun packages/code/pack.ts <folder>`. The scripts and
 * the stylesheet are those of build.ts, with type declarations for each framework. The shape is that
 * of `@soroe/ui` (../ui/pack.ts says why each condition of `exports` is where it is).
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { FRAMEWORKS, type Framework } from '../ui/build';
import { frameworkTypes } from '../ui/frameworkTypes';
import { buildCode } from './build';
import own from './package.json' with { type: 'json' };

const HERE = import.meta.dir;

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
  await Promise.all(
    FRAMEWORKS.map(async (framework) =>
      Bun.write(
        join(outdir, `${framework}.d.ts`),
        await frameworkTypes(join(HERE, 'types.ts'), framework),
      ),
    ),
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
