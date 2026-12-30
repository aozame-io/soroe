/** The settings of a catalog after the config files, the command line and the defaults are put together. */

import type { IndexerHook } from '../../compile/indexer/customIndexer';
import type { TitleSpec } from '../../compile/indexer/storiesSpec';
import type { MockEntry } from '../../compile/mocking/entry';
import type { ViteProject } from '../../compile/vite/types';
import type { StorySort } from '../../shared/csf/storySort';
import type { LogLevel } from '../../shared/log';
import type { Features, TagsOptions, UserConfig } from '../../shared/options/define';
import type { CompareRef, Ref } from '../../shared/options/refs';
import type { ShareConfig } from '../../shared/options/share';
import type { CoverageFilter } from '../coverage/report';
import type { VisualSettings } from '../visual/visualSettings';
import type { ResolvedAddon } from './addonResolve';
import type { StaticDir } from './staticDirs';

export type ResolvedConfig = {
  root: string;
  configFile?: string | undefined;
  /** Absolute `--config-dir`, when the config is not in `root` itself. */
  configDir?: string | undefined;
  preview?: string | undefined;
  /** Manager UI file (`addons.setConfig`), like `.storybook/manager.ts`. */
  manager?: string | undefined;
  staticDirs: StaticDir[];
  /** No `staticDirs` in the config: a Vite config may name another folder than `public/`. */
  defaultStaticDirs?: boolean | undefined;
  /** The tab's icon, as the config names it (../build/favicon.ts has the others). */
  favicon?: string | undefined;
  previewHead: string;
  previewBody: string;
  managerHead: string;
  /** Storybook's `docs.defaultName`: name of generated and unnamed MDX docs pages. */
  docsDefaultName: string;
  /** Storybook's `docs.docsMode` (or `--docs`): only docs in the sidebar. */
  docsMode: boolean;
  /** `build --test`: the docs pages left out (Storybook's `build.test`). */
  testBuild: { disableMDXEntries: boolean; disableAutoDocs: boolean } | undefined;
  define: Record<string, string>;
  /** `--preview-only`: no manager UI, only `iframe.html`. */
  previewOnly: boolean;
  /** Storybook's `framework.options.strictMode` (React). */
  strictMode: boolean;
  /** The TanStack framework (`tanstackReact()`, or `framework: '@storybook/tanstack-react'`). */
  tanstack?: boolean | undefined;
  /** Storybook's `framework.options.customElementsManifest` (web components), from the root. */
  customElementsManifest: string | undefined;
  /** Storybook's `security.insecureRemoteIframeEmbed` and `core` options (dev server). */
  insecureRemoteIframeEmbed: boolean;
  crossOriginIsolated: boolean;
  allowedHosts: readonly string[] | true;
  /** Absolute path to the renderer module. */
  rendererPath: string;
  /**
   * Bundler plugins (absolute paths or package specifiers) listed under
   * `[serve.static] plugins` in the project's bunfig.toml. Bun's dev server reads
   * them from there itself; `build` passes them to `Bun.build`.
   */
  plugins: string[];
  /** The project's `vite.config.*`, and Storybook's `viteFinal`; read by `withVite` (src/compile/vite). */
  viteConfig?: string | undefined;
  viteFinal?: UserConfig['viteFinal'];
  /** What they say, once `withVite` has read them. */
  vite?: ViteProject | undefined;
  /** Working directory for generated files. */
  cacheDir: string;
  stories: string[];
  docs: string[];
  renderer: string;
  outDir: string;
  title: string;
  port: number;
  /** The `stories` and `docs` entries, for auto-titles (src/compile/indexer/storiesSpec.ts). */
  titleSpecs: TitleSpec[];
  storySorts: readonly StorySort[];
  /** Modules swapped while bundling (config `mocks` + `sb.mock` in the preview file). */
  mocks: MockEntry[];
  /**
   * Built-in features turned off with `false` (Storybook's `features`), plus `a11y: false` when
   * @soroe/addon-a11y is not in `addons` (hides the Accessibility panel and the vision filter).
   */
  features: Features & { a11y?: boolean };
  /** Storybook's `tags` options (filter defaults, hidden tags). */
  tags: TagsOptions;
  /** Props of JSX components read at build time (`typescript.reactDocgen` not `false`). */
  docgen: boolean;
  /** `'react'`: Storybook React addons in the manager (compat mode). */
  managerMode: 'light' | 'react';
  /** Enabled addons (built-ins first), with absolute module paths. */
  addons: ResolvedAddon[];
  /** `experimental_indexers` of the addon presets, then of the config. */
  indexers: IndexerHook[];
  /** Composed catalogs (validated `refs`). */
  refs: Ref[];
  /** The catalogs to compare with, the one shown first first. A title is empty when the config has none. */
  compare: CompareRef[];
  /** Where the catalog will be, for the pages that its links lead to (`share`). */
  share: ShareConfig | undefined;
  /** The dev server's MCP endpoint: `/mcp`, or `@storybook/addon-mcp`'s `options.endpoint`. */
  mcpEndpoint: string;
  /** `test --coverage` file filter: `@storybook/addon-coverage`'s `options.istanbul`. */
  coverage: CoverageFilter;
  /** Defaults for the visual tests of every story (`parameters.visual` overrides them). */
  visual: VisualSettings;
  /** Baseline folder, without the platform folder. */
  visualDir: string;
  visualReportDir: string;
  /** Config `logLevel` (the CLI's `--loglevel` / `--quiet` win). */
  logLevel: LogLevel | undefined;
  /** What was cut or left out of the config and the environment, for `tellNotes`. */
  notes: readonly string[];
};
