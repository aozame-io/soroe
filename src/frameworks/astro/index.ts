/**
 * Config preset for Astro projects:
 *
 * ```ts
 * // web-catalog.config.ts
 * import { defineConfig } from 'web-catalog';
 * import { astro } from 'web-catalog/astro';
 *
 * export default defineConfig({ ...astro({ islands: 'react' }), title: 'Acme' });
 * ```
 *
 * Pair it with the bundler plugin in bunfig.toml (`web-catalog/astro/plugin`).
 */
import { resolve } from 'node:path';

import type { UserConfig } from '../../define';
import { publicEnv } from '../env';

export type AstroOptions = {
  /** Renderer for the framework components (islands) that have stories of their own. */
  islands?: 'react' | 'preact' | 'vue' | 'none' | undefined;
  root?: string | undefined;
};

const RENDERERS = {
  react: 'renderers/react.tsx',
  preact: 'renderers/preact.tsx',
  vue: 'renderers/vue.ts',
  none: 'renderers/vanilla.ts',
} as const;

export function astro(options: AstroOptions = {}): UserConfig {
  return {
    renderer: resolve(import.meta.dir, RENDERERS[options.islands ?? 'none']),
    stories: ['src/**/*.stories.{ts,tsx,js,jsx}'],
    docs: ['src/**/*.mdx', 'docs/**/*.{md,mdx}'],
    define: publicEnv(options.root ?? process.cwd(), 'PUBLIC_', (k) => `import.meta.env.${k}`),
  };
}
