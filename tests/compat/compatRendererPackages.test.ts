/** What a preview file calls from Storybook's renderer packages resolves to Soroe's with the compat plugin. */
import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { storybookCompat } from '../../src/compile/compat/plugin';
import { definePreview } from '../../src/story/run/csfFactories';
import addonFactory from '../../src/ui/compat/addonFactory';

const root = resolve(import.meta.dir, '../..');

test('setup of the Vue packages and the element manifest of the web components packages', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-compat-'));
  try {
    await Bun.write(
      join(dir, 'entry.ts'),
      [
        "import { setup } from '@storybook/vue3-vite';",
        "import { setup as same } from '@storybook/vue3';",
        "import { setCustomElementsManifest } from '@storybook/web-components-vite';",
        "import { getCustomElementsManifest } from '@storybook/web-components';",
        'console.log(setup, same, setCustomElementsManifest, getCustomElementsManifest);',
      ].join('\n'),
    );
    const res = await Bun.build({
      entrypoints: [join(dir, 'entry.ts')],
      target: 'browser',
      plugins: [storybookCompat(root)],
      throw: false,
    });
    expect(res.logs.map(String)).toEqual([]);
    expect(res.success).toBe(true);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('the default Storybook 11 setup: definePreview of the framework, addonA11y() and addonDocs()', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-compat-'));
  try {
    // The packages as npm has them, with an entry that Soroe cannot run
    await Bun.write(
      join(dir, 'node_modules/@storybook/react/index.js'),
      "throw new Error('the real package');",
    );
    await Bun.write(
      join(dir, 'node_modules/@storybook/react/package.json'),
      JSON.stringify({ name: '@storybook/react', main: 'index.js' }),
    );
    await Bun.write(join(dir, 'node_modules/an-addon/index.js'), "import '@storybook/react';");
    await Bun.write(
      join(dir, 'preview.ts'),
      [
        "import { definePreview } from '@storybook/react-vite';",
        "import { definePreview as vue } from '@storybook/vue3-vite';",
        "import addonA11y from '@storybook/addon-a11y';",
        "import addonDocs from '@storybook/addon-docs';",
        'const parameters = { layout: "centered" };',
        'const preview = definePreview({ addons: [addonA11y(), addonDocs()], parameters });',
        'console.log(preview.composed.parameters.layout, typeof vue);',
      ].join('\n'),
    );
    const build = (entry: string) =>
      Bun.build({
        entrypoints: [join(dir, entry)],
        target: 'bun',
        plugins: [storybookCompat(root)],
        throw: false,
      });
    const res = await build('preview.ts');
    expect(res.logs.map(String)).toEqual([]);
    const out = join(dir, 'out.js');
    await Bun.write(out, (await res.outputs[0]?.text()) ?? '');
    const printed = await Bun.$`bun ${out}`.text();
    expect(printed.trim()).toBe('centered function');
    // A package keeps the real one
    const addon = await build('node_modules/an-addon/index.js');
    expect(await addon.outputs[0]?.text()).toContain('the real package');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('addonA11y() and addonDocs() of a preview change nothing in it', () => {
  const parameters = { layout: 'centered' };
  const without = definePreview({ parameters });
  const preview = definePreview({ addons: [addonFactory(), addonFactory()], parameters });
  expect(preview.composed).toEqual(without.composed);
});
