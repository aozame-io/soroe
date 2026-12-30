/**
 * Config preset for SvelteKit projects:
 *
 * ```ts
 * // soroe.config.ts
 * import { defineConfig } from '@soroe/soroe';
 * import { sveltekit } from '@soroe/soroe/sveltekit';
 *
 * export default defineConfig({ ...sveltekit(), title: 'Acme' });
 * ```
 *
 * Pair it with the bundler plugin in bunfig.toml (`@soroe/soroe/sveltekit/plugin`).
 */
import type { UserConfig } from '../../../shared/options/define';
import { ownPath } from '../../../shared/ownPaths';

export function sveltekit(): UserConfig {
  return {
    renderer: ownPath('#internal/compile/frameworks/sveltekit/renderer'),
    // beforeEach that resets the $app/* mocks before the project's (as Storybook's framework does)
    framework: ownPath('#internal/compile/frameworks/sveltekit/preset'),
    // `src/lib/components/Button.stories.ts` → `components/Button` (Storybook's `{ directory, files }`)
    stories: [
      { directory: 'src/lib', files: '**/*.stories.{ts,js,svelte}' },
      'src/**/*.stories.{ts,js,svelte}',
    ],
    docs: ['src/**/*.mdx', 'docs/**/*.{md,mdx}'],
  };
}
