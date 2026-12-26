/**
 * Writes the package that npm gets: `bun packages/icons/pack.ts <folder>`. For each framework one
 * script and its types. The icons are plain functions, so bundlers drop the ones an app leaves out.
 * `<framework>/solid` gives the solid icons under the plain names, for an app that uses only those.
 */
import { join } from 'node:path';

import { frameworkTypes } from '../ui/frameworkTypes';
import { buildIcons, FRAMEWORKS, type Framework } from './build';
import { listIcons, picture, solidName } from './list';
import own from './package.json' with { type: 'json' };

const HERE = import.meta.dir;
/** The types, with the picture of each icon in its comment: editors show it. */
async function declarations(framework: Framework): Promise<string> {
  const [dts, icons] = await Promise.all([
    frameworkTypes(join(HERE, 'src/all.ts'), framework),
    listIcons(),
  ]);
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
  await Promise.all(
    FRAMEWORKS.map(async (framework) => {
      const { js, dts } = await solidOnly(framework);
      await Promise.all([
        Bun.write(join(outdir, `${framework}.d.ts`), await declarations(framework)),
        Bun.write(join(outdir, framework, 'solid.js'), js),
        Bun.write(join(outdir, framework, 'solid.d.ts'), dts),
      ]);
    }),
  );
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
