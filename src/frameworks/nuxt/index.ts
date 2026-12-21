/**
 * Config preset for Nuxt projects:
 *
 * ```ts
 * // soroe.config.ts
 * import { defineConfig } from '@soroe/soroe';
 * import { nuxt } from '@soroe/soroe/nuxt';
 *
 * export default defineConfig({ ...nuxt(), title: 'Acme' });
 * ```
 *
 * Pair it with the bundler plugin in bunfig.toml (`@soroe/soroe/nuxt/plugin`).
 */
import type { UserConfig } from '../../define';
import { ownPath } from '../../ownPaths';

export function nuxt(): UserConfig {
  return {
    renderer: ownPath('#internal/frameworks/nuxt/renderer'),
    // `app/components/X.stories.ts` → `components/X` (Storybook's `{ directory, files }`)
    stories: [
      { directory: 'app', files: '**/*.stories.{ts,js}' },
      '{components,src}/**/*.stories.{ts,js}',
    ],
    docs: ['{app,components,src,docs}/**/*.mdx', 'docs/**/*.md'],
  };
}
