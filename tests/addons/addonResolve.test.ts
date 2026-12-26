import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BUILTIN_ADDONS, type ResolvedAddon, resolveAddons } from '../../src/config/addonResolve';
import { loadConfig } from '../../src/config/config';
import type { AddonEntry } from '../../src/options/define';
import { serverLink } from '../../src/status/serverChannel';

const tmp = join(tmpdir(), `soroe-addon-resolve-${process.pid}`);
afterAll(() => rm(tmp, { recursive: true, force: true }));

/** The addon of the list, after the ones that are built in. */
const last = (addons: ResolvedAddon[]): ResolvedAddon | undefined => addons.at(-1);

describe('addon resolution', () => {
  test('core addons are on unless a feature turns them off', async () => {
    const all = await resolveAddons(tmp, [], {});
    expect(all.map((a) => a.id)).toEqual(BUILTIN_ADDONS.map((a) => a.id));
    expect(await resolveAddons(tmp, [], { measure: false, colorPicker: false })).toEqual([]);
  });

  test('the optional addons are registered by package name, as in Storybook', async () => {
    const root = join(import.meta.dir, '../../examples/react');
    const addons = await resolveAddons(
      root,
      [
        '@soroe/soroe/addons/themes',
        '@soroe/soroe/addons/pseudo-states',
        '@soroe/soroe/addons/links',
        '@soroe/soroe/addons/design',
      ],
      {},
    );
    const src = join(import.meta.dir, '../../src/addons');
    expect(addons.map((a) => [a.id, a.managerEntries, a.previewAnnotations])).toEqual([
      ['measure', [join(src, 'measure/manager.ts')], [join(src, 'measure/preview.ts')]],
      ['colorPicker', [join(src, 'colorPicker/manager.ts')], [join(src, 'colorPicker/preview.ts')]],
      ['@soroe/soroe/addons/themes', [join(src, 'themes/manager.ts')], []],
      [
        '@soroe/soroe/addons/pseudo-states',
        [join(src, 'pseudoStates/manager.ts')],
        [join(src, 'pseudoStates/preview.ts')],
      ],
      ['@soroe/soroe/addons/links', [], [join(src, 'links/preview.ts')]],
      [
        '@soroe/soroe/addons/design',
        [join(src, 'design/manager.ts')],
        [join(src, 'design/preview.ts')],
      ],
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
        '@soroe/soroe/addons/themes',
      ],
      {},
    );
    const src = join(import.meta.dir, '../../src/addons');
    expect(addons.map((a) => [a.id, a.managerEntries])).toEqual([
      ['measure', [join(src, 'measure/manager.ts')]],
      ['colorPicker', [join(src, 'colorPicker/manager.ts')]],
      ['@soroe/soroe/addons/pseudo-states', [join(src, 'pseudoStates/manager.ts')]],
      ['@soroe/soroe/addons/links', []],
      ['@soroe/soroe/addons/design', [join(src, 'design/manager.ts')]],
      ['@soroe/soroe/addons/tag-badges', [join(src, 'tagBadges/manager.ts')]],
      ['@soroe/soroe/addons/dark-mode', [join(src, 'darkMode/manager.ts')]],
      ['@soroe/soroe/addons/themes', [join(src, 'themes/manager.ts')]],
    ]);
    const warned = warn.mock.calls.map((c) => String(c[0]));
    warn.mockRestore();
    expect(warned).toHaveLength(3);
    expect(warned.find((w) => w.includes('@storybook/addon-a11y'))).toContain(
      'bun add -d @soroe/addon-a11y',
    );
    expect(warned.some((w) => w.includes('soroe test --visual'))).toBe(true);
    expect(warned.some((w) => w.includes('bunfig.toml'))).toBe(true);
  });

  test("Storybook's a11y addon name loads @soroe/addon-a11y when it is installed", async () => {
    const repo = join(import.meta.dir, '../..');
    const a11y = last(await resolveAddons(repo, ['@storybook/addon-a11y'], {}));
    expect(a11y?.id).toBe('@soroe/addon-a11y');
    expect(a11y?.previewAnnotations).toEqual([join(repo, 'packages/addon-a11y/src/preview.ts')]);
    expect(a11y?.managerEntries).toEqual([]);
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
    const real = last(await resolveAddons(root, ['@storybook/addon-themes'], {}, 'react'));
    expect(real?.id).toBe('@storybook/addon-themes');
    expect(real?.managerEntries[0]).toEndWith('addon-themes/manager.js');
    const light = last(await resolveAddons(root, ['@storybook/addon-themes'], {}));
    expect(light?.id).toBe('@soroe/soroe/addons/themes');
    const fallback = last(await resolveAddons(tmp, ['@storybook/addon-links'], {}, 'react'));
    expect(fallback?.id).toBe('@soroe/soroe/addons/links');
  });

  test('msw-storybook-addon: the installed package, or else the bundled addon', async () => {
    const repo = join(import.meta.dir, '../..');
    const real = last(await resolveAddons(repo, ['msw-storybook-addon'], {}));
    expect(real?.id).toBe('msw-storybook-addon');
    const own = last(await resolveAddons(tmp, ['msw-storybook-addon'], {}));
    expect(own?.id).toBe('@soroe/soroe/addons/msw');
    expect(own?.previewAnnotations).toEqual([join(repo, 'src/addons/msw/preview.ts')]);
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

  test('every function of a preset gets the project folder, with and without options', async () => {
    const root = join(tmp, 'rooted');
    await Bun.write(
      join(root, 'told/preset.ts'),
      `const told = (hook) => (value, options) => {
        (globalThis.toldPresets ??= []).push([hook, options.root, options.a]);
        return value;
      };
      export const managerEntries = told('managerEntries');
      export const previewAnnotations = told('previewAnnotations');
      export const stories = told('stories');
      export const staticDirs = told('staticDirs');
      export const experimental_indexers = told('experimental_indexers');
      export const experimental_manifests = told('experimental_manifests');
      export const experimental_serverChannel = told('experimental_serverChannel');
      export const mdxCompiler = (options) => told('mdxCompiler')(undefined, options);`,
    );
    const heardBy = async (entry: AddonEntry): Promise<unknown> => {
      Reflect.set(globalThis, 'toldPresets', []);
      const addon = last(await resolveAddons(root, [entry], {}));
      await addon?.stories?.([]);
      await addon?.staticDirs?.([], root);
      addon?.indexers?.([]);
      await addon?.manifests?.({}, { manifestEntries: [], index: { v: 5, entries: {} }, root });
      await addon?.serverChannel?.(serverLink(new Set()).channel);
      await addon?.mdxCompiler?.();
      return Reflect.get(globalThis, 'toldPresets');
    };
    const hooks = [
      'managerEntries',
      'previewAnnotations',
      'stories',
      'staticDirs',
      'experimental_indexers',
      'experimental_manifests',
      'experimental_serverChannel',
      'mdxCompiler',
    ];
    expect(await heardBy('./told')).toEqual(hooks.map((hook) => [hook, root, undefined]));
    expect(await heardBy({ name: './told', options: { a: 1 } })).toEqual(
      hooks.map((hook) => [hook, root, 1]),
    );
  });

  test('an addon with no entry point is an error', async () => {
    await expect(resolveAddons(tmp, ['./nothing-here'], {})).rejects.toThrow(
      /Could not resolve addon/u,
    );
  });

  test('loadConfig reads addons and features from the config file', async () => {
    const root = join(tmp, 'project');
    await Bun.write(
      join(root, 'soroe.config.ts'),
      "export default { addons: [{ name: './x', options: { a: 1 } }, 42], features: { measure: false, outline: 'no' }, tags: { beta: { defaultFilterSelection: 'exclude', hideFromSidebar: 'yes' }, internal: { hideFromAutodocs: true, defaultFilterSelection: 'maybe' }, junk: 1 } };",
    );
    await Bun.write(join(root, 'x/preview.ts'), 'export {};');
    const config = await loadConfig(root);
    expect(config.addons.map((a) => a.id)).toEqual(['colorPicker', './x']);
    // The Accessibility panel is off without @soroe/addon-a11y
    expect(config.features).toEqual({ measure: false, a11y: false });
    expect(config.tags).toEqual({
      beta: { defaultFilterSelection: 'exclude' },
      internal: { hideFromAutodocs: true },
    });
  });
});
