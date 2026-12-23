import type { StaticDirEntry } from '../config/staticDirs';
import type { StorySort } from '../csf/storySort';
/** Browser-safe config helpers (no Node APIs here: this module ends up in the preview bundle). */
import type { LogLevel } from '../log';
import type { VisualSettings } from '../visual/visualSettings';
import type { CompareConfig, RefConfig } from './refs';

/** One item of `addons` (Storybook's form). */
export type AddonEntry = string | { name: string; options?: Record<string, unknown> | undefined };

type ViewLibrary = 'react' | 'preact' | 'vue' | 'svelte' | 'lit' | 'angular';
export type RendererName = ViewLibrary | 'vanilla' | 'hono';

/**
 * One `stories` entry, as in Storybook's main.ts: a glob (relative to the root), or a folder with a
 * glob inside it and a prefix for the auto-titles of its files.
 */
export type StoriesEntry =
  | string
  | { directory: string; files?: string | undefined; titlePrefix?: string | undefined };

export type IndexerOptions = {
  /** The title of the file's entries: `userTitle` behind the `titlePrefix`, or the auto-title. */
  makeTitle: (userTitle?: string) => string;
};

/** One entry an indexer returns (Storybook's `IndexInput`). */
export type IndexInput = {
  type: 'story' | 'docs';
  /** The export to render. */
  exportName: string;
  /** The module with the export. Default: the indexed file. `virtual:` paths need a bundler plugin. */
  importPath?: string | undefined;
  /** Default: from `exportName`. */
  name?: string | undefined;
  /** Default: the auto-title. */
  title?: string | undefined;
  /** The meta's `id`, when it has one. */
  metaId?: string | undefined;
  /** The tags of the meta followed by the story's. */
  tags?: string[] | undefined;
  /** The tags of the meta alone, for docs pages. Default: `tags` of the first entry. */
  metaTags?: string[] | undefined;
  /** The entry's id. Default: from `metaId` or `title`, and `exportName`. */
  __id?: string | undefined;
  /** `'test'` for a test shown under the story `parent`. */
  subtype?: 'story' | 'test' | undefined;
  parent?: string | undefined;
  parentName?: string | undefined;
};

/** Reads the files whose path matches `test` into index entries (Storybook's `Indexer`). */
export type Indexer = {
  test: RegExp;
  createIndex: (fileName: string, options: IndexerOptions) => Promise<IndexInput[]>;
};

