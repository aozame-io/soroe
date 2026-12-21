/** Browser-safe config helpers (no Node APIs here: this module ends up in the preview bundle). */
import type { StorySort } from './storySort';

export type RendererName = 'react' | 'vanilla' | 'hono' | 'preact' | 'vue' | 'svelte' | 'lit';

export type UserConfig = {
  /** Globs (relative to root) that locate story files. */
  stories?: string[] | undefined;
  /** Globs for standalone Markdown docs pages (rendered with Bun's built-in Markdown parser). */
  docs?: string[] | undefined;
  /** Built-in renderer name or a path/module specifier implementing `RendererModule`. */
  renderer?: RendererName | (string & {}) | undefined;
  /** Global annotations file (decorators, parameters, global CSS). Like `.storybook/preview.ts`. */
  preview?: string | undefined;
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
};

export function defineConfig(config: UserConfig): UserConfig {
  return config;
}
