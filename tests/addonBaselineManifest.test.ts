/** @soroe/addon-baseline: `manifests/baseline.json`, and the preset hook that adds it. */
import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { baselineManifest } from '../packages/addon-baseline/src/manifest';
import type { BaselineManifest } from '../packages/addon-baseline/src/shared';
import { resolveAddons } from '../src/addonResolve';
import { loadConfig } from '../src/config';
import { buildIndex } from '../src/indexer';
import { buildManifests } from '../src/manifest/files';

const tmp = join(tmpdir(), `soroe-baseline-${process.pid}`);
afterAll(() => rm(tmp, { recursive: true, force: true }));

describe('experimental_manifests', () => {
  const vanilla = join(import.meta.dir, '../examples/vanilla');

  test('the addon writes its data and the web APIs of the files each story imports', async () => {
    const config = await loadConfig(vanilla, { features: { componentsManifest: false } });
    const { index } = await buildIndex(config);
    const files = await buildManifests(config, index);
    expect([...files.keys()]).toEqual(['manifests/baseline.json']);
    const manifest = JSON.parse(files.get('manifests/baseline.json') ?? '') as BaselineManifest;
    expect(manifest.stories['./src/Tip.stories.ts']).toEqual(['src/swap.ts']);
    expect(manifest.files['src/swap.ts']).toEqual([
      ['api.Document.startViewTransition', 'document.startViewTransition', false],
    ]);
    // Real data: a property, a value and an attribute under the names the check looks for
    for (const key of ['css.properties.corner-shape', 'css.properties.text-wrap.pretty'])
      expect(manifest.keys[key]).toBeDefined();
    // API keys that nothing uses would only make the file larger
    expect(manifest.keys['api.EyeDropper']).toBeUndefined();
  });

  test('presets get the manifests so far; one that fails is reported and skipped', async () => {
    const write = async (name: string, code: string): Promise<void> => {
      await mkdir(join(tmp, name), { recursive: true });
      await Bun.write(join(tmp, name, 'preset.ts'), code);
    };
    await write(
      'one',
      `export const experimental_manifests = (existing, { manifestEntries, word }) =>
         ({ ...existing, one: { word, seen: Object.keys(existing), entries: manifestEntries.length }, '../bad': 1 });`,
    );
    await write(
      'two',
      "export const experimental_manifests = () => { throw new Error('broken'); };",
    );
    const error = spyOn(console, 'error').mockImplementation(() => undefined);
    const base = await loadConfig(vanilla);
    const addons = await resolveAddons(
      tmp,
      [{ name: './one', options: { word: 'hi' } }, './two'],
      {},
    );
    const { index } = await buildIndex(base);
    const files = await buildManifests({ ...base, addons }, index);
    expect(JSON.parse(files.get('manifests/one.json') ?? '')).toEqual({
      word: 'hi',
      seen: ['components', 'docs'],
      entries: Object.keys(index.entries).length,
    });
    expect([...files.keys()].filter((f) => f.includes('bad'))).toEqual([]);
    expect(String(error.mock.calls[0]?.[0])).toContain('broken');
    error.mockRestore();
  });

  test('scripts of components are read; a file that is not JavaScript is skipped', async () => {
    const root = join(tmp, 'project');
    const code = 'new EyeDropper()';
    await Promise.all([
      Bun.write(
        join(root, 'a.stories.ts'),
        "import './a'; import './b'; import './c.vue'; import './d.json'; import './e';",
      ),
      Bun.write(join(root, 'a.ts'), 'const a: string = {{'),
      Bun.write(join(root, 'b.tsx'), `export const b = <p>{${code}}</p>;`),
      Bun.write(join(root, 'c.vue'), `<script setup lang="ts">${code} as unknown</script><p/>`),
      Bun.write(join(root, 'd.json'), '{}'),
      Bun.write(join(root, 'e.js'), `export const e = ${code};`),
    ]);
    const entry = { type: 'story', importPath: './a.stories.ts' };
    const { files, stories, keys } = await baselineManifest({
      index: { entries: { entry } },
      root,
    });
    expect(Object.keys(files).toSorted()).toEqual(['b.tsx', 'c.vue', 'e.js']);
    expect(stories['./a.stories.ts']?.toSorted()).toEqual(['b.tsx', 'c.vue', 'e.js']);
    expect(keys['api.EyeDropper']).toBeDefined();
  });
});
