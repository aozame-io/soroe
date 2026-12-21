/**
 * Config preset for SvelteKit projects:
 *
 * ```ts
 * // web-catalog.config.ts
 * import { defineConfig } from 'web-catalog';
 * import { sveltekit } from 'web-catalog/sveltekit';
 *
 * export default defineConfig({ ...sveltekit(), title: 'Acme' });
 * ```
 *
 * Pair it with the bundler plugin in bunfig.toml (`web-catalog/sveltekit/plugin`).
 */
import type { UserConfig } from '../../define';
import { ownPath } from '../../ownPaths';

export function sveltekit(): UserConfig {
  return {
    renderer: ownPath('#internal/frameworks/sveltekit/renderer'),
    // beforeEach that resets the $app/* mocks before the project's (as Storybook's framework does)
    framework: ownPath('#internal/frameworks/sveltekit/preset'),
    // `src/lib/components/Button.stories.ts` → `components/Button` (Storybook's `{ directory, files }`)
    stories: [{ directory: 'src/lib', files: '**/*.stories.{ts,js}' }, 'src/**/*.stories.{ts,js}'],
    docs: ['src/**/*.mdx', 'docs/**/*.{md,mdx}'],
  };
}
