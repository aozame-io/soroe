/**
 * What `nuxt.config` and its modules set up for Vite and PostCSS, for Bun: constants, Sass options,
 * modules that only a Vite plugin can resolve, and PostCSS plugins. Vite itself is never started.
 */
import { isAbsolute, join } from 'node:path';

import { isRecord } from '../../../shared/guards';
import { call, list, record, text, warnings, type Loose } from './loose';

/**
 * Nitro's `useRuntimeConfig()` under its Nuxt 4 and Nuxt 3 names; the browser has its own.
 * (Joined, because soroe's own files are written as `#internal/...` too.)
 */
export const NITRO_ALIASES: readonly string[] = [
  'nitropack/runtime',
  ['#internal', 'nitro'].join('/'),
];

/** What Nuxt and its modules would hand to Vite, as far as it makes sense to Bun. */
type ViteParts = { plugins: Loose[]; define: Record<string, string>; sass: Loose };

async function flatten(plugins: unknown): Promise<Loose[]> {
  const settled: unknown = await plugins;
  if (!Array.isArray(settled)) return isRecord(settled) ? [settled] : [];
  const nested = await Promise.all(settled.map((p) => flatten(p)));
  return nested.flat();
}

/** Asks the modules for their Vite settings; no Vite is started. */
export async function viteParts(nuxt: Loose, options: Loose): Promise<ViteParts> {
  const vite = record(options['vite']);
  const config: Loose = {
    ...vite,
    plugins: [...list(vite['plugins'])],
    define: { ...record(vite['define']) },
    optimizeDeps: { include: [], exclude: [] },
    resolve: { alias: {} },
    build: {},
    server: {},
  };
  const environment = { isClient: true, isServer: false };
  // oxlint-disable-next-line no-restricted-syntax -- Nuxt が呼ぶ順
  for (const [name, args] of [
    ['vite:extend', [{ nuxt, config }]],
    ['vite:extendConfig', [config, environment]],
  ] as const) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await call(nuxt, 'callHook', [name, ...args]);
    } catch (error) {
      warnings.push(`a module failed to set up Vite (${name}): ${String(error)}`);
    }
  }
  const css = record(record(config['css'])['preprocessorOptions']);
  return {
    plugins: await flatten(config['plugins']),
    define: Object.fromEntries(
      Object.entries(record(config['define'])).flatMap(([key, value]) =>
        /^[\w$.]+$/u.test(key) && value !== undefined && key !== 'process.env.NODE_ENV'
          ? [[key, typeof value === 'string' ? value : JSON.stringify(value)]]
          : [],
      ),
    ),
    sass: { ...record(css['sass']), ...record(css['scss']) },
  };
}

/** Calls a Rollup-style hook, written as a function or as `{ handler }`. */
async function pluginHook(plugin: Loose, name: string, id: string): Promise<unknown> {
  const hook = plugin[name];
  const fn = isRecord(hook) ? hook['handler'] : hook;
  if (typeof fn !== 'function') return undefined;
  const context = {
    environment: { name: 'client', config: { consumer: 'client' } },
    resolve: () => Promise.resolve(null),
  };
  try {
    return await Reflect.apply(fn, context, [id, undefined, {}]);
  } catch {
    return undefined; // written for a running Vite
  }
}

/**
 * Generated modules may import names that only a module's Vite plugin knows
 * (`#nuxt-i18n/<hash>`, `virtual:...`): the plugins are asked once, and the answers become aliases.
 */
export async function virtualModules(
  generated: Map<string, string>,
  known: readonly string[],
  plugins: Loose[],
  buildDir: string,
): Promise<Record<string, string>> {
  const names = new Set(
    [...generated.values()].flatMap((code) =>
      [...code.matchAll(/\b(?:from|import)\s*\(?\s*["'](?<name>(?:#|virtual:)[^"']+)["']/gu)].map(
        (m) => m.groups?.['name'] ?? '',
      ),
    ),
  );
  const alias: Record<string, string> = {};
  // oxlint-disable-next-line no-restricted-syntax -- 名前ごとに、プラグインへ 1 つずつ順に聞く
  for (const name of names) {
    if (known.some((k) => name === k || name.startsWith(`${k}/`))) continue;
    // oxlint-disable-next-line no-restricted-syntax -- 先に答えたプラグインのものを使う（Vite と同じ）
    for (const plugin of plugins) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const answer = await pluginHook(plugin, 'resolveId', name);
      const id = text(isRecord(answer) ? answer['id'] : answer);
      if (id === '') continue;
      if (isAbsolute(id)) {
        alias[name] = id;
        break;
      }
      // oxlint-disable-next-line no-await-in-loop -- 上と同じ
      const loaded = await pluginHook(plugin, 'load', id);
      const code = text(isRecord(loaded) ? loaded['code'] : loaded);
      if (code === '') continue;
      const file = join(buildDir, 'virtual', `${Bun.hash(name).toString(36)}.mjs`);
      generated.set(file, code);
      alias[name] = file;
      break;
    }
  }
  return alias;
}

/**
 * `postcss.plugins` of `nuxt.config`, and Tailwind where a module (Nuxt UI) or the config adds its
 * Vite plugin: soroe runs Tailwind's PostCSS plugin instead. Prefixes and minifying, which are all
 * that Nuxt adds by itself, are Bun's work.
 */
export async function postcssPlugins(
  options: Loose,
  vite: ViteParts,
  from: string[],
): Promise<Loose> {
  const {
    autoprefixer: _prefixes,
    cssnano: _minify,
    ...plugins
  } = record(record(options['postcss'])['plugins']);
  const tailwind = '@tailwindcss/postcss';
  if (plugins[tailwind] !== undefined) return plugins;
  if (!vite.plugins.some((p) => text(p['name']).startsWith('@tailwindcss/vite'))) return plugins;
  // oxlint-disable-next-line no-restricted-syntax -- 近い順に、最初に見つかったもの
  for (const dir of from) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      return { ...plugins, [await Bun.resolve(tailwind, dir)]: {} };
    } catch {
      // not there
    }
  }
  warnings.push(`install ${tailwind} to have Tailwind in the catalog`);
  return plugins;
}