export type UserConfig = {
  /**
   * Where the stories are. Auto-titles are the path after the entry's folder (for a glob, the part
   * before its first wildcard), behind `titlePrefix`: `'src/**\/*.stories.tsx'` gives
   * `src/components/Button.stories.tsx` the title `components/Button`.
   */
  stories?: StoriesEntry[] | undefined;
  /**
   * Globs for docs pages: Markdown (Bun's built-in parser) and MDX (needs the MDX addon,
   * `@soroe/addon-mdx`). Or Storybook's `docs` options (`{ defaultName, docsMode }`), with
   * the default globs.
   */
  docs?: string[] | DocsOptions | undefined;
  /** Built-in renderer name or a path/module specifier implementing `RendererModule`. */
  renderer?: RendererName | (string & {}) | undefined;
  /** Global annotations file (decorators, parameters, global CSS). Like `.storybook/preview.ts`. */
  preview?: string | undefined;
  /**
   * Manager UI file, run in the catalog UI before it starts. Like `.storybook/manager.ts`:
   * call `addons.setConfig({ theme })` from `@soroe/soroe/manager` there. Default `.soroe/manager.ts`.
   */
  manager?: string | undefined;
  /**
   * Folders served and copied as they are (images, fonts, `mockServiceWorker.js`…), like
   * Storybook's `staticDirs`: `['public', { from: './assets', to: '/assets' }]`.
   * Default: `public/` when the project has one.
   */
  staticDirs?: StaticDirEntry[] | undefined;
  /** Output directory for `soroe build`. */
  outDir?: string | undefined;
  /** Title shown in the manager UI. */
  title?: string | undefined;
  port?: number | undefined;
  /**
   * HTML added to the preview iframe's `<head>`. As in Storybook's main.ts, a function gets the
   * HTML so far and returns the new HTML: `(head) => `${head}<link rel="stylesheet" href="/x.css">``.
   */
  previewHead?: HtmlOption | undefined;
  /** HTML added at the start of the preview iframe's `<body>` (string or function, like `previewHead`). */
  previewBody?: HtmlOption | undefined;
  /** HTML added to the catalog UI's `<head>` (string or function, like `previewHead`). */
  managerHead?: HtmlOption | undefined;
  /**
   * Variables the stories read as `process.env.NAME`, like Storybook's `env`. Variables starting
   * with `STORYBOOK_` (shell or `.env` files) are passed already; a function gets them and returns
   * the full set: `(env) => ({ ...env, API_URL: 'https://…' })`. Values end up in the built JS.
   */
  env?:
    | Record<string, string>
    | ((env: Record<string, string>) => Record<string, string>)
    | undefined;
  /**
   * The project's Vite config: aliases, `define`, `.env` variables, `css` settings and plugins in
   * `vite.config.*` work in the catalog too. By default the file next to `soroe.config.*` is used;
   * a path names another one, `false` reads none.
   */
  viteConfigPath?: string | false | undefined;
  /** Changes the Vite config for the catalog only, as Storybook's `viteFinal` in main.ts. */
  viteFinal?:
    | ((
        // oxlint-disable-next-line typescript/no-explicit-any -- Vite の UserConfig（soroe は vite に依存しない）
        config: any,
        options: { configType: 'DEVELOPMENT' | 'PRODUCTION' },
      ) => unknown)
    | undefined;
  /** `define` replacements passed to Bun.build. */
  define?: Record<string, string> | undefined;
  /** Sidebar order, like Storybook's `options.storySort`: `{ order, method, locales, includeNames }`, an order array or a compare function. */
  storySort?: StorySort | undefined;
  /**
   * Storybook's `storySorts`: sorters like `storySort`, where each one only decides the order of the
   * stories that those before it consider equal. A function is given the sorters so far (`storySort`,
   * if set) and returns the list.
   */
  storySorts?: StorySort[] | ((existing: StorySort[]) => StorySort[]) | undefined;
  /**
   * Modules to mock in the catalog, like Storybook's `sb.mock()`. A `__mocks__/<name>` file next to
   * the module replaces it; otherwise every exported function becomes a spy (`spy: true` keeps
   * the real implementation behind it). `sb.mock(import('./x'))` in the preview file works too.
   */
  mocks?: (string | { path: string; spy?: boolean | undefined })[] | undefined;
  /**
   * Addons, as Storybook's `addons` in main.ts: a package name or path (`'@soroe/soroe/addons/themes'`,
   * `'./my-addon'`) whose `manager` / `preview` / `preset` entry points are loaded, a preset file
   * (`'./my-addon/preset.ts'`), or `{ name, options }`. Relative paths start at the project root.
   */
  addons?: AddonEntry[] | undefined;
  /**
   * Indexers for other story formats, as Storybook's `experimental_indexers` in main.ts:
   * `(existing) => [...existing, { test: /\.widgets\.ts$/, createIndex }]`. The first one whose
   * `test` matches a file of `stories` reads it.
   */
  experimental_indexers?:
    | Indexer[]
    | ((existing: Indexer[]) => Indexer[] | Promise<Indexer[]>)
    | undefined;
  /**
   * The framework, as Storybook's `framework` in main.ts: an addon entry (usually a preset file)
   * whose preview annotations come before every addon's and the project's. The meta-framework
   * presets (`...sveltekit()`) set it. A renderer's name, or a Storybook framework package that is
   * one here, picks the renderer: `{ name: 'react', options: { strictMode: true } }`.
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
   * `'light'` (default): the manager UI has no framework; addons use `@soroe/soroe/manager` and
   * return DOM. `'react'`: also loads React in the manager so that Storybook's React addons
   * (`storybook/manager-api`, `storybook/theming`, `storybook/internal/components`) work.
   * Needs `react` and `react-dom` in the project. See docs/addons/storybook-addons.md for what is supported.
   */
  managerMode?: 'light' | 'react' | undefined;
  /**
   * Other catalogs to show in the sidebar (composition), keyed by a short id used in URLs.
   * Works with soroe and Storybook static builds: `{ design: { title: 'Design system', url: 'https://…' } }`.
   * `false` or `{ disable: true }` turns a ref off. Dependencies whose `package.json` has a `storybook.url` are added by
   * themselves, under their package name.
   */
  refs?: Record<string, RefConfig | { disable: boolean } | false> | undefined;
  /**
   * The same catalog from before a change (a build of the main branch, or the last release), as a url or
   * `{ url, title, ref }`. Adds a toolbar button that shows each story before and after the change. A list
   * gives several points in the past to choose from; the first is shown first. `ref` is the git ref a catalog
   * was built from, for `soroe build --review`. `--compare <url>` wins, and can be given several times.
   */
  compare?: string | CompareConfig | (string | CompareConfig)[] | undefined;
  /** Storybook's `security` options for the dev server. */
  security?: SecurityOptions | undefined;
  /** Storybook's `core` options. `allowedHosts` and `crossOriginIsolated` have an effect. */
  core?: CoreOptions | undefined;
  /** Visual tests (`soroe test --visual`): defaults for every story, plus where files go. */
  visual?: VisualConfig | undefined;
  /** Storybook's `build` options: `test` is what `build --test` leaves out (all on by default). */
  build?: { test?: TestBuildOptions | undefined } | undefined;
  /** How much the CLI prints (Storybook's `logLevel`): `trace`, `debug`, `info` (default), `warn`, `error` or `silent`. `--loglevel` and `--quiet` win. */
  logLevel?: LogLevel | undefined;
};

