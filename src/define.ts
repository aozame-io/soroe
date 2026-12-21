/** Browser-safe config helpers (no Node APIs here: this module ends up in the preview bundle). */
import type { RefConfig } from './refs';
import type { StaticDirEntry } from './staticDirs';
import type { StorySort } from './storySort';
import type { VisualSettings } from './visualSettings';

/** One item of `addons` (Storybook's form). */
export type AddonEntry = string | { name: string; options?: Record<string, unknown> | undefined };

export type RendererName = 'react' | 'vanilla' | 'hono' | 'preact' | 'vue' | 'svelte' | 'lit';

/**
 * One `stories` entry, as in Storybook's main.ts: a glob (relative to the root), or a folder with a
 * glob inside it and a prefix for the auto-titles of its files.
 */
export type StoriesEntry =
  | string
  | { directory: string; files?: string | undefined; titlePrefix?: string | undefined };

export type UserConfig = {
  /**
   * Where the stories are. Auto-titles are the path after the entry's folder (for a glob, the part
   * before its first wildcard), behind `titlePrefix`: `'src/**\/*.stories.tsx'` gives
   * `src/components/Button.stories.tsx` the title `components/Button`.
   */
  stories?: StoriesEntry[] | undefined;
  /** Globs for docs pages: Markdown (Bun's built-in parser) and MDX (needs `satteri` or `@mdx-js/mdx`). */
  docs?: string[] | undefined;
  /**
   * Like the `mdxPluginOptions` option of Storybook's docs addon: `mdxCompileOptions` is passed to
   * `@mdx-js/mdx` (e.g. `{ remarkPlugins: [remarkGfm] }`). When set, MDX is compiled with
   * `@mdx-js/mdx` (install it), not satteri, which can't run remark / rehype plugins.
   */
  mdxPluginOptions?: { mdxCompileOptions?: Record<string, unknown> | undefined } | undefined;
  /** Built-in renderer name or a path/module specifier implementing `RendererModule`. */
  renderer?: RendererName | (string & {}) | undefined;
  /** Global annotations file (decorators, parameters, global CSS). Like `.storybook/preview.ts`. */
  preview?: string | undefined;
  /**
   * Manager UI file, run in the catalog UI before it starts. Like `.storybook/manager.ts`:
   * call `addons.setConfig({ theme })` from `web-catalog/manager` there. Default `.web-catalog/manager.ts`.
   */
  manager?: string | undefined;
  /**
   * Folders served and copied as they are (images, fonts, `mockServiceWorker.js`…), like
   * Storybook's `staticDirs`: `['public', { from: './assets', to: '/assets' }]`.
   * Default: `public/` when the project has one.
   */
  staticDirs?: StaticDirEntry[] | undefined;
  /** Output directory for `web-catalog build`. */
  outDir?: string | undefined;
  /** Title shown in the manager UI. */
  title?: string | undefined;
  port?: number | undefined;
  /** Extra HTML injected into the preview iframe `<head>`. */
  previewHead?: string | undefined;
  /** `define` replacements passed to Bun.build. */
  define?: Record<string, string> | undefined;
  /** Sidebar order: `{ order, method }` or a compare function, like Storybook's `options.storySort`. */
  storySort?: StorySort | undefined;
  /**
   * Modules to mock in the catalog, like Storybook's `sb.mock()`. A `__mocks__/<name>` file next to
   * the module replaces it; otherwise every exported function becomes a spy (`spy: true` keeps
   * the real implementation behind it). `sb.mock(import('./x'))` in the preview file works too.
   */
  mocks?: (string | { path: string; spy?: boolean | undefined })[] | undefined;
  /**
   * Addons, as Storybook's `addons` in main.ts: a package name or path (`'web-catalog/addons/themes'`,
   * `'./my-addon'`) whose `manager` / `preview` / `preset` entry points are loaded, a preset file
   * (`'./my-addon/preset.ts'`), or `{ name, options }`. Relative paths start at the project root.
   */
  addons?: AddonEntry[] | undefined;
  /**
   * The framework, as Storybook's `framework` in main.ts: an addon entry (usually a preset file)
   * whose preview annotations come before every addon's and the project's. Set by the framework
   * presets (`...sveltekit()`), not by hand.
   */
  framework?: AddonEntry | undefined;
  /**
   * Turn built-in features off, like Storybook's `features` in main.ts:
   * `{ backgrounds: false, measure: false, outline: false, viewport: false, controls: false,
   * actions: false, interactions: false, toolbars: false }`. Everything is on by default.
   */
  features?: Features | undefined;
  /**
   * How tags behave, as Storybook's `tags` in main.ts:
   * `{ experimental: { defaultFilterSelection: 'exclude' }, internal: { hideFromSidebar: true } }`.
   */
  tags?: TagsOptions | undefined;
  /**
   * As Storybook's `typescript` in main.ts. `reactDocgen: false` stops reading the props of
   * React / Preact / hono/jsx components into argTypes and docs tables (docgen is on by default).
   */
  typescript?: { reactDocgen?: false | 'react-docgen-typescript' | undefined } | undefined;
  /**
   * `'light'` (default): the manager UI has no framework; addons use `web-catalog/manager` and
   * return DOM. `'react'`: also loads React in the manager so that Storybook's React addons
   * (`storybook/manager-api`, `storybook/theming`, `storybook/internal/components`) work.
   * Needs `react` and `react-dom` in the project. See docs/addons/storybook-addons.md for what is supported.
   */
  managerMode?: 'light' | 'react' | undefined;
  /**
   * Other catalogs to show in the sidebar (composition), keyed by a short id used in URLs.
   * Works with web-catalog and Storybook static builds: `{ design: { title: 'Design system', url: 'https://…' } }`.
   * `false` turns a ref off.
   */
  refs?: Record<string, RefConfig | false> | undefined;
  /** Visual tests (`web-catalog test --visual`): defaults for every story, plus where files go. */
  visual?: VisualConfig | undefined;
};

export type VisualConfig = VisualSettings & {
  /** Baseline folder; a folder per platform is made inside. Default `__visual__`. */
  dir?: string | undefined;
  /** HTML report and failure images. Default `catalog-visual-report`. */
  reportDir?: string | undefined;
};

export type TagOptions = {
  /** Include or exclude stories with this tag in the sidebar filter by default. */
  defaultFilterSelection?: 'include' | 'exclude' | undefined;
  /** Hide stories with this tag from the sidebar; the filter cannot bring them back. */
  hideFromSidebar?: boolean | undefined;
  /** Leave stories with this tag out of autodocs pages. */
  hideFromAutodocs?: boolean | undefined;
  /** Leave this tag out of the sidebar filter menu. */
  hideFromFilterPanel?: boolean | undefined;
};

export type TagsOptions = Record<string, TagOptions>;

/** Built-in features (Storybook's core addons). `false` turns one off. */
export type Features = Partial<
  Record<
    | 'actions'
    | 'backgrounds'
    | 'controls'
    | 'highlight'
    | 'interactions'
    | 'measure'
    | 'outline'
    | 'toolbars'
    | 'viewport',
    boolean
  >
>;

export function defineConfig(config: UserConfig): UserConfig {
  return config;
}
