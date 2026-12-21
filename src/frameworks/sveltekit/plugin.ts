/**
 * Bun bundler plugin for SvelteKit projects: compiles `.svelte` / `.svelte.ts` (like
 * `web-catalog/plugins/svelte`), resolves `$lib` (and `kit.alias` of svelte.config.js),
 * swaps `$app/*` for browser mocks and inlines `$env/static/public` / `$env/dynamic/public`
 * from the project's .env files.
 *
 * ```toml
 * # bunfig.toml of the SvelteKit project (run web-catalog from that directory)
 * [serve.static]
 * plugins = ["web-catalog/sveltekit/plugin"]
 * ```
 */
import { existsSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';

import type { BunPlugin } from 'bun';

import { isRecord } from '../../guards';
import { ownPath } from '../../ownPaths';
import { setupSvelte } from '../../plugins/svelte';
import { publicEnv } from '../env';
import { pluginRoot } from '../pluginRoot';
import { setupSingleCopy } from '../singleCopy';

const ENV_NAMESPACE = 'web-catalog-sveltekit-env';

const APP: Record<string, string> = {
  '$app/navigation': 'navigation',
  '$app/stores': 'stores.svelte.ts',
  '$app/state': 'state.svelte.ts',
  '$app/environment': 'environment',
  '$app/env': 'environment',
  '$app/paths': 'paths',
  '$app/forms': 'forms',
};

/** `kit.alias` and `kit.files.lib` of svelte.config.js, when it can be imported here. */
function kitConfig(root: string): { lib: string; alias: Record<string, string> } {
  const fallback = { lib: join(root, 'src/lib'), alias: {} };
  for (const name of ['svelte.config.js', 'svelte.config.mjs', 'svelte.config.ts']) {
    const file = join(root, name);
    // oxlint-disable-next-line node/no-sync -- Bun の dev サーバーに渡すプラグインの setup / onResolve は同期で答える
    if (!existsSync(file)) continue;
    try {
      // Synchronous, because Bun's dev server needs the plugin's setup to be synchronous
      const mod: unknown = import.meta.require(file);
      const config = isRecord(mod) ? mod['default'] : undefined;
      const kit = isRecord(config) && isRecord(config['kit']) ? config['kit'] : {};
      const files = isRecord(kit['files']) ? kit['files'] : {};
      const lib = typeof files['lib'] === 'string' ? resolve(root, files['lib']) : fallback.lib;
      const alias = isRecord(kit['alias'])
        ? Object.fromEntries(
            // `'dir/*': 'path/*'` is SvelteKit's form of `'dir': 'path'`
            Object.entries(kit['alias']).flatMap(([k, v]) => {
              if (typeof v !== 'string') return [];
              const target = v.replace(/\/\*$/u, '');
              return [
                [k.replace(/\/\*$/u, ''), isAbsolute(target) ? target : resolve(root, target)],
              ];
            }),
          )
        : {};
      return { lib, alias };
    } catch {
      // An adapter or preprocessor the catalog does not need may be missing: use the defaults
      return fallback;
    }
  }
  return fallback;
}

/** `$env/static/public` and `$env/dynamic/public` from `PUBLIC_*` variables. */
function envModule(root: string, dynamic: boolean): string {
  const vars = publicEnv(root, 'PUBLIC_', (k) => k);
  if (dynamic)
    return `export const env = { ${Object.entries(vars)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ')} };`;
  return Object.entries(vars)
    .map(([k, v]) => `export const ${k} = ${v};`)
    .join('\n');
}

const svelteKitPlugin: BunPlugin = {
  name: 'web-catalog:sveltekit',
  setup(build) {
    setupSingleCopy(build);
    const root = pluginRoot(build);
    setupSvelte(build);
    const { lib, alias } = kitConfig(root);
    build.onResolve({ filter: /^\$app\/\w+$/u }, ({ path }) => {
      const file = APP[path];
      if (file === undefined) throw new Error(`sveltekit: ${path} is not available in the catalog`);
      return { path: ownPath(`#internal/frameworks/sveltekit/mocks/${file}`) };
    });
    build.onResolve({ filter: /^\$env\/(?:static|dynamic)\/(?:public|private)$/u }, ({ path }) => {
      if (path.endsWith('private'))
        throw new Error(
          `sveltekit: ${path} is server-only; components in the catalog cannot import it`,
        );
      return { path, namespace: ENV_NAMESPACE };
    });
    build.onLoad({ filter: /.*/u, namespace: ENV_NAMESPACE }, ({ path }) => ({
      contents: envModule(root, path.includes('dynamic')),
      loader: 'js',
    }));
    const aliases = Object.entries({ $lib: lib, ...alias }).toSorted(
      (a, b) => b[0].length - a[0].length,
    );
    const escaped = aliases.map(([k]) => k.replaceAll(/[$.*+?^{}()|[\]\\/]/gu, String.raw`\$&`));
    build.onResolve({ filter: new RegExp(`^(?:${escaped.join('|')})(?:/|$)`, 'u') }, ({ path }) => {
      const [name = '', target = ''] =
        aliases.find(([k]) => path === k || path.startsWith(`${k}/`)) ?? [];
      const rest = path.slice(name.length).replace(/^\//u, '');
      // oxlint-disable-next-line node/no-sync -- Bun の dev サーバーに渡すプラグインの setup / onResolve は同期で答える
      return { path: Bun.resolveSync(rest === '' ? target : `./${rest}`, target) };
    });
  },
};

export default svelteKitPlugin;
