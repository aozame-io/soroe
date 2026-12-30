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
import type { UserConfig } from '../../../shared/options/define';
import { ownPath } from '../../../shared/ownPaths';
import { publicEnv } from '../env';
import { hasSiteVite, siteVite, withSiteVite } from './siteConfig';

export type AstroOptions = {
  /** Renderer for the framework components (islands) that have stories of their own. */
  islands?: 'react' | 'preact' | 'vue' | 'none' | undefined;
  root?: string | undefined;
};

const RENDERERS = {
  react: '#internal/compile/frameworks/astro/renderers/react',
  preact: '#internal/compile/frameworks/astro/renderers/preact',
  vue: '#internal/compile/frameworks/astro/renderers/vue',
  none: '#internal/compile/frameworks/astro/renderers/vanilla',
} as const;

export function astro(options: AstroOptions = {}): UserConfig {
  const root = options.root ?? process.cwd();
  return {
    renderer: ownPath(RENDERERS[options.islands ?? 'none']),
    stories: ['src/**/*.stories.{ts,tsx,js,jsx}'],
    docs: ['src/**/*.mdx', 'docs/**/*.{md,mdx}'],
    define: publicEnv(root, 'PUBLIC_', (k) => `import.meta.env.${k}`),
    // The `vite` part of astro.config (Tailwind's plugin, define, aliases) is for the components too
    ...(hasSiteVite(root)
      ? {
          viteFinal: async (config: Record<string, unknown>) =>
            withSiteVite(config, await siteVite(root)),
        }
      : {}),
  };
}
