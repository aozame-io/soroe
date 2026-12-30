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
 * Vitest runs in Node or in Bun. This file is the half that runs in Bun: it reads the catalog's
 * config. The plugin itself is plain JavaScript (bin/vitest.js), which Node can load.
 *
 * The plugin points `test.include` at the catalog's `stories` globs and appends a few lines to
 * each stories file that register one test per story. Renderer and preview file come from
 * `soroe.config.*`, so a story renders the same way as in the catalog.
 */
import { basename, join, relative } from 'node:path';

import { DATA_STORY_FILES, titleFor } from './compile/indexer/storiesSpec';
import { storyFilter } from './compile/indexer/storyHot';
import { addonPreviews } from './server/config/addonEntries';
import { A11Y_ADDON } from './server/config/addonResolve';
import { loadConfig } from './server/config/config';
import type { ResolvedConfig } from './server/config/resolvedConfig';
import { VitestOptions, VitestOrder } from './server/runner/vitestOptions';
import { log } from './shared/log';
import { noting } from './shared/model/notes';
import { read, readJson } from './shared/model/read';
import { ownPath } from './shared/ownPaths';
import type { Globals } from './shared/types';
import type { TagFilter } from './story/run/storyTest';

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
    test: {
      include: string[];
      exclude: string[];
      server: { deps: { inline: RegExp[] } };
    };
    optimizeDeps: { include: string[] };
    resolve?: { conditions: string[] };
  }>;
  transform: (code: string, id: string) => Promise<{ code: string; map: null } | undefined>;
};

const RUNTIME = ownPath('#internal/story/run/storyTest');

const json = (v: string | object): string => JSON.stringify(v);
/**
 * What the built-in renderers import. In browser mode Vite does not find these by itself, because a
 * package in node_modules (soroe) imports them: React would reach the browser as CommonJS, and the
 * others as a second copy beside the components' own.
 */
const RENDERER_DEPS: Record<string, string[]> = {
  [ownPath('#internal/story/renderers/react')]: [
    'react',
    'react/jsx-runtime',
    'react/jsx-dev-runtime',
    'react-dom',
    'react-dom/client',
  ],
  [ownPath('#internal/story/renderers/hono')]: ['hono/jsx/dom', 'hono/jsx/dom/client'],
  [ownPath('#internal/story/renderers/preact')]: ['preact', 'preact/hooks'],
  [ownPath('#internal/story/renderers/vue')]: ['vue'],
  [ownPath('#internal/story/renderers/lit')]: ['lit', 'lit/directive.js', 'lit/static-html.js'],
};

async function browserDeps(config: ResolvedConfig): Promise<string[]> {
  // The config may name it by package (`@soroe/soroe/react`)
  const renderer = await Bun.resolve(config.rendererPath, config.root);
  const a11y = config.addons.some((a) => a.id === A11Y_ADDON);
  return [...(RENDERER_DEPS[renderer] ?? []), ...(a11y ? [`${A11Y_ADDON} > axe-core`] : [])];
}

/**
 * The stories file as imported by its own footer. That copy gets no footer: in browser mode Vitest
 * loads the test file under another URL, so the import is a second module, and with a footer there
 * too every story would be tested twice.
 */
const EXPORTS_QUERY = 'soroe-exports';
/** Goes before the settings on stdout, where the project's config may print too. */
const SETTINGS_MARK = '\n__SOROE_SETTINGS__';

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

/** What the plugin needs to know of the catalog (it may run in Node, without Soroe's own code). */
export type VitestSettings = {
  /** `test.include`, from Vite's root. */
  include: string[];
  /** `test.exclude`. */
  exclude: string[];
  /** `optimizeDeps.include`. */
  deps: string[];
  /** `resolve.conditions`, where Vite's own are not enough. */
  conditions?: string[] | undefined;
  /** Source of an expression that every stories file matches (others may too). */
  filter: string;
  /** What to append to each stories file, by its path. */
  footers: Record<string, string>;
};

/** Reads the catalog's config for a Vitest project with its root at `viteRoot`. */
export function vitestSettings(
  viteRoot: string,
  given: SoroeTestOptions = {},
): Promise<VitestSettings> {
  return settingsOf(viteRoot, given);
}

async function settingsOf(viteRoot: string, given: unknown): Promise<VitestSettings> {
  const { result: options = {}, notes } = noting(() => read(VitestOptions, given));
  notes.forEach((note) => {
    log.warn(`soroeTest(): ${note}`);
  });
  const config = await loadConfig(options.cwd ?? viteRoot, { configDir: options.configDir });
  const base = relative(viteRoot, config.root);
  const names = await Promise.all(
    config.stories.map((pattern) =>
      Array.fromAsync(new Bun.Glob(pattern.replace(/^\.\//u, '')).scan({ cwd: config.root })),
    ),
  );
  const files = new Set(
    names
      .flat()
      .filter((name) => !/(?:^|[\\/])node_modules[\\/]/u.test(name))
      .map((name) => join(config.root, name)),
  );
  return {
    include: config.stories.map((p) => (base === '' ? p : join(base, p))),
    // Vitest's defaults, and the stories written in Svelte: Vite's Svelte plugin compiles them
    // to a component without story exports.
    exclude: ['**/node_modules/**', '**/.git/**', '**/*.stories.svelte', DATA_STORY_FILES],
    deps: await browserDeps(config),
    // Without a browser Vitest picks Svelte's server half, which renders nothing
    conditions:
      config.renderer === 'svelte' ? ['module', 'browser', 'development|production'] : undefined,
    filter: storyFilter(config.stories).source,
    footers: Object.fromEntries(
      [...files].map((file) => [
        file.replaceAll('\\', '/'),
        storyTestFooter(file, config, options),
      ]),
    ),
  };
}

/** The plugin (bin/vitest.js). */
export declare function soroeTest(options?: SoroeTestOptions): SoroeVitePlugin;

// Started by the plugin when Vitest runs in Node: answers on stdout
if (import.meta.main) {
  const { root = process.cwd(), options } = readJson(VitestOrder, process.argv[2] ?? '') ?? {};
  const settings = await settingsOf(root, options ?? {});
  await Bun.write(Bun.stdout, `${SETTINGS_MARK}${JSON.stringify(settings)}`);
  // oxlint-disable-next-line unicorn/no-process-exit -- 設定が開いたままにしたものがあっても終わる
  process.exit(0);
}
