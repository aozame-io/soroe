/**
 * Config preset for Next.js projects:
 *
 * ```ts
 * // soroe.config.ts
 * import { defineConfig } from '@soroe/soroe';
 * import { nextjs } from '@soroe/soroe/nextjs';
 *
 * export default defineConfig({ ...nextjs(), title: 'Acme' });
 * ```
 *
 * Pair it with the bundler plugin in bunfig.toml (`@soroe/soroe/nextjs/plugin`).
 */
import type { UserConfig } from '../../define';
import { ownPath } from '../../ownPaths';
import { publicEnv } from '../env';

export type NextjsOptions = {
  /** Project root (default: the current directory). */
  root?: string | undefined;
  /** Render stories inside React's `<StrictMode>` (Storybook's `framework.options.strictMode`). */
  strictMode?: boolean | undefined;
};

export function nextjs(options: NextjsOptions = {}): UserConfig {
  const root = options.root ?? process.cwd();
  return {
    renderer: ownPath('#internal/frameworks/nextjs/renderer'),
    // Loader that sets up the router mocks before the project's beforeEach (as Storybook's framework does)
    framework: {
      name: ownPath('#internal/frameworks/nextjs/preset'),
      options: { strictMode: options.strictMode === true },
    },
    stories: ['{app,src,components,ui}/**/*.stories.{ts,tsx,js,jsx}'],
    docs: ['{app,src,components,ui,docs}/**/*.mdx', 'docs/**/*.md'],
    // `soroe build` inlines NEXT_PUBLIC_* like `next build`; dev uses `env` in bunfig.toml
    define: publicEnv(root, 'NEXT_PUBLIC_', (k) => `process.env.${k}`),
  };
}
