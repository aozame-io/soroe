/**
 * Turns the `addons` config into module paths for the manager and preview bundles, the way
 * Storybook reads `addons` in main.ts:
 *
 * - `'<name>/preset'` (or a file that is not a package): a preset. Its `managerEntries(entries,
 *   options)` and `previewAnnotations(entries, options)` return the modules to load.
 *   Its `experimental_indexers(existing, options)` adds indexers (src/indexer/customIndexer.ts).
 * - `'<name>'`: `<name>/manager` and `<name>/preview` (package exports or files in the folder)
 *   are loaded when they exist, and `<name>/preset` is applied when it exists.
 * - `{ name, options }`: the same, with `options` handed to the preset.
 * - Every preset function also gets `root` in its options: the project's folder, which `--cwd` may set.
 */
import { basename, extname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { isRecord, stringArray } from '../guards';
import { toIndexerHook, type IndexerHook } from '../indexer/customIndexer';
import { MDX_ADDON } from '../indexer/mdxAddon';
import { type StoriesHook, toStoriesHook } from '../indexer/storiesSpec';
import { log } from '../log';
import { type ManifestsHook, manifestsHook } from '../manifest/hook';
import type { AddonEntry, Features } from '../options/define';
import { ownPath, PACKAGE_ROOT } from '../ownPaths';
import type { ServerChannel } from '../status/serverChannel';
import { type StaticDirsHook, toStaticDirsHook } from './staticDirs';

export type ResolvedAddon = {
  /** The name from the config (or the core addon's id). */
  id: string;
  /** Modules imported by the manager (they call `addons.register`). */
  managerEntries: string[];
  /** Modules whose exports (decorators, parameters, …) are added to the preview. */
  previewAnnotations: string[];
  /**
   * The preset's `mdxCompiler(options)` (the MDX addon): creates the MDX → JS compiler. Called only
   * when the project has `.mdx` files.
   */
  mdxCompiler?: (() => Promise<unknown>) | undefined;
  /** The preset's `staticDirs(entries, options)`: gets the folders so far, returns all of them. */
  staticDirs?: StaticDirsHook | undefined;
  /** The preset's `stories(entries, options)`: gets the globs so far, returns all of them. */
  stories?: StoriesHook | undefined;
  /** The preset's `experimental_serverChannel(channel, options)`: runs in the dev server at start. */
  serverChannel?: ((channel: ServerChannel) => Promise<unknown>) | undefined;
  indexers?: IndexerHook | undefined;
  manifests?: ManifestsHook | undefined;
};

/**
 * Addons that are part of the core, like Storybook's measure: on unless `features` turns them off.
 * The optional ones (themes, pseudo-states, links, design, i18n) are listed in `addons` by the user,
 * e.g. `'@soroe/soroe/addons/themes'`, as with Storybook's addon packages.
 */
export const BUILTIN_ADDONS: readonly ResolvedAddon[] = [
  {
    id: 'measure',
    managerEntries: [ownPath('#internal/addons/measure/manager')],
    previewAnnotations: [ownPath('#internal/addons/measure/preview')],
  },
  {
    id: 'colorPicker',
    managerEntries: [ownPath('#internal/addons/colorPicker/manager')],
    previewAnnotations: [ownPath('#internal/addons/colorPicker/preview')],
  },
];

/** The accessibility addon (a separate package, like Storybook's a11y addon): axe-core is large. */
export const A11Y_ADDON = '@soroe/addon-a11y';

/** Runs as it is, but its package requires all of Storybook, so a project may leave it out. */
const MSW_ADDON = 'msw-storybook-addon';

/**
 * Storybook addon packages that soroe answers itself, so the `addons` list of a main.ts can be
 * copied as it is. A bundled addon takes the package's place (it reads the same parameters and
 * globals, and does without React); `'builtin'` features are part of the catalog already;
 * `'none'` ones have no counterpart and are skipped with a warning.
 */
const STORYBOOK_ADDONS: Readonly<Record<string, string>> = {
  '@storybook/addon-themes': '@soroe/soroe/addons/themes',
  '@storybook/addon-links': '@soroe/soroe/addons/links',
  '@storybook/addon-designs': '@soroe/soroe/addons/design',
  'storybook-addon-pseudo-states': '@soroe/soroe/addons/pseudo-states',
  'storybook-addon-remix-react-router': '@soroe/soroe/addons/react-router',
  'storybook-addon-rtl': '@soroe/soroe/addons/rtl',
  'storybook-i18n': '@soroe/soroe/addons/i18n',
  'storybook-react-i18next': '@soroe/soroe/addons/react-i18next',
  [MSW_ADDON]: '@soroe/soroe/addons/msw',
  'storybook-addon-tag-badges': '@soroe/soroe/addons/tag-badges',
  'storybook-dark-mode': '@soroe/soroe/addons/dark-mode',
  '@vueless/storybook-dark-mode': '@soroe/soroe/addons/dark-mode',
  '@storybook/addon-mcp': 'builtin',
  '@storybook/addon-vitest': 'builtin',
  '@storybook/addon-coverage': 'builtin',
  '@storybook/addon-essentials': 'builtin',
  '@storybook/addon-actions': 'builtin',
  '@storybook/addon-backgrounds': 'builtin',
  '@storybook/addon-controls': 'builtin',
  '@storybook/addon-highlight': 'builtin',
  '@storybook/addon-interactions': 'builtin',
  '@storybook/addon-measure': 'builtin',
  '@storybook/addon-outline': 'builtin',
  '@storybook/addon-toolbars': 'builtin',
  '@storybook/addon-viewport': 'builtin',
  '@storybook/addon-onboarding': 'none',
  '@chromatic-com/storybook': 'none',
  '@storybook/addon-webpack5-compiler-swc': 'none',
  '@storybook/addon-webpack5-compiler-babel': 'none',
  '@storybook/addon-styling-webpack': 'none',
};

const WHY_NONE: Readonly<Record<string, string>> = {
  '@storybook/addon-onboarding': 'the onboarding tour is specific to Storybook',
  '@chromatic-com/storybook': 'use `soroe test --visual` for visual tests',
};

/**
 * What a Storybook addon name stands for here: the bundled addon to load instead, or `undefined`
 * when there is nothing to load. With `managerMode: 'react'`, an installed package is used as it
 * is (the compatibility mode runs it), and only a missing one falls back to the bundled addon.
 * An installed msw-storybook-addon is always used: it has no UI, and the preview imports it too.
 */
async function storybookAddon(
  name: string,
  root: string,
  react: boolean,
): Promise<{ use: string | undefined } | undefined> {
  // The docs addon's MDX part is @soroe/addon-mdx: use it (with the same options) when installed.
  if (name === '@storybook/addon-docs') {
    const mdx = await tryResolve(`${MDX_ADDON}/package.json`, root);
    return { use: mdx === undefined ? undefined : MDX_ADDON };
  }
  if (name === '@storybook/addon-a11y') {
    if ((await tryResolve(`${A11Y_ADDON}/package.json`, root)) !== undefined)
      return { use: A11Y_ADDON };
    log.warn(
      `addon "${name}" needs ${A11Y_ADDON}: install it with "bun add -d ${A11Y_ADDON}" for the Accessibility panel and checks.`,
    );
    return { use: undefined };
  }
  // Part of the Svelte renderer. The package is a Vite plugin, so not even React mode runs it.
  if (name === '@storybook/addon-svelte-csf') return { use: undefined };
  const target = STORYBOOK_ADDONS[name];
  if (target === undefined) return undefined;
  if (target === 'builtin') return { use: undefined };
  if (target === 'none') {
    const why = WHY_NONE[name] ?? 'bundling is configured with Bun plugins in bunfig.toml';
    log.warn(`addon "${name}" has no soroe counterpart and is skipped (${why}).`);
    return { use: undefined };
  }
  if (
    (react || name === MSW_ADDON) &&
    (await tryResolve(`${name}/package.json`, root)) !== undefined
  )
    return undefined;
  return { use: target };
}

function specifier(name: string, root: string): string {
  if (name.startsWith('file:')) return fileURLToPath(name);
  if (name.startsWith('.')) return join(root, name);
  return name;
}

async function tryResolve(spec: string, from: string): Promise<string | undefined> {
  try {
    return await Bun.resolve(spec, from);
  } catch {
    return undefined;
  }
}

async function callHook(
  preset: Record<string, unknown>,
  key: string,
  options: Record<string, unknown>,
): Promise<string[]> {
  const hook = preset[key];
  if (typeof hook === 'function') {
    const out: unknown = await Reflect.apply(hook, preset, [[], options]);
    return stringArray(out) ?? [];
  }
  return stringArray(hook) ?? [];
}

async function applyPreset(
  file: string,
  options: Record<string, unknown>,
): Promise<Omit<ResolvedAddon, 'id'>> {
  const mod: unknown = await import(file);
  const exports = isRecord(mod) ? mod : {};
  const preset = isRecord(exports['default']) ? exports['default'] : exports;
  const from = join(file, '..');
  const absolute = (paths: string[]): Promise<string[]> =>
    Promise.all(
      paths.map(async (p) =>
        isAbsolute(p) ? p : ((await tryResolve(specifier(p, from), from)) ?? p),
      ),
    );
  const mdx = preset['mdxCompiler'];
  const channelHook = preset['experimental_serverChannel'];
  return {
    managerEntries: await absolute(await callHook(preset, 'managerEntries', options)),
    previewAnnotations: await absolute(await callHook(preset, 'previewAnnotations', options)),
    stories: toStoriesHook(preset['stories'], options),
    staticDirs: toStaticDirsHook(preset['staticDirs'], options),
    indexers: toIndexerHook(preset['experimental_indexers'], options),
    ...manifestsHook(preset['experimental_manifests'], options),
    ...(typeof mdx === 'function'
      ? {
          mdxCompiler: (): Promise<unknown> =>
            Promise.resolve(Reflect.apply(mdx, preset, [options])),
        }
      : {}),
    ...(typeof channelHook === 'function'
      ? {
          serverChannel: (channel: ServerChannel): Promise<unknown> =>
            Promise.resolve(Reflect.apply(channelHook, preset, [channel, options])),
        }
      : {}),
  };
}

async function load(
  entry: AddonEntry,
  root: string,
  react: boolean,
): Promise<ResolvedAddon | undefined> {
  const given = typeof entry === 'string' ? entry : entry.name;
  const options = { ...(typeof entry === 'string' ? {} : entry.options), root };
  const alias = await storybookAddon(given, root, react);
  if (alias !== undefined && alias.use === undefined) return undefined;
  const name = alias?.use ?? given;
  // Bundled addons come from the running soroe itself, wherever the project installed it.
  const from = name.startsWith('@soroe/soroe/') ? PACKAGE_ROOT : root;
  const spec = specifier(name, root);
  const direct = await tryResolve(spec, from);
  if (direct !== undefined && basename(direct, extname(direct)) === 'preset')
    return { id: name, ...(await applyPreset(direct, options)) };

  const [preset, manager, preview] = await Promise.all(
    ['preset', 'manager', 'preview'].map((part) => tryResolve(`${spec}/${part}`, from)),
  );
  if (preset !== undefined || manager !== undefined || preview !== undefined) {
    const fromPreset =
      preset === undefined
        ? { managerEntries: [], previewAnnotations: [] }
        : await applyPreset(preset, options);
    return {
      ...fromPreset,
      id: name,
      managerEntries: [...(manager === undefined ? [] : [manager]), ...fromPreset.managerEntries],
      previewAnnotations: [
        ...(preview === undefined ? [] : [preview]),
        ...fromPreset.previewAnnotations,
      ],
    };
  }
  if (direct !== undefined) return { id: name, ...(await applyPreset(direct, options)) };
  throw new Error(
    `Could not resolve addon "${name}": none of its preset, manager or preview entry points exist.`,
  );
}

/**
 * Core addons (minus features turned off) first, then the user's addons in config order. A later
 * id replaces an earlier one. Storybook addon names are mapped first (see `STORYBOOK_ADDONS`).
 */
export async function resolveAddons(
  root: string,
  entries: readonly AddonEntry[],
  features: Readonly<Record<string, boolean | undefined>>,
  managerMode: 'light' | 'react' = 'light',
): Promise<ResolvedAddon[]> {
  const loaded = await Promise.all(entries.map((e) => load(e, root, managerMode === 'react')));
  const user = loaded.filter((a) => a !== undefined);
  const byId = new Map<string, ResolvedAddon>();
  [...BUILTIN_ADDONS, ...user].forEach((a) => {
    byId.delete(a.id);
    byId.set(a.id, a);
  });
  const builtin = new Set(BUILTIN_ADDONS.map((a) => a.id));
  return [...byId.values()].filter((a) => !builtin.has(a.id) || features[a.id] !== false);
}

/** `features` from a config file: only boolean values are kept. */
export function toFeatures(value: unknown): Features | undefined {
  if (!isRecord(value)) return undefined;
  return Object.fromEntries(Object.entries(value).filter(([, v]) => typeof v === 'boolean'));
}

/** `addons` from a config file: names, or `{ name, options }`. */
export function toAddons(value: unknown): AddonEntry[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.flatMap((v: unknown): AddonEntry[] => {
    if (typeof v === 'string') return [v];
    if (!isRecord(v) || typeof v['name'] !== 'string') return [];
    return [{ name: v['name'], options: isRecord(v['options']) ? v['options'] : undefined }];
  });
}
