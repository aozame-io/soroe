import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { buildStatic } from '../src/static';

const examples = join(import.meta.dir, '../examples');

test("kit.alias in SvelteKit's `'dir/*'` form, and packages that export only the `svelte` condition", async () => {
  const dir = await mkdtemp(join(examples, 'sveltekit/.tmp-'));
  try {
    await Bun.write(
      join(dir, 'svelte.config.js'),
      "export default { kit: { alias: { 'styles/*': 'src/styles/*' } } };\n",
    );
    await Bun.write(
      join(dir, 'src/styles/tokens.ts'),
      "export const tone = 'from-styles-alias';\n",
    );
    // Like @zag-js/svelte: no `default`, `import` or `browser` condition at all
    await Bun.write(
      join(dir, 'node_modules/svelte-only/package.json'),
      JSON.stringify({
        name: 'svelte-only',
        exports: { '.': { types: './x.d.ts', svelte: './src/index.js' } },
      }),
    );
    await Bun.write(
      join(dir, 'node_modules/svelte-only/src/index.js'),
      "export const lib = 'from-svelte-condition';\n",
    );
    await Bun.write(
      join(dir, 'src/A.stories.ts'),
      "import { tone } from 'styles/tokens.ts';\nimport { lib } from 'svelte-only';\nexport default { title: 'A', render: () => tone + lib };\nexport const B = {};\n",
    );
    await Bun.write(
      join(dir, 'bunfig.toml'),
      '[serve.static]\nplugins = ["../../../src/frameworks/sveltekit/plugin.ts"]\n',
    );
    await Bun.write(join(dir, 'web-catalog.config.ts'), "export default { renderer: 'svelte' };\n");
    const outDir = join(dir, 'out');
    const res = await buildStatic({ cwd: dir, outDir, quiet: true });
    const js = await Promise.all(
      res.files.filter((f) => f.endsWith('.js')).map(async (f) => Bun.file(join(outDir, f)).text()),
    );
    expect(js.join('\n')).toContain('from-styles-alias');
    expect(js.join('\n')).toContain('from-svelte-condition');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
