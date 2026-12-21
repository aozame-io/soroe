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
import { resolve } from 'node:path';

import type { UserConfig } from '../../define';

export function sveltekit(): UserConfig {
  return {
    renderer: resolve(import.meta.dir, 'renderer.ts'),
    stories: ['src/**/*.stories.{ts,js}'],
    docs: ['src/**/*.mdx', 'docs/**/*.{md,mdx}'],
    // `src/lib/components/Button.svelte` → `components/Button`
    titlePrefix: 'src/lib/',
  };
}
