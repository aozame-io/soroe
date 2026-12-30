/**
 * Config preset for TanStack Router and TanStack Start projects (React, with Vite):
 *
 * ```ts
 * // soroe.config.ts
 * import { defineConfig } from '@soroe/soroe';
 * import { tanstackReact } from '@soroe/soroe/tanstack-react';
 *
 * export default defineConfig({ ...tanstackReact(), title: 'Acme' });
 * ```
 *
 * `framework: '@storybook/tanstack-react'`, as in a Storybook main.ts, does the same. No bunfig is
 * needed: the bundling part comes with the project's Vite config (src/compile/vite/frameworks.ts).
 */
import type { UserConfig } from '../../../shared/options/define';
import { ownPath } from '../../../shared/ownPaths';

export type TanstackReactOptions = {
  /** Render stories inside React's `<StrictMode>` (Storybook's `framework.options.strictMode`). */
  strictMode?: boolean | undefined;
};

/** The preset file that stands for the framework in a resolved config. */
export const TANSTACK_PRESET = ownPath('#internal/compile/frameworks/tanstack/preset');

export function tanstackReact(options: TanstackReactOptions = {}): UserConfig {
  return {
    renderer: ownPath('#internal/compile/frameworks/tanstack/renderer'),
    framework: { name: TANSTACK_PRESET, options: { strictMode: options.strictMode === true } },
  };
}
