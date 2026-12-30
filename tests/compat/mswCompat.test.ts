/** `@soroe/soroe/storybook-compat` answers imports of a msw-storybook-addon that is not installed. */
import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { storybookCompat } from '../../src/compile/compat/plugin';

const root = join(import.meta.dir, '../..');

async function bundle(code: string, plugin: ReturnType<typeof storybookCompat>) {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-msw-compat-'));
  try {
    await Bun.write(join(dir, 'entry.ts'), code);
    return await Bun.build({
      entrypoints: [join(dir, 'entry.ts')],
      plugins: [plugin],
      throw: false,
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test('msw-storybook-addon resolves to the bundled addon only when it is not installed', async () => {
  const inputs = async (dir: string): Promise<string[]> => {
    const seen: string[] = [];
    const plugin = storybookCompat(dir);
    // `msw` is not installed next to the entry: only which file answers the import matters here
    const res = await bundle("import { mswLoader } from 'msw-storybook-addon/csf3'; mswLoader();", {
      ...plugin,
      setup: async (build) => {
        build.onLoad({ filter: /[/\\]msw[/\\]csf3\.ts$/u }, (args) => {
          seen.push(args.path);
          return { contents: 'export const mswLoader = () => {};', loader: 'ts' };
        });
        await plugin.setup(build);
      },
    });
    expect(res.success).toBe(dir !== root);
    return seen;
  };
  expect(await inputs(tmpdir())).toEqual([join(root, 'src/ui/addons/msw/csf3.ts')]);
  // Installed: left to the bundler, which finds the package from a file of the project
  expect(await inputs(root)).toEqual([]);
});
