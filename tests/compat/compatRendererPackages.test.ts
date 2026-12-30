/** What a preview file calls from Storybook's renderer packages resolves to Soroe's with the compat plugin. */
import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { storybookCompat } from '../../src/compile/compat/plugin';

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
