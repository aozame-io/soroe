/**
 * Config preset for Astro projects:
 *
 * ```ts
 * // soroe.config.ts
 * import { defineConfig } from '@soroe/soroe';
 * import { astro } from '@soroe/soroe/astro';
 *
 * export default defineConfig({ ...astro({ islands: 'react' }), title: 'Acme' });
 * ```
 *
 * Pair it with the bundler plugin in bunfig.toml (`@soroe/soroe/astro/plugin`).
 */
import type { UserConfig } from '../../options/define';
import { ownPath } from '../../ownPaths';
import { publicEnv } from '../env';

export type AstroOptions = {
  /** Renderer for the framework components (islands) that have stories of their own. */
  islands?: 'react' | 'preact' | 'vue' | 'none' | undefined;
  root?: string | undefined;
};

const RENDERERS = {
  react: '#internal/frameworks/astro/renderers/react',
  preact: '#internal/frameworks/astro/renderers/preact',
  vue: '#internal/frameworks/astro/renderers/vue',
  none: '#internal/frameworks/astro/renderers/vanilla',
} as const;

export function astro(options: AstroOptions = {}): UserConfig {
  return {
    renderer: ownPath(RENDERERS[options.islands ?? 'none']),
    stories: ['src/**/*.stories.{ts,tsx,js,jsx}'],
    docs: ['src/**/*.mdx', 'docs/**/*.{md,mdx}'],
    define: publicEnv(options.root ?? process.cwd(), 'PUBLIC_', (k) => `import.meta.env.${k}`),
  };
}
