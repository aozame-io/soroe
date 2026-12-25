/**
 * Writes the package that npm gets: `bun packages/icons/pack.ts <folder>`. For each framework one
 * script and its types. The icons are plain functions, so bundlers drop the ones an app leaves out.
 * `<framework>/solid` gives the solid icons under the plain names, for an app that uses only those.
 */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { generateDtsBundle } from 'dts-bundle-generator';

import { buildIcons, FRAMEWORKS, type Framework } from './build';
import { listIcons, picture, solidName } from './list';
import own from './package.json' with { type: 'json' };

const HERE = import.meta.dir;
/** The types, with the picture of each icon in its comment: editors show it. */
async function declarations(framework: Framework, temp: string): Promise<string> {
  const config = join(temp, `${framework}.json`);
  const entry = join(HERE, 'src/all.ts');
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
  // The solid icons have no comment in their file: they get the words of the line icon
  return icons.reduce((text, icon) => {
    const line = `/** ${icon.words} */\nexport declare const ${icon.name}:`;
    const solid = `export declare const ${solidName(icon.name)}:`;
    if (!text.includes(line)) throw new Error(`${framework}.d.ts has no ${icon.name}`);
    if (!text.includes(solid)) throw new Error(`${framework}.d.ts has no ${solidName(icon.name)}`);
    const shown = (d: string, isSolid: boolean): string =>
      `/** ![](data:image/svg+xml;base64,${btoa(picture(d, isSolid))}) ${icon.words} */\n`;
    return text
      .replace(line, `${shown(icon.d, false)}export declare const ${icon.name}:`)
      .replace(solid, `${shown(icon.solid, true)}${solid}`);
  }, dts);
}

/** `StarSolidIcon as StarIcon` for every icon: what `<framework>/solid` gives. */
async function solidOnly(framework: Framework): Promise<{ js: string; dts: string }> {
  const icons = await listIcons();
  const names = icons.map(({ name }) => `  ${solidName(name)} as ${name},`).join('\n');
  const js = `export {\n${names}\n} from '../${framework}.js';\n`;
  return { js, dts: `export type { Icon, IconProps } from '../${framework}.js';\n${js}` };
}

export async function packIcons(outdir: string): Promise<void> {
  await buildIcons(outdir);
  // Not there until something is installed for this package alone
  await mkdir(join(HERE, 'node_modules'), { recursive: true });
  const temp = await mkdtemp(join(HERE, 'node_modules/.types-'));
  try {
    // oxlint-disable-next-line no-restricted-syntax -- 型の生成は同期の重い処理なので、並べても速くならない
    for (const framework of FRAMEWORKS) {
      // oxlint-disable no-await-in-loop -- 型の生成は同期の重い処理なので、並べても速くならない
      await Bun.write(join(outdir, `${framework}.d.ts`), await declarations(framework, temp));
      const { js, dts } = await solidOnly(framework);
      await Bun.write(join(outdir, framework, 'solid.js'), js);
      await Bun.write(join(outdir, framework, 'solid.d.ts'), dts);
      // oxlint-enable no-await-in-loop
    }
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
  // oxlint-disable-next-line no-restricted-syntax -- 2 つだけ
  for (const file of ['README.md', 'LICENSE'])
    // oxlint-disable-next-line no-await-in-loop -- 同上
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
      FRAMEWORKS.flatMap((f) => [
        [`./${f}`, { types: `./${f}.d.ts`, default: `./${f}.js` }],
        [`./${f}/solid`, { types: `./${f}/solid.d.ts`, default: `./${f}/solid.js` }],
      ]),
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
