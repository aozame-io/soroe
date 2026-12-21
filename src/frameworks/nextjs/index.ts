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
import { resolve } from 'node:path';

import type { UserConfig } from '../../define';
import { publicEnv } from '../env';

export type NextjsOptions = {
  /** Project root (default: the current directory). */
  root?: string | undefined;
};

export function nextjs(options: NextjsOptions = {}): UserConfig {
  const root = options.root ?? process.cwd();
  return {
    renderer: resolve(import.meta.dir, 'renderer.tsx'),
    stories: ['{app,src,components,ui}/**/*.stories.{ts,tsx,js,jsx}'],
    docs: ['{app,src,components,ui,docs}/**/*.mdx', 'docs/**/*.md'],
    // `web-catalog build` inlines NEXT_PUBLIC_* like `next build`; dev uses `env` in bunfig.toml
    define: publicEnv(root, 'NEXT_PUBLIC_', (k) => `process.env.${k}`),
  };
}
