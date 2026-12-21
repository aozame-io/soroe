/** Browser-safe config helpers (no Node APIs here: this module ends up in the preview bundle). */
export type RendererName = 'react' | 'vanilla' | 'hono';

export interface UserConfig {
  /** Globs (relative to root) that locate story files. */
  stories?: string[];
  /** Globs for standalone Markdown docs pages (rendered with Bun's built-in Markdown parser). */
  docs?: string[];
  /** Built-in renderer name or a path/module specifier implementing `RendererModule`. */
  renderer?: RendererName | (string & {});
  /** Global annotations file (decorators, parameters, global CSS). Like `.storybook/preview.ts`. */
  preview?: string;
  /** Directory copied/served as-is (images, fonts...). */
  staticDir?: string;
  /** Output directory for `web-catalog build`. */
  outDir?: string;
  /** Title shown in the manager UI. */
  title?: string;
  port?: number;
  /** Extra HTML injected into the preview iframe `<head>`. */
  previewHead?: string;
  /** Path prefix stripped when deriving titles from file paths. */
  titlePrefix?: string;
  /** `define` replacements passed to Bun.build. */
  define?: Record<string, string>;
}

export function defineConfig(config: UserConfig): UserConfig {
  return config;
}
