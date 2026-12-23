/**
 * Vitest plugin: every story becomes a Vitest test (like Storybook's `@storybook/addon-vitest`).
 *
 *   // vitest.config.ts
 *   import { defineConfig } from 'vitest/config';
 *   import { soroeTest } from '@soroe/soroe/vitest';
 *
 *   export default defineConfig({
 *     plugins: [soroeTest()],
 *     test: { environment: 'happy-dom' }, // or browser mode
 *   });
 *
 * Run it with `bunx --bun vitest` (soroe ships TypeScript and reads its config with Bun).
 *
 * The plugin points `test.include` at the catalog's `stories` globs and appends a few lines to
 * each stories file that register one test per story. Renderer and preview file come from
 * `soroe.config.*`, so a story renders the same way as in the catalog.
 */
import { basename, join, relative, resolve } from 'node:path';

import { addonPreviews } from './addonEntries';
import { A11Y_ADDON } from './addonResolve';
import { loadConfig, type ResolvedConfig } from './config';
import { isRecord } from './guards';
import { ownPath } from './ownPaths';
import { DATA_STORY_FILES, titleFor } from './storiesSpec';
import type { TagFilter } from './storyTest';
import type { Globals } from './types';

export type SoroeTestOptions = {
  /** Folder with `soroe.config.*`. Default: Vite's `root`, else the current directory. */
  cwd?: string | undefined;
  /** The folder with the config, as `--config-dir` (relative to `cwd`). */
  configDir?: string | undefined;
  /** Which stories become tests. A story with the `!test` tag never does. */
  tags?: TagFilter | undefined;
  /** Check accessibility for stories with `parameters.a11y.test: 'error'`. Default: true. */
  a11y?: boolean | undefined;
  /**
   * Globals for every story of this Vitest project, over the preview's `initialGlobals`, as in
   * Storybook's Vitest addon. Define one project per theme (or locale, or viewport), each with its
   * own value: `soroeTest({ initialGlobals: { theme: 'dark' } })`. Plain JSON values only.
   */
  initialGlobals?: Globals | undefined;
};

/** The subset of Vite's `Plugin` this plugin uses (vite is not a dependency of soroe). */
export type SoroeVitePlugin = {
  name: string;
  enforce: 'post';
  config: (user: unknown) => Promise<{
    test: { include: string[]; exclude: string[] };
    optimizeDeps: { include: string[] };
  }>;
  transform: (code: string, id: string) => { code: string; map: null } | undefined;
};

const RUNTIME = ownPath('#internal/storyTest');

const json = (v: string | object): string => JSON.stringify(v);
/**
 * What the built-in renderers import. In browser mode Vite does not find these by itself, because a
 * package in node_modules (soroe) imports them: React would reach the browser as CommonJS, and the
 * others as a second copy beside the components' own.
 */
const RENDERER_DEPS: Record<string, string[]> = {
  [ownPath('#internal/renderers/react')]: [
    'react',
    'react/jsx-runtime',
    'react/jsx-dev-runtime',
    'react-dom',
    'react-dom/client',
  ],
  [ownPath('#internal/renderers/hono')]: ['hono/jsx/dom', 'hono/jsx/dom/client'],
  [ownPath('#internal/renderers/preact')]: ['preact', 'preact/hooks'],
  [ownPath('#internal/renderers/vue')]: ['vue'],
  [ownPath('#internal/renderers/lit')]: ['lit', 'lit/directive.js', 'lit/static-html.js'],
};

async function browserDeps(config: ResolvedConfig): Promise<string[]> {
  // The config may name it by package (`@soroe/soroe/react`)
  const renderer = await Bun.resolve(config.rendererPath, config.root);
  const a11y = config.addons.some((a) => a.id === A11Y_ADDON);
  return [...(RENDERER_DEPS[renderer] ?? []), ...(a11y ? [`${A11Y_ADDON} > axe-core`] : [])];
}

const noStoryFiles = (): boolean => false;

