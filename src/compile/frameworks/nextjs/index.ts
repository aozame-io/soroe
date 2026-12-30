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
import type { UserConfig } from '../../../shared/options/define';
import { ownPath } from '../../../shared/ownPaths';
import { publicEnv } from '../env';
import { configEnv, nextConfig, setNextSettings, type ImageFilter } from './nextConfig';

export type NextjsOptions = {
  /** Project root (default: the current directory). */
  root?: string | undefined;
  /** Render stories inside React's `<StrictMode>` (Storybook's `framework.options.strictMode`). */
  strictMode?: boolean | undefined;
  /** Path of `next.config.*`, from the project root, when it is not there (Storybook's option). */
  nextConfigPath?: string | undefined;
  /**
   * Which image imports become Next.js's `{ src, width, height, blurDataURL }` (Storybook's
   * option): globs, by default every image. The others are plain URLs, as in any Bun project.
   */
  image?: ImageFilter | undefined;
};

export function nextjs(options: NextjsOptions = {}): UserConfig {
  const root = options.root ?? process.cwd();
  setNextSettings(root, { configPath: options.nextConfigPath, image: options.image });
  return {
    renderer: ownPath('#internal/compile/frameworks/nextjs/renderer'),
    // Loader that sets up the router mocks before the project's beforeEach (as Storybook's framework does)
    framework: {
      name: ownPath('#internal/compile/frameworks/nextjs/preset'),
      options: { strictMode: options.strictMode === true },
    },
    stories: ['{app,src,components,ui}/**/*.stories.{ts,tsx,js,jsx}'],
    docs: ['{app,src,components,ui,docs}/**/*.mdx', 'docs/**/*.md'],
    // `soroe build` inlines NEXT_PUBLIC_* like `next build`; dev uses `env` in bunfig.toml
    define: {
      // A variable that is not set is `undefined`, as in Next.js: a browser has no `process`
      'process.env': '{}',
      ...publicEnv(root, 'NEXT_PUBLIC_', (k) => `process.env.${k}`),
      ...configEnv(nextConfig(root)),
    },
  };
}
