/**
 * The shapes of a Vite project as the catalog's config carries them. Apart from ./index.ts, because the
 * types of `@soroe/soroe/vitest` reach them, and a project that runs Vitest on Node has no types of Bun.
 */
import type { Plugin } from './filter';

export type Mode = 'development' | 'production';
export type Alias = { find: string | RegExp; replacement: string };

export type ViteProject = {
  /** Vite's `root` (`import.meta.glob('/src/…')` starts there); the config's folder by default. */
  root: string;
  mode: Mode;
  /** The project's Vite. */
  vite: Record<string, unknown>;
  /** The resolved config, which plugins get to see. */
  resolved: Record<string, unknown>;
  /** The project's plugins whose hooks run here, in Vite's order. */
  plugins: Plugin[];
  aliases: Alias[];
  /** False when the config says `build.minify: false`. */
  minify: boolean;
  /** `define` and `import.meta.env`, as code. */
  define: Record<string, string>;
  /** `css`: preprocessor options, PostCSS settings and CSS Modules. */
  css: Record<string, unknown>;
  /** The package JSX is imported from (`@emotion/react`), when the config names one. */
  jsxImportSource: string | undefined;
  /** Vite's `publicDir`, when there is one. */
  publicDir: string | undefined;
  /** Bundler plugins of soroe that do the work of the project's Vite plugins (`.vue`, `.svelte`). */
  components: string[];
};