/** Stories files are matched by the config's globs, relative to the catalog root. */
function matcher(config: ResolvedConfig): (file: string) => boolean {
  const globs = config.stories.map((p) => new Bun.Glob(p));
  return (file) => {
    if (file.includes('/node_modules/')) return false;
    const rel = relative(config.root, file);
    return !rel.startsWith('..') && globs.some((g) => g.match(rel));
  };
}

/**
 * The stories file as imported by its own footer. That copy gets no footer: in browser mode Vitest
 * loads the test file under another URL, so the import is a second module, and with a footer there
 * too every story would be tested twice.
 */
const EXPORTS_QUERY = 'soroe-exports';

/** Lines appended to a stories file. The file imports itself to read its own exports. */
export function storyTestFooter(
  file: string,
  config: Pick<ResolvedConfig, 'root' | 'rendererPath' | 'preview' | 'titleSpecs' | 'addons'> &
    Partial<Pick<ResolvedConfig, 'strictMode'>>,
  options: Pick<SoroeTestOptions, 'tags' | 'a11y' | 'initialGlobals'> = {},
): string {
  const settings = {
    title: titleFor(relative(config.root, file), config.titleSpecs),
    tags: options.tags,
    a11y: options.a11y,
    initialGlobals: options.initialGlobals,
  };
  const addons = addonPreviews(config);
  return [
    '',
    '// ---- soroe: one Vitest test per story ----',
    `import { describe as __wcDescribe, test as __wcTest } from 'vitest';`,
    `import { projectPreview as __wcProject, registerStoryTests as __wcRegister } from ${json(RUNTIME)};`,
    `import * as __wcRenderer from ${json(config.rendererPath)};`,
    config.preview === undefined
      ? 'const __wcUser = undefined;'
      : `import * as __wcUser from ${json(config.preview)};`,
    ...addons.map((path, i) => `import * as __wcAddon${String(i)} from ${json(path)};`),
    ...(config.strictMode === true ? ['__wcRenderer.configure?.({ strictMode: true });'] : []),
    `import * as __wcSelf from ${json(`./${basename(file)}?${EXPORTS_QUERY}`)};`,
    `const __wcPreview = __wcProject([${addons.map((_, i) => `__wcAddon${String(i)}`).join(', ')}], __wcUser);`,
    // Only browser mode has a page to resize
    `const __wcViewport = async (w, h) => { if (globalThis.__vitest_browser__) await (await import('vitest/browser')).page.viewport(w, h); };`,
    `__wcRegister(__wcSelf, { ...${json(settings)}, renderer: __wcRenderer, preview: __wcPreview, setViewport: __wcViewport, describe: __wcDescribe, test: __wcTest });`,
    '',
  ].join('\n');
}

export function soroeTest(options: SoroeTestOptions = {}): SoroeVitePlugin {
  let config: ResolvedConfig | undefined;
  let isStoryFile: (file: string) => boolean = noStoryFiles;
  return {
    name: 'soroe:test',
    // After other plugins (JSX, TypeScript) so the footer is appended to plain JavaScript.
    enforce: 'post',
    async config(user) {
      const root = isRecord(user) && typeof user['root'] === 'string' ? user['root'] : undefined;
      const viteRoot = resolve(root ?? process.cwd());
      config = await loadConfig(options.cwd ?? viteRoot, { configDir: options.configDir });
      isStoryFile = matcher(config);
      const base = relative(viteRoot, config.root);
      return {
        test: {
          include: config.stories.map((p) => (base === '' ? p : join(base, p))),
          // Vitest's defaults, and the stories written in Svelte: Vite's Svelte plugin compiles them
          // to a component without story exports.
          exclude: ['**/node_modules/**', '**/.git/**', '**/*.stories.svelte', DATA_STORY_FILES],
        },
        optimizeDeps: { include: await browserDeps(config) },
      };
    },
    transform(code, id) {
      const [file = id, query = ''] = id.split('?');
      if (config === undefined || !isStoryFile(file) || query.includes(EXPORTS_QUERY))
        return undefined;
      return { code: `${code}\n${storyTestFooter(file, config, options)}`, map: null };
    },
  };
}
