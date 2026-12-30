/**
 * `.mdx` files that a module imports (a preview that imports its template for
 * `parameters.docs.page`): compiled like the docs pages, as Storybook's docs addon compiles every
 * `.mdx` file. Without this, the import was the address of the file.
 */
import { afterAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { BunPlugin } from 'bun';

import { CONFIG_ENV, encodeStories, STORIES_ENV } from '../../src/compile/bundler/devBunfig';
import { MDX_ADDON } from '../../src/compile/indexer/mdxAddon';
import { importedMdx, mdxImportPlugin } from '../../src/compile/indexer/mdxImportPlugin';
import { loadConfig } from '../../src/server/config/config';

const root = join(import.meta.dir, '../../examples/react');
const page = join(root, 'docs/guide.mdx');
const dirs: string[] = [];
const temp = async (): Promise<string> => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-mdx-import-'));
  dirs.push(dir);
  return dir;
};
afterAll(async () => {
  await Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

/** Bundles a module that imports the page, and gives the code. */
async function bundled(plugin: BunPlugin): Promise<string> {
  const dir = await temp();
  const entry = join(dir, 'preview.ts');
  await Bun.write(
    entry,
    `import Template from ${JSON.stringify(page)};\nexport const parameters = { docs: { page: Template } };\n`,
  );
  const result = await Bun.build({
    entrypoints: [entry],
    plugins: [plugin],
    target: 'browser',
    // The page's own imports (blocks, stories) are not what is looked at here
    packages: 'external',
    external: ['*.ts', '*.tsx', '*.css'],
  });
  const scripts = result.outputs.filter((file) => file.path.endsWith('.js'));
  const texts = await Promise.all(scripts.map((file) => file.text()));
  return texts.join('\n');
}

test('the import is the compiled page, not the address of the file', async () => {
  const config = { ...(await loadConfig(root)), cacheDir: await temp() };
  const code = await bundled(mdxImportPlugin(() => config));
  expect(code).toContain('ステータスの見せ方');
  expect(code).toContain('var guide_default = MDXContent;');
  expect(code).not.toMatch(/guide-\w+\.mdx/u);
});

test('without the MDX addon the file stays an asset, as before', async () => {
  const config = await loadConfig(root);
  const bare = { ...config, addons: config.addons.filter((a) => a.id !== MDX_ADDON) };
  expect(await importedMdx(page, { ...bare, cacheDir: await temp() })).toBeUndefined();
  const code = await bundled(mdxImportPlugin(() => bare));
  expect(code).toMatch(/guide_default = ".\/guide-\w+\.mdx"/u);
  expect(code).not.toContain('ステータスの見せ方');
});

test('the dev server loads the config of the project it was started for', async () => {
  const before = { stories: process.env[STORIES_ENV], dir: process.env[CONFIG_ENV] };
  process.env[STORIES_ENV] = encodeStories(root, []);
  process.env[CONFIG_ENV] = '';
  try {
    const { default: plugin } = await import('../../src/server/build/mdxImportServePlugin');
    expect(plugin.name).toBe('soroe:mdx-imports');
    expect(await bundled(plugin)).toContain('ステータスの見せ方');
  } finally {
    process.env[STORIES_ENV] = before.stories;
    process.env[CONFIG_ENV] = before.dir;
  }
}, 30_000);
