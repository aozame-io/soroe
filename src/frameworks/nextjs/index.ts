/**
 * Config preset for Next.js projects:
 *
 * ```ts
 * // web-catalog.config.ts
 * import { defineConfig } from 'web-catalog';
 * import { nextjs } from 'web-catalog/nextjs';
 *
 * export default defineConfig({ ...nextjs(), title: 'Acme' });
 * ```
 *
 * Pair it with the bundler plugin in bunfig.toml (`web-catalog/nextjs/plugin`).
 */
import type { UserConfig } from '../../define';
import { ownPath } from '../../ownPaths';
import { publicEnv } from '../env';

export type NextjsOptions = {
  /** Project root (default: the current directory). */
  root?: string | undefined;
};

export function nextjs(options: NextjsOptions = {}): UserConfig {
  const root = options.root ?? process.cwd();
  return {
    renderer: ownPath('#internal/frameworks/nextjs/renderer'),
    // Loader that sets up the router mocks before the project's beforeEach (as Storybook's framework does)
    framework: ownPath('#internal/frameworks/nextjs/preset'),
    stories: ['{app,src,components,ui}/**/*.stories.{ts,tsx,js,jsx}'],
    docs: ['{app,src,components,ui,docs}/**/*.mdx', 'docs/**/*.md'],
    // `web-catalog build` inlines NEXT_PUBLIC_* like `next build`; dev uses `env` in bunfig.toml
    define: publicEnv(root, 'NEXT_PUBLIC_', (k) => `process.env.${k}`),
  };
}
