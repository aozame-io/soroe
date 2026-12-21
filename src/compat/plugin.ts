/**
 * Compat mode (`managerMode: 'react'`): Bun plugin that points Storybook's import paths at
 * web-catalog's stand-ins, and `react` / `react-dom` at the project's own copy (one React).
 */
import { resolve } from 'node:path';

import type { BunPlugin } from 'bun';

const SRC = resolve(import.meta.dir, '..');

/** Storybook module → file under src/ (both the `storybook/*` and the older `@storybook/*` names). */
export const STORYBOOK_MODULES: Readonly<Record<string, string>> = {
  'storybook/manager-api': 'compat/managerApi.ts',
  'storybook/internal/manager-api': 'compat/managerApi.ts',
  '@storybook/manager-api': 'compat/managerApi.ts',
  'storybook/theming': 'compat/theming.ts',
  'storybook/theming/emotion': 'compat/theming.ts',
  'storybook/internal/theming': 'compat/theming.ts',
  '@storybook/theming': 'compat/theming.ts',
  'storybook/internal/components': 'compat/components.ts',
  '@storybook/components': 'compat/components.ts',
  'storybook/internal/core-events': 'coreEvents.ts',
  '@storybook/core-events': 'coreEvents.ts',
  'storybook/internal/types': 'compat/empty.ts',
  '@storybook/types': 'compat/empty.ts',
  'storybook/internal/csf': 'compat/csf.ts',
  '@storybook/csf': 'compat/csf.ts',
  'storybook/preview-api': 'previewApi.ts',
  'storybook/internal/preview-api': 'previewApi.ts',
  '@storybook/preview-api': 'previewApi.ts',
};

const escape = (s: string): string => s.replaceAll(/[/.]/gu, String.raw`\$&`);
const FILTER = new RegExp(`^(?:${Object.keys(STORYBOOK_MODULES).map(escape).join('|')})$`, 'u');

/** Light mode: a Storybook import fails with a hint instead of "could not resolve". */
export function lightModeGuard(): BunPlugin {
  return {
    name: 'web-catalog-light-manager',
    setup(build) {
      build.onResolve({ filter: FILTER }, (args) => {
        throw new Error(
          `${args.importer} imports ${args.path}, a Storybook React addon module. Set managerMode: 'react' in web-catalog.config.ts to use React addons.`,
        );
      });
    },
  };
}

/** `react` and `react-dom` (and their subpaths) from `root`, so addons and the stand-ins share them. */
export function storybookCompat(root: string): BunPlugin {
  return {
    name: 'web-catalog-storybook-compat',
    setup(build) {
      build.onResolve({ filter: FILTER }, (args) => ({
        path: resolve(SRC, STORYBOOK_MODULES[args.path] ?? 'compat/empty.ts'),
      }));
      build.onResolve({ filter: /^react(?:-dom)?(?:\/.*)?$/u }, (args) => {
        try {
          // oxlint-disable-next-line node/no-sync -- onResolve は同期で答える API
          return { path: Bun.resolveSync(args.path, root) };
        } catch {
          throw new Error(
            `${args.path} is not installed in ${root}. managerMode: 'react' needs react and react-dom in the project.`,
          );
        }
      });
    },
  };
}
