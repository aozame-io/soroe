/**
 * Bun bundler plugin for Nuxt projects. With `nuxt` installed, the project's `nuxt.config`, layers
 * and modules decide what is imported and from where (./projectPlugin.ts). Without it (components
 * written for Nuxt in a package of their own), this file imitates the basics: it compiles `.vue`
 * files after adding Nuxt's auto-imports, resolves `~/` `@/` `~~/` `@@/` and `#imports` / `#app` /
 * `#components`, and swaps Nuxt's runtime for browser mocks (`./mocks`).
 *
 * ```toml
 * # bunfig.toml of the Nuxt project (run soroe from that directory)
 * [serve.static]
 * plugins = ["@soroe/soroe/nuxt/plugin"]
 * ```
 */

import type { BunPlugin } from 'bun';

import { ownPath } from '../../../shared/ownPaths';
import { pluginRoot } from '../../bundler/pluginRoot';
import { setupSingleCopy } from '../../bundler/singleCopy';
import { hotStory } from '../../indexer/storyHot';
import { setupVue } from '../../plugins/vue';
import {
  buildTable,
  injectIntoModule,
  injectIntoSfc,
  isAppModule,
  srcDirOf,
  type ImportTable,
} from './autoImports';
import { hasNuxt } from './project';
import { setupProject } from './projectPlugin';

const COMPONENTS_NAMESPACE = 'soroe-nuxt-components';

let cached: { at: number; table: Promise<ImportTable> } | undefined;

/** The table is rebuilt at most every half second (new composables and components show up in dev). */
function table(root: string): Promise<ImportTable> {
  if (cached === undefined || performance.now() - cached.at > 500)
    cached = { at: performance.now(), table: buildTable(root) };
  return cached.table;
}

const nuxtPlugin: BunPlugin = {
  name: 'soroe:nuxt',
  setup(build) {
    const root = pluginRoot(build);
    if (hasNuxt(root)) {
      setupProject(build, root);
      return;
    }
    const src = srcDirOf(root);
    // First: its `vue` resolver (Vue's full build) has to win over the single-copy one.
    setupVue(build, async (source, path) =>
      isAppModule(root, path) ? injectIntoSfc(source, await table(root), path) : source,
    );
    setupSingleCopy(build);
    build.onLoad({ filter: /\.[cm]?[jt]s$/u }, async ({ path }) => {
      if (!isAppModule(root, path)) return undefined;
      const code = await Bun.file(path).text();
      return {
        // Story files are loaded here, not by the dev server's story plugin (it comes after this one).
        contents: hotStory(injectIntoModule(code, await table(root), path), path, code),
        loader: path.endsWith('js') ? 'js' : 'ts',
      };
    });
    build.onResolve({ filter: /^#(?:imports|app)(?:\/.*)?$/u }, () => ({
      path: ownPath('#internal/compile/frameworks/nuxt/mocks/app'),
    }));
    build.onResolve({ filter: /^#components$/u }, () => ({
      path: 'components',
      namespace: COMPONENTS_NAMESPACE,
    }));
    build.onLoad({ filter: /.*/u, namespace: COMPONENTS_NAMESPACE }, async () => {
      const lines = [...(await table(root))]
        .filter(
          ([name, e]) =>
            /^[A-Z]/u.test(name) && (e.name === 'default' || e.from.endsWith('components.ts')),
        )
        .map(([name, e]) =>
          e.name === 'default'
            ? `export { default as ${name} } from ${JSON.stringify(e.from)};`
            : `export { ${e.name} as ${name} } from ${JSON.stringify(e.from)};`,
        );
      return { contents: lines.join('\n'), loader: 'js' };
    });
    build.onResolve({ filter: /^(?:~~|@@|~|@)\//u }, ({ path }) => {
      const [, prefix = '', rest = ''] = /^(~~|@@|~|@)\/(.*)$/u.exec(path) ?? [];
      const base = prefix === '~~' || prefix === '@@' ? root : src;
      // oxlint-disable-next-line node/no-sync -- Bun の dev サーバーに渡すプラグインの setup / onResolve は同期で答える
      return { path: Bun.resolveSync(`./${rest}`, base) };
    });
  },
};

export default nuxtPlugin;
