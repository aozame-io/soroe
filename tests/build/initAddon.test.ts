import { describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { addonFiles, initAddon } from '../../src/server/cli/initAddon';
import { resolveAddons } from '../../src/server/config/addonResolve';

const SAMPLE = join(import.meta.dir, '../../examples/vanilla');

describe('init addon', () => {
  test('the sample addon in examples/vanilla is exactly what the scaffold writes', async () => {
    const files = addonFiles('outline-count');
    const sample = await Promise.all(
      Object.keys(files).map(async (rel) => [rel, await Bun.file(join(SAMPLE, rel)).text()]),
    );
    expect(Object.fromEntries(sample)).toEqual(files);
  });

  test('names become ids, parameter keys and titles', () => {
    const files = addonFiles('design-tokens');
    expect(files['addons/design-tokens/constants.ts']).toContain("ADDON_ID = 'design-tokens'");
    expect(files['addons/design-tokens/constants.ts']).toContain("PARAM_KEY = 'designTokens'");
    expect(files['addons/design-tokens/manager.ts']).toContain("title: 'Design Tokens'");
    expect(() => addonFiles('Bad Name')).toThrow('lowercase');
  });

  test('writes the files, keeps existing ones, and the result resolves as an addon', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'soroe-init-addon-'));
    try {
      await initAddon(dir, 'notes');
      await Bun.write(join(dir, 'addons/notes/manager.ts'), '// mine');
      await initAddon(dir, 'notes');
      const written = await readdir(join(dir, 'addons/notes'));
      expect(written.toSorted()).toEqual(['constants.ts', 'manager.ts', 'preview.ts']);
      expect(await Bun.file(join(dir, 'addons/notes/manager.ts')).text()).toBe('// mine');
      const resolved = await resolveAddons(dir, ['./addons/notes'], {});
      const addon = resolved.at(-1);
      expect(addon?.managerEntries).toEqual([join(dir, 'addons/notes/manager.ts')]);
      expect(addon?.previewAnnotations).toEqual([join(dir, 'addons/notes/preview.ts')]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