/** Storybook's `core` in main.ts. */
type CoreOptions = {
  /**
   * More names the dev server answers to, such as the name a reverse proxy serves it under.
   * `.example.com` also covers every subdomain. This machine's own names (`localhost`), addresses and
   * the `--host` name are always allowed. `true` turns the check off (insecure): a website you visit
   * could then reach the dev server under a name of its own.
   */
  allowedHosts?: string[] | true | undefined;
  /** The dev server sends the two headers that give its pages `SharedArrayBuffer` (COOP and COEP). */
  crossOriginIsolated?: boolean | undefined;
};

/** Storybook's `security` in main.ts. */
type SecurityOptions = {
  /**
   * Lets any website show the dev server in a frame. By default only pages of the dev server itself
   * and of `localhost` can. Static builds are never restricted.
   */
  insecureRemoteIframeEmbed?: boolean | undefined;
  /**
   * Accepted so that a main.ts can be copied, but without effect: the catalog UI and the canvas are
   * always on one origin and only talk to each other.
   */
  insecureIframeMessaging?: boolean | undefined;
};

/** `previewHead` / `previewBody` / `managerHead`: HTML, or a function from the HTML so far to the new HTML. */
export type HtmlOption = string | ((html: string) => string);

/** Storybook's `build.test`: what a `build --test` catalog leaves out. Every option defaults to `true`. */
export type TestBuildOptions = {
  /** MDX and Markdown docs pages. */
  disableMDXEntries?: boolean | undefined;
  /** Generated docs pages (`autodocs`). */
  disableAutoDocs?: boolean | undefined;
  /** Component props read at build time (docgen). */
  disableDocgen?: boolean | undefined;
  /** Addons (as named in `addons`) not loaded. Default: none. */
  disabledAddons?: string[] | undefined;
};

/** Storybook's `docs` options in main.ts (the object form of `docs`). */
export type DocsOptions = {
  /** Name of generated docs pages and of MDX pages without a `name`. Default `Docs`. */
  defaultName?: string | undefined;
  /** Only docs pages in the sidebar, and no toolbar or addon panel (also `--docs`). */
  docsMode?: boolean | undefined;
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
    | 'colorPicker'
    | 'componentsManifest'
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
