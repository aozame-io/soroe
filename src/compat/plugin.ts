/**
 * Compat mode (`managerMode: 'react'`): Bun plugin that points Storybook's import paths at
 * web-catalog's stand-ins, and `react` / `react-dom` at the project's own copy (one React).
 */
import type { BunPlugin } from 'bun';

import { ownPath, type OwnModule } from '../ownPaths';

/** Storybook module → web-catalog's stand-in (both the `storybook/*` and the older `@storybook/*` names). */
const STORYBOOK_MODULES: Readonly<Record<string, OwnModule>> = {
  'storybook/manager-api': '#internal/compat/managerApi',
  'storybook/internal/manager-api': '#internal/compat/managerApi',
  '@storybook/manager-api': '#internal/compat/managerApi',
  'storybook/theming': '#internal/compat/theming',
  'storybook/theming/emotion': '#internal/compat/theming',
  'storybook/internal/theming': '#internal/compat/theming',
  '@storybook/theming': '#internal/compat/theming',
  'storybook/internal/components': '#internal/compat/components',
  '@storybook/components': '#internal/compat/components',
  'storybook/internal/core-events': '#internal/coreEvents',
  '@storybook/core-events': '#internal/coreEvents',
  'storybook/highlight': '#internal/highlightApi',
  '@storybook/addon-highlight': '#internal/highlightApi',
  'storybook/internal/types': '#internal/compat/empty',
  '@storybook/types': '#internal/compat/empty',
  'storybook/internal/csf': '#internal/compat/csf',
  '@storybook/csf': '#internal/compat/csf',
  'storybook/actions': '#internal/actions',
  '@storybook/addon-actions': '#internal/actions',
  'storybook/test': '#internal/test',
  '@storybook/test': '#internal/test',
  'storybook/preview-api': '#internal/previewApi',
  'storybook/internal/preview-api': '#internal/previewApi',
  '@storybook/preview-api': '#internal/previewApi',
};

const escape = (s: string): string => s.replaceAll(/[/.]/gu, String.raw`\$&`);
const FILTER = new RegExp(`^(?:${Object.keys(STORYBOOK_MODULES).map(escape).join('|')})$`, 'u');

/**
 * In light mode, the project's own manager file may use the two modules a typical
 * `.storybook/manager.ts` needs (`addons.setConfig({ theme: themes.dark })`): they resolve to
 * web-catalog's light versions, which have the same names. Any other Storybook module, and these
 * two imported from a package (a React addon), fail with a hint instead of "could not resolve".
 */
const LIGHT_MODULES: Readonly<Record<string, OwnModule>> = {
  'storybook/manager-api': '#internal/manager',
  '@storybook/manager-api': '#internal/manager',
  'storybook/theming': '#internal/theming',
  '@storybook/theming': '#internal/theming',
};

export function lightModeGuard(): BunPlugin {
  return {
    name: 'web-catalog-light-manager',
    setup(build) {
      build.onResolve({ filter: FILTER }, (args) => {
        const light = LIGHT_MODULES[args.path];
        if (light !== undefined && !/[/\\]node_modules[/\\]/u.test(args.importer))
          return { path: ownPath(light) };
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
        path: ownPath(STORYBOOK_MODULES[args.path] ?? '#internal/compat/empty'),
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
