/** Browser-safe config helpers (no Node APIs here: this module ends up in the preview bundle). */
import type { AddonDefinition } from './addon';
import type { StorySort } from './storySort';

export type RendererName = 'react' | 'vanilla' | 'hono';

export type UserConfig = {
  /** Globs (relative to root) that locate story files. */
  stories?: string[] | undefined;
  /** Globs for docs pages: Markdown (Bun's built-in parser) and MDX (needs `@mdx-js/mdx`). */
  docs?: string[] | undefined;
  /** Built-in renderer name or a path/module specifier implementing `RendererModule`. */
  renderer?: RendererName | (string & {}) | undefined;
  /** Global annotations file (decorators, parameters, global CSS). Like `.storybook/preview.ts`. */
  preview?: string | undefined;
  /**
   * Manager UI file, run in the catalog UI before it starts. Like `.storybook/manager.ts`:
   * call `addons.setConfig({ theme })` from `web-catalog/manager` there. Default `.web-catalog/manager.ts`.
   */
  manager?: string | undefined;
  /** Directory copied/served as-is (images, fonts...). */
  staticDir?: string | undefined;
  /** Output directory for `web-catalog build`. */
  outDir?: string | undefined;
  /** Title shown in the manager UI. */
  title?: string | undefined;
  port?: number | undefined;
  /** Extra HTML injected into the preview iframe `<head>`. */
  previewHead?: string | undefined;
  /** Path prefix stripped when deriving titles from file paths. */
  titlePrefix?: string | undefined;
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
   * Addons, like Storybook's `addons` in main.ts: a module specifier / path whose default export
   * is an `AddonDefinition` (e.g. `'web-catalog/addons/themes'`), or the definition itself.
   * Relative paths are resolved from the project root.
   */
  addons?: (string | AddonDefinition)[] | undefined;
  /**
   * Turn built-in features off, like Storybook's `features` in main.ts:
   * `{ backgrounds: false, measure: false, outline: false, viewport: false, controls: false,
   * actions: false, interactions: false, toolbars: false }`. Everything is on by default.
   */
  features?: Features | undefined;
};

/** Built-in features (Storybook's core addons). `false` turns one off. */
export type Features = Partial<
  Record<
    | 'actions'
    | 'backgrounds'
    | 'controls'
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
