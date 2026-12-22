/**
 * Writes the package that npm gets: `bun packages/icons/pack.ts <folder>`. For each framework one
 * script and its types. The icons are plain functions, so bundlers drop the ones an app leaves out.
 */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { generateDtsBundle } from 'dts-bundle-generator';

import { listIcons, picture } from './list';
import own from './package.json' with { type: 'json' };

const HERE = import.meta.dir;
const FRAMEWORKS = ['preact', 'react', 'hono'] as const;
type Framework = (typeof FRAMEWORKS)[number];

async function script(framework: Framework): Promise<string> {
  const { outputs } = await Bun.build({
    entrypoints: [join(HERE, 'src/icons.ts')],
    conditions: [framework],
    external: FRAMEWORKS.flatMap((name) => [name, `${name}/*`]),
  });
  const [js] = outputs;
  if (js === undefined) throw new Error(`nothing was built for ${framework}`);
  return js.text();
}

/** The types, with the picture of each icon in its comment: editors show it. */
async function declarations(framework: Framework, temp: string): Promise<string> {
  const config = join(temp, `${framework}.json`);
  const entry = join(HERE, 'src/icons.ts');
  await Bun.write(
    config,
    JSON.stringify({
      compilerOptions: {
        target: 'ESNext',
        lib: ['ESNext', 'DOM', 'DOM.Iterable'],
        module: 'ESNext',
        moduleResolution: 'bundler',
        strict: true,
        exactOptionalPropertyTypes: true,
        skipLibCheck: true,
        customConditions: [framework],
        types: [],
      },
      files: [entry],
    }),
  );
  const [dts] = generateDtsBundle(
    [
      {
        filePath: entry,
        libraries: { importedLibraries: [...FRAMEWORKS], allowedTypesLibraries: [] },
        output: { noBanner: true },
      },
    ],
    { preferredConfigPath: config },
  );
  if (dts === undefined) throw new Error(`no declarations for ${framework}`);
  const icons = await listIcons();
  return icons.reduce((text, icon) => {
    const comment = `/** ${icon.words} */\n`;
    const at = text.indexOf(`${comment}export declare const ${icon.name}:`);
    if (at === -1) throw new Error(`${framework}.d.ts has no ${icon.name}`);
    const url = `data:image/svg+xml;base64,${btoa(picture(icon.d))}`;
    return `${text.slice(0, at)}/** ![](${url}) ${icon.words} */\n${text.slice(at + comment.length)}`;
  }, dts);
}

export async function packIcons(outdir: string): Promise<void> {
  // Not there until something is installed for this package alone
  await mkdir(join(HERE, 'node_modules'), { recursive: true });
  const temp = await mkdtemp(join(HERE, 'node_modules/.types-'));
  try {
    for (const framework of FRAMEWORKS) {
      // oxlint-disable no-await-in-loop -- 型の生成は同期の重い処理なので、並べても速くならない
      await Bun.write(join(outdir, `${framework}.js`), await script(framework));
      await Bun.write(join(outdir, `${framework}.d.ts`), await declarations(framework, temp));
      // oxlint-enable no-await-in-loop
    }
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
  for (const file of ['README.md', 'LICENSE'])
    // oxlint-disable-next-line no-await-in-loop -- 2 つだけ
    await Bun.write(join(outdir, file), Bun.file(join(HERE, file)));
  const { name, version, description, keywords, license, homepage, bugs, repository } = own;
  const manifest = {
    name,
    version,
    description,
    keywords,
    license,
    homepage,
    bugs,
    repository,
    type: 'module',
    sideEffects: false,
    exports: Object.fromEntries(
      FRAMEWORKS.map((f) => [`./${f}`, { types: `./${f}.d.ts`, default: `./${f}.js` }]),
    ),
    publishConfig: { access: 'public' },
    peerDependencies: Object.fromEntries(
      FRAMEWORKS.map((f) => [f, `>=${own.devDependencies[f].split('.')[0] ?? ''}`]),
    ),
    peerDependenciesMeta: Object.fromEntries(FRAMEWORKS.map((f) => [f, { optional: true }])),
  };
  await Bun.write(join(outdir, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}

if (import.meta.main) {
  const outdir = process.argv[2];
  if (outdir === undefined) throw new Error('usage: bun packages/icons/pack.ts <folder>');
  await packIcons(outdir);
}
