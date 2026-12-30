/** @soroe/addon-baseline: `manifests/baseline.json`, and the preset hook that adds it. */
import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { BaselineManifest } from '../../../packages/addon-baseline/src/shared';
import { buildIndex } from '../../../src/compile/indexer/indexer';
import { resolveAddons } from '../../../src/server/config/addonResolve';
import { loadConfig } from '../../../src/server/config/config';
import { buildManifests } from '../../../src/server/manifest/files';

const tmp = join(tmpdir(), `soroe-baseline-${process.pid}`);
afterAll(() => rm(tmp, { recursive: true, force: true }));

describe('experimental_manifests', () => {
  const vanilla = join(import.meta.dir, '../../../examples/vanilla');

  test('the addon writes its data', async () => {
    const config = await loadConfig(vanilla, { features: { componentsManifest: false } });
    const { index } = await buildIndex(config);
    const files = await buildManifests(config, index);
    expect([...files.keys()]).toEqual(['manifests/baseline.json']);
    const manifest = JSON.parse(files.get('manifests/baseline.json') ?? '') as BaselineManifest;
    // Real data: a property, a value and an attribute under the names the check looks for
    ['css.properties.corner-shape', 'css.properties.text-wrap.pretty'].forEach((key) => {
      expect(manifest.keys[key]).toBeDefined();
    });
    // Only HTML and CSS are checked
    expect(Object.keys(manifest.keys).filter((key) => /^(?:api|javascript)\./u.test(key))).toEqual(
      [],
    );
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
      entries: Object.values(index.entries).filter((e) => e.tags.includes('manifest')).length,
    });
    expect([...files.keys()].filter((f) => f.includes('bad'))).toEqual([]);
    expect(String(error.mock.calls[0]?.[0])).toContain('broken');
    error.mockRestore();
  });
});
