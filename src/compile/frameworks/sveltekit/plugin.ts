/**
 * Bun bundler plugin for SvelteKit projects: compiles `.svelte` / `.svelte.ts` (like
 * `@soroe/soroe/plugins/svelte`), resolves `$lib` (and `kit.alias` of svelte.config.js),
 * swaps `$app/*` for browser mocks and inlines `$env/static/public` / `$env/dynamic/public`
 * from the project's .env files, and `$app/env/public` from SvelteKit 3's `src/env.ts`.
 *
 * ```toml
 * # bunfig.toml of the SvelteKit project (run soroe from that directory)
 * [serve.static]
 * plugins = ["@soroe/soroe/sveltekit/plugin"]
 * ```
 */
import type { BunPlugin } from 'bun';

import { ownPath } from '../../../shared/ownPaths';
import { pluginRoot } from '../../bundler/pluginRoot';
import { setupSingleCopy } from '../../bundler/singleCopy';
import { setupSvelte } from '../../plugins/svelte';
import { publicEnv } from '../env';
import { kitConfig } from './kitConfig';
import { explicitEnvModule } from './publicEnv';

const ENV_NAMESPACE = 'soroe-sveltekit-env';
/** SvelteKit 3's public variables, declared in `src/env.ts`. */
const PUBLIC_ENV = '$app/env/public';
const SERVER_ONLY = new Set(['$app/env/private', '$app/server']);

const APP: Record<string, string> = {
  '$app/navigation': 'navigation',
  '$app/stores': 'stores.svelte.ts',
  '$app/state': 'state.svelte.ts',
  '$app/environment': 'environment',
  '$app/env': 'environment',
  '$app/manifest': 'manifest',
  '$app/paths': 'paths',
  '$app/forms': 'forms',
};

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
  name: 'soroe:sveltekit',
  setup(build) {
    setupSingleCopy(build);
    const root = pluginRoot(build);
    setupSvelte(build);
    const { lib, src, alias } = kitConfig(root);
    build.onResolve({ filter: /^\$app\/[\w/-]+$/u }, ({ path }) => {
      if (path === PUBLIC_ENV) return { path, namespace: ENV_NAMESPACE };
      if (SERVER_ONLY.has(path))
        throw new Error(
          `sveltekit: ${path} is a server-only module, and the catalog renders stories in the browser. ` +
            'Mock the module that imports it (`sb.mock()` with a `__mocks__` file).',
        );
      const file = APP[path];
      if (file === undefined) throw new Error(`sveltekit: ${path} is not available in the catalog`);
      return { path: ownPath(`#internal/compile/frameworks/sveltekit/mocks/${file}`) };
    });
    build.onResolve({ filter: /^\$env\/(?:static|dynamic)\/(?:public|private)$/u }, ({ path }) => {
      if (path.endsWith('private'))
        throw new Error(
          `sveltekit: ${path} is server-only; components in the catalog cannot import it`,
        );
      return { path, namespace: ENV_NAMESPACE };
    });
    build.onLoad({ filter: /.*/u, namespace: ENV_NAMESPACE }, ({ path }) => ({
      contents:
        path === PUBLIC_ENV
          ? explicitEnvModule(root, src)
          : envModule(root, path.includes('dynamic')),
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
