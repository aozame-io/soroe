/**
 * Turns the `addons` config into module paths for the manager and preview bundles, the way
 * Storybook reads `addons` in main.ts:
 *
 * - `'<name>/preset'` (or a file that is not a package): a preset. Its `managerEntries(entries,
 *   options)` and `previewAnnotations(entries, options)` return the modules to load.
 * - `'<name>'`: `<name>/manager` and `<name>/preview` (package exports or files in the folder)
 *   are loaded when they exist, and `<name>/preset` is applied when it exists.
 * - `{ name, options }`: the same, with `options` handed to the preset.
 */
import { basename, extname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { AddonEntry, Features } from './define';
import { isRecord, stringArray } from './guards';
import { ownPath } from './ownPaths';

export type ResolvedAddon = {
  /** The name from the config (or the core addon's id). */
  id: string;
  /** Modules imported by the manager (they call `addons.register`). */
  managerEntries: string[];
  /** Modules whose exports (decorators, parameters, …) are added to the preview. */
  previewAnnotations: string[];
};

/**
 * Addons that are part of the core, like Storybook's measure: on unless `features` turns them off.
 * The optional ones (themes, pseudo-states, links, design, i18n) are listed in `addons` by the user,
 * e.g. `'web-catalog/addons/themes'`, as with Storybook's addon packages.
 */
export const BUILTIN_ADDONS: readonly ResolvedAddon[] = [
  {
    id: 'measure',
    managerEntries: [ownPath('#internal/addons/measure/manager')],
    previewAnnotations: [ownPath('#internal/addons/measure/preview')],
  },
];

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
  return {
    managerEntries: await absolute(await callHook(preset, 'managerEntries', options)),
    previewAnnotations: await absolute(await callHook(preset, 'previewAnnotations', options)),
  };
}

const isPresetFile = (file: string): boolean => basename(file, extname(file)) === 'preset';

async function load(entry: AddonEntry, root: string): Promise<ResolvedAddon> {
  const name = typeof entry === 'string' ? entry : entry.name;
  const options = typeof entry === 'string' ? {} : (entry.options ?? {});
  const spec = specifier(name, root);
  const direct = await tryResolve(spec, root);
  if (direct !== undefined && isPresetFile(direct))
    return { id: name, ...(await applyPreset(direct, options)) };

  const [preset, manager, preview] = await Promise.all(
    ['preset', 'manager', 'preview'].map((part) => tryResolve(`${spec}/${part}`, root)),
  );
  if (preset !== undefined || manager !== undefined || preview !== undefined) {
    const fromPreset =
      preset === undefined
        ? { managerEntries: [], previewAnnotations: [] }
        : await applyPreset(preset, options);
    return {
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

/** Core addons (minus features turned off) first, then the user's addons in config order. A later id replaces an earlier one. */
export async function resolveAddons(
  root: string,
  entries: readonly AddonEntry[],
  features: Readonly<Record<string, boolean | undefined>>,
): Promise<ResolvedAddon[]> {
  const user = await Promise.all(entries.map((e) => load(e, root)));
  const byId = new Map<string, ResolvedAddon>();
  for (const a of [...BUILTIN_ADDONS, ...user]) {
    byId.delete(a.id);
    byId.set(a.id, a);
  }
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
