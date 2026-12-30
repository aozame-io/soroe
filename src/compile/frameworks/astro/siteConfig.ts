/**
 * The `vite` part of the site's `astro.config.*`: Tailwind's plugin, `define`, aliases and the `css`
 * options are for the components too. Nothing else of the config is read (integrations would start
 * Astro's own build).
 */
// oxlint-disable node/no-sync -- 起動のときに 1 回だけ読む
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { isRecord } from '../../../shared/guards';
import { log } from '../../../shared/log';

const NAMES = ['mjs', 'ts', 'js', 'mts', 'cjs', 'cts'].map((ext) => `astro.config.${ext}`);

const siteConfigFile = (root: string): string | undefined =>
  NAMES.map((name) => join(root, name)).find((file) => existsSync(file));

/** Whether the config has a `vite` part at all: without one, Vite is not loaded for the catalog. */
export function hasSiteVite(root: string): boolean {
  const file = siteConfigFile(root);
  return file !== undefined && /\bvite\s*:/u.test(readFileSync(file, 'utf8'));
}

const loaded = new Map<string, Promise<Record<string, unknown>>>();

async function read(root: string): Promise<Record<string, unknown>> {
  const file = siteConfigFile(root);
  if (file === undefined) return {};
  try {
    const mod: unknown = await import(file);
    const config: unknown = isRecord(mod) ? mod['default'] : undefined;
    const vite: unknown = isRecord(config) ? config['vite'] : undefined;
    return isRecord(vite) ? vite : {};
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log.warn(`astro: the vite settings of ${file} are not used, it could not be read: ${message}`);
    return {};
  }
}

export function siteVite(root: string): Promise<Record<string, unknown>> {
  let vite = loaded.get(root);
  if (vite === undefined) {
    vite = read(root);
    loaded.set(root, vite);
  }
  return vite;
}

const record = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** `config` (Vite's, for the catalog) with the site's settings under it. */
export function withSiteVite(
  config: Record<string, unknown>,
  site: Record<string, unknown>,
): Record<string, unknown> {
  return {
    ...site,
    ...config,
    plugins: [...list(site['plugins']), ...list(config['plugins'])],
    define: { ...record(site['define']), ...record(config['define']) },
    css: { ...record(site['css']), ...record(config['css']) },
    resolve: { ...record(site['resolve']), ...record(config['resolve']) },
  };
}

const NAME = /^[A-Za-z_$][\w$]*$/u;

/**
 * `define` as code for a module that the server runs (the frontmatter of an `.astro` file): only whole
 * names (`__VERSION__`) can be declared, which is how such values are nearly always written.
 */
export function definedNames(site: Record<string, unknown>): string {
  return Object.entries(record(site['define']))
    .filter(([key]) => NAME.test(key))
    .map(
      ([key, value]) =>
        `const ${key} = ${typeof value === 'string' ? value : JSON.stringify(value)};`,
    )
    .join('\n');
}
