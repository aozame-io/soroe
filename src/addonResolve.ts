/** Turns the `addons` config into absolute module paths for the manager and preview bundles. */
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { AddonDefinition } from './addon';
import { isRecord, stringOr } from './guards';

export type ResolvedAddon = {
  id: string;
  manager?: string | undefined;
  preview?: string | undefined;
};

const ADDONS = resolve(import.meta.dir, 'addons');

/** Built-in addons, on unless listed in `disableAddons`. Controls, Actions, etc. are part of the core UI. */
export const BUILTIN_ADDONS: readonly ResolvedAddon[] = [
  {
    id: 'measure',
    manager: join(ADDONS, 'measure/manager.ts'),
    preview: join(ADDONS, 'measure/preview.ts'),
  },
  {
    id: 'pseudo-states',
    manager: join(ADDONS, 'pseudoStates/manager.ts'),
    preview: join(ADDONS, 'pseudoStates/preview.ts'),
  },
  { id: 'themes', manager: join(ADDONS, 'themes/manager.ts') },
  { id: 'links', preview: join(ADDONS, 'links/setup.ts') },
  { id: 'design', manager: join(ADDONS, 'design/manager.ts') },
  { id: 'msw', manager: join(ADDONS, 'msw/manager.ts'), preview: join(ADDONS, 'msw/preview.ts') },
  {
    id: 'i18n',
    manager: join(ADDONS, 'i18n/manager.ts'),
    preview: join(ADDONS, 'i18n/preview.ts'),
  },
];

export function toAddonDefinition(value: unknown): AddonDefinition | undefined {
  if (!isRecord(value)) return undefined;
  const id = stringOr(value['id']);
  if (id === undefined || id === '') return undefined;
  const manager = stringOr(value['manager']);
  const preview = stringOr(value['preview']);
  if (manager === undefined && preview === undefined) return undefined;
  return { id, manager, preview };
}

function resolvePath(spec: string | undefined, base: string): Promise<string | undefined> {
  if (spec === undefined) return Promise.resolve(undefined);
  if (spec.startsWith('file:')) return Promise.resolve(fileURLToPath(spec));
  if (isAbsolute(spec)) return Promise.resolve(spec);
  if (spec.startsWith('.')) return Promise.resolve(join(base, spec));
  return Bun.resolve(spec, base);
}

async function load(entry: string | AddonDefinition, root: string): Promise<ResolvedAddon> {
  if (typeof entry !== 'string') {
    return {
      id: entry.id,
      manager: await resolvePath(entry.manager, root),
      preview: await resolvePath(entry.preview, root),
    };
  }
  const file = await Bun.resolve(entry.startsWith('.') ? join(root, entry) : entry, root);
  const mod: unknown = await import(file);
  const def = toAddonDefinition(isRecord(mod) ? mod['default'] : undefined);
  if (def === undefined) {
    throw new Error(
      `Addon "${entry}" must default-export { id, manager?, preview? } (see defineAddon).`,
    );
  }
  const base = dirname(file);
  return {
    id: def.id,
    manager: await resolvePath(def.manager, base),
    preview: await resolvePath(def.preview, base),
  };
}

/** Built-ins (minus disabled ones) first, then the user's addons in config order. A later id replaces an earlier one. */
export async function resolveAddons(
  root: string,
  entries: readonly (string | AddonDefinition)[],
  disabled: readonly string[],
): Promise<ResolvedAddon[]> {
  const user = await Promise.all(entries.map((e) => load(e, root)));
  const byId = new Map<string, ResolvedAddon>();
  for (const a of [...BUILTIN_ADDONS, ...user]) {
    byId.delete(a.id);
    byId.set(a.id, a);
  }
  return [...byId.values()].filter((a) => !disabled.includes(a.id));
}
