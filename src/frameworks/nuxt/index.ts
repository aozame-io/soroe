/**
 * Config preset for Nuxt projects:
 *
 * ```ts
 * // web-catalog.config.ts
 * import { defineConfig } from 'web-catalog';
 * import { nuxt } from 'web-catalog/nuxt';
 *
 * export default defineConfig({ ...nuxt(), title: 'Acme' });
 * ```
 *
 * Pair it with the bundler plugin in bunfig.toml (`web-catalog/nuxt/plugin`).
 */
import type { UserConfig } from '../../define';
import { ownPath } from '../../ownPaths';

export function nuxt(): UserConfig {
  return {
    renderer: ownPath('#internal/frameworks/nuxt/renderer'),
    stories: ['{app,components,src}/**/*.stories.{ts,js}'],
    docs: ['{app,components,src,docs}/**/*.mdx', 'docs/**/*.md'],
    titlePrefix: 'app/',
  };
}
