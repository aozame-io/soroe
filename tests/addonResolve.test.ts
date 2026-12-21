import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BUILTIN_ADDONS, resolveAddons } from '../src/addonResolve';
import { loadConfig } from '../src/config';

const tmp = join(tmpdir(), `wc-addon-resolve-${process.pid}`);
afterAll(() => rm(tmp, { recursive: true, force: true }));

describe('addon resolution', () => {
  test('core addons are on unless a feature turns them off', async () => {
    const all = await resolveAddons(tmp, [], {});
    expect(all.map((a) => a.id)).toEqual(BUILTIN_ADDONS.map((a) => a.id));
    expect(await resolveAddons(tmp, [], { measure: false })).toEqual([]);
  });

  test('the optional addons are registered by package name, as in Storybook', async () => {
    const root = join(import.meta.dir, '../examples/react');
    const addons = await resolveAddons(
      root,
      [
        'web-catalog/addons/themes',
        'web-catalog/addons/pseudo-states',
        'web-catalog/addons/links',
        'web-catalog/addons/design',
      ],
      {},
    );
    const src = join(import.meta.dir, '../src/addons');
    expect(addons.map((a) => [a.id, a.managerEntries, a.previewAnnotations])).toEqual([
      ['measure', [join(src, 'measure/manager.ts')], [join(src, 'measure/preview.ts')]],
      ['web-catalog/addons/themes', [join(src, 'themes/manager.ts')], []],
      [
        'web-catalog/addons/pseudo-states',
        [join(src, 'pseudoStates/manager.ts')],
        [join(src, 'pseudoStates/preview.ts')],
      ],
      ['web-catalog/addons/links', [], [join(src, 'links/preview.ts')]],
      ['web-catalog/addons/design', [join(src, 'design/manager.ts')], []],
    ]);
  });

  test('Storybook addon names load the bundled addons, built-ins are skipped', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    const addons = await resolveAddons(
      tmp,
      [
        '@storybook/addon-docs',
        { name: '@storybook/addon-a11y', options: {} },
        '@storybook/addon-themes',
        'storybook-addon-pseudo-states',
        '@storybook/addon-links',
        '@storybook/addon-designs',
        'storybook-addon-tag-badges',
        '@vueless/storybook-dark-mode',
        '@chromatic-com/storybook',
        '@storybook/addon-webpack5-compiler-swc',
        // Listed twice (under both names): loaded once.
        'web-catalog/addons/themes',
      ],
      {},
    );
    const src = join(import.meta.dir, '../src/addons');
    expect(addons.map((a) => [a.id, a.managerEntries])).toEqual([
      ['measure', [join(src, 'measure/manager.ts')]],
      ['web-catalog/addons/pseudo-states', [join(src, 'pseudoStates/manager.ts')]],
      ['web-catalog/addons/links', []],
      ['web-catalog/addons/design', [join(src, 'design/manager.ts')]],
      ['web-catalog/addons/tag-badges', [join(src, 'tagBadges/manager.ts')]],
      ['web-catalog/addons/dark-mode', [join(src, 'darkMode/manager.ts')]],
      ['web-catalog/addons/themes', [join(src, 'themes/manager.ts')]],
    ]);
    const warned = warn.mock.calls.map((c) => String(c[0]));
    warn.mockRestore();
    expect(warned).toHaveLength(2);
    expect(warned[0]).toContain('web-catalog test --visual');
    expect(warned[1]).toContain('bunfig.toml');
  });

  test('React mode keeps an installed Storybook addon, and falls back when it is missing', async () => {
    const root = join(tmp, 'react-mode');
    const pkg = join(root, 'node_modules/@storybook/addon-themes');
    await Bun.write(
      join(pkg, 'package.json'),
      JSON.stringify({
        name: '@storybook/addon-themes',
        exports: { './manager': './manager.js', './package.json': './package.json' },
      }),
    );
    await Bun.write(join(pkg, 'manager.js'), 'export {};');
    const [, real] = await resolveAddons(root, ['@storybook/addon-themes'], {}, 'react');
    expect(real?.id).toBe('@storybook/addon-themes');
    expect(real?.managerEntries[0]).toEndWith('addon-themes/manager.js');
    const [, light] = await resolveAddons(root, ['@storybook/addon-themes'], {});
    expect(light?.id).toBe('web-catalog/addons/themes');
    const [, fallback] = await resolveAddons(tmp, ['@storybook/addon-links'], {}, 'react');
    expect(fallback?.id).toBe('web-catalog/addons/links');
  });

  test('a local folder with manager / preview files, and a preset with options', async () => {
    const dir = join(tmp, 'my-addon');
    await mkdir(dir, { recursive: true });
    await Bun.write(join(dir, 'manager.ts'), 'export {};');
    await Bun.write(join(dir, 'preview.ts'), 'export const parameters = {};');
    const presetDir = join(tmp, 'with-preset');
    await mkdir(presetDir, { recursive: true });
    await Bun.write(join(presetDir, 'extra.ts'), 'export {};');
    await Bun.write(
      join(presetDir, 'preset.ts'),
      [
        "export const managerEntries = (entries = []) => [...entries, './extra.ts'];",
        'export const previewAnnotations = (entries = [], options = {}) =>',
        "  options.withPreview ? [...entries, new URL('./extra.ts', import.meta.url).pathname] : entries;",
      ].join('\n'),
    );
    const ok = await resolveAddons(
      tmp,
      ['./my-addon', { name: './with-preset/preset.ts', options: { withPreview: true } }],
      {},
    );
    const mine = ok.find((a) => a.id === './my-addon');
    expect(mine?.managerEntries).toEqual([join(dir, 'manager.ts')]);
    expect(mine?.previewAnnotations).toEqual([join(dir, 'preview.ts')]);
    const preset = ok.find((a) => a.id === './with-preset/preset.ts');
    expect(preset?.managerEntries).toEqual([join(presetDir, 'extra.ts')]);
    expect(preset?.previewAnnotations).toEqual([join(presetDir, 'extra.ts')]);
    const folder = await resolveAddons(tmp, ['./with-preset'], {});
    expect(folder.at(-1)?.previewAnnotations).toEqual([]);
  });

  test('an addon with no entry point is an error', async () => {
    await expect(resolveAddons(tmp, ['./nothing-here'], {})).rejects.toThrow(
      /Could not resolve addon/u,
    );
  });

  test('loadConfig reads addons and features from the config file', async () => {
    const root = join(tmp, 'project');
    await Bun.write(
      join(root, 'web-catalog.config.ts'),
      "export default { addons: [{ name: './x', options: { a: 1 } }, 42], features: { measure: false, outline: 'no' }, tags: { beta: { defaultFilterSelection: 'exclude', hideFromSidebar: 'yes' }, internal: { hideFromAutodocs: true, defaultFilterSelection: 'maybe' }, junk: 1 } };",
    );
    await Bun.write(join(root, 'x/preview.ts'), 'export {};');
    const config = await loadConfig(root);
    expect(config.addons.map((a) => a.id)).toEqual(['./x']);
    expect(config.features).toEqual({ measure: false });
    expect(config.tags).toEqual({
      beta: { defaultFilterSelection: 'exclude' },
      internal: { hideFromAutodocs: true },
    });
  });
});
