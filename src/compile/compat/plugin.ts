/**
 * Compat mode (`managerMode: 'react'`): Bun plugin that points Storybook's import paths at
 * soroe's stand-ins, and `react` / `react-dom` at the project's own copy (one React).
 */
import { dirname } from 'node:path';

import type { BunPlugin } from 'bun';

import { ownPath, type OwnModule } from '../../shared/ownPaths';

/** Storybook module → soroe's stand-in (both the `storybook/*` and the older `@storybook/*` names). */
const STORYBOOK_MODULES: Readonly<Record<string, OwnModule>> = {
  'storybook/manager-api': '#internal/ui/compat/managerApi',
  'storybook/internal/manager-api': '#internal/ui/compat/managerApi',
  '@storybook/manager-api': '#internal/ui/compat/managerApi',
  'storybook/theming': '#internal/ui/compat/theming',
  'storybook/theming/emotion': '#internal/ui/compat/theming',
  'storybook/internal/theming': '#internal/ui/compat/theming',
  '@storybook/theming': '#internal/ui/compat/theming',
  'storybook/internal/components': '#internal/ui/compat/components',
  '@storybook/components': '#internal/ui/compat/components',
  'storybook/internal/core-events': '#internal/coreEvents',
  '@storybook/core-events': '#internal/coreEvents',
  'storybook/highlight': '#internal/highlightApi',
  '@storybook/addon-highlight': '#internal/highlightApi',
  'storybook/viewport': '#internal/viewport',
  '@storybook/addon-viewport': '#internal/viewport',
  'storybook/internal/types': '#internal/ui/compat/empty',
  '@storybook/types': '#internal/ui/compat/empty',
  'storybook/internal/csf': '#internal/ui/compat/csf',
  '@storybook/csf': '#internal/ui/compat/csf',
  'storybook/actions': '#internal/actions',
  '@storybook/addon-actions': '#internal/actions',
  'storybook/test': '#internal/test',
  '@storybook/test': '#internal/test',
  // Doc blocks in the project's own React components (MDX files get the DOM blocks from src/compile/indexer/mdx.ts)
  '@storybook/addon-docs/blocks': '#internal/ui/preview/mdx/reactBlocks',
  '@storybook/blocks': '#internal/ui/preview/mdx/reactBlocks',
  'storybook/preview-api': '#internal/previewApi',
  'storybook/internal/preview-api': '#internal/previewApi',
  '@storybook/preview-api': '#internal/previewApi',
  // What a preview file calls from Storybook's renderer packages (their types need no stand-in)
  '@storybook/vue3': '#internal/story/renderers/vue',
  '@storybook/vue3-vite': '#internal/story/renderers/vue',
  '@storybook/web-components': '#internal/index',
  '@storybook/web-components-vite': '#internal/index',
  '@storybook/angular': '#internal/story/renderers/angular',
  '@storybook/angular-vite': '#internal/story/renderers/angular',
};

/**
 * Packages that the project's own files (a preview with `definePreview`, its stories) import by
 * name → soroe's stand-in. Packages in `node_modules` keep the real ones.
 */
const OWN_FILE_MODULES: Readonly<Record<string, OwnModule>> = {
  '@storybook/react': '#internal/index',
  '@storybook/react-vite': '#internal/index',
  '@storybook/react-webpack5': '#internal/index',
  '@storybook/nextjs': '#internal/index',
  '@storybook/nextjs-vite': '#internal/index',
  '@storybook/svelte': '#internal/story/renderers/svelte',
  '@storybook/svelte-vite': '#internal/story/renderers/svelte',
  '@storybook/sveltekit': '#internal/story/renderers/svelte',
  '@storybook/addon-a11y': '#internal/ui/compat/addonFactory',
  '@storybook/addon-docs': '#internal/ui/compat/addonFactory',
};

/**
 * msw-storybook-addon's modules → the bundled msw addon, when the project does not install the
 * package (it requires all of Storybook).
 */
const MSW_MODULES: Readonly<Record<string, OwnModule>> = {
  'msw-storybook-addon': '#internal/ui/addons/msw/index',
  'msw-storybook-addon/csf3': '#internal/ui/addons/msw/csf3',
  'msw-storybook-addon/preview': '#internal/ui/addons/msw/preview',
  'msw-storybook-addon/types': '#internal/ui/addons/msw/types',
};

const escape = (s: string): string => s.replaceAll(/[/.]/gu, String.raw`\$&`);
const anyOf = (modules: Readonly<Record<string, OwnModule>>): RegExp =>
  new RegExp(`^(?:${Object.keys(modules).map(escape).join('|')})$`, 'u');
const FILTER = anyOf(STORYBOOK_MODULES);
const IN_PACKAGE = /[/\\]node_modules[/\\]/u;

/**
 * In light mode, the project's own manager file may use the two modules a typical
 * `.storybook/manager.ts` needs (`addons.setConfig({ theme: themes.dark })`): they resolve to
 * soroe's light versions, which have the same names. Any other Storybook module, and these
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
    name: 'soroe-light-manager',
    setup(build) {
      build.onResolve({ filter: FILTER }, (args) => {
        const light = LIGHT_MODULES[args.path];
        if (light !== undefined && !IN_PACKAGE.test(args.importer)) return { path: ownPath(light) };
        throw new Error(
          `${args.importer} imports ${args.path}, a Storybook React addon module. Set managerMode: 'react' in soroe.config.ts to use React addons.`,
        );
      });
    },
  };
}

/** `name` from the first folder that has it, then from the package `via` (found from the same folders). */
function resolveFrom(name: string, folders: string[], via: string): string {
  // oxlint-disable-next-line no-restricted-syntax -- the first folder that resolves wins, and the next is tried only when it throws
  for (const spec of [name, via]) {
    // oxlint-disable-next-line no-restricted-syntax -- as above
    for (const folder of folders) {
      try {
        // oxlint-disable-next-line node/no-sync -- onResolve は同期で答える API
        const path = Bun.resolveSync(spec, folder);
        // oxlint-disable-next-line node/no-sync -- 同上
        return spec === name ? path : Bun.resolveSync(name, dirname(path));
      } catch {
        // try the next folder
      }
    }
  }
  throw new Error(`${name} is not installed. Install it for the addon that imports it.`);
}

function installed(name: string, root: string): boolean {
  try {
    // oxlint-disable-next-line node/no-sync -- プラグインの setup は同期
    Bun.resolveSync(name, root);
    return true;
  } catch {
    return false;
  }
}

/** The name a build knows the plugin by (src/compile/plugins/projectPlugins.ts). */
export const COMPAT_PLUGIN = 'soroe-storybook-compat';

/** `react` and `react-dom` (and their subpaths) from `root`, so addons and the stand-ins share them. */
export function storybookCompat(root: string): BunPlugin {
  return {
    name: COMPAT_PLUGIN,
    setup(build) {
      build.onResolve({ filter: FILTER }, (args) => ({
        path: ownPath(STORYBOOK_MODULES[args.path] ?? '#internal/ui/compat/empty'),
      }));
      build.onResolve({ filter: anyOf(OWN_FILE_MODULES) }, (args) => {
        const own = OWN_FILE_MODULES[args.path];
        return own === undefined || IN_PACKAGE.test(args.importer)
          ? undefined
          : { path: ownPath(own) };
      });
      // Storybook's manager provides its icons to every addon, so an addon may import them without
      // depending on them. A strict node_modules layout then finds them only from `storybook`.
      build.onResolve({ filter: /^@storybook\/icons$/u }, (args) => ({
        path: resolveFrom(args.path, [args.resolveDir, root], 'storybook/package.json'),
      }));
      if (!installed('msw-storybook-addon/package.json', root)) {
        build.onResolve({ filter: /^msw-storybook-addon(?:\/|$)/u }, (args) => {
          const own = MSW_MODULES[args.path];
          return own === undefined ? undefined : { path: ownPath(own) };
        });
      }
      // Docs pages render the project's own doc components with React, as Storybook's do
      if (installed('react', root) && installed('react-dom', root)) {
        build.onResolve({ filter: /^\.\/docsReact$/u }, (args) =>
          args.importer === ownPath('#internal/ui/preview/mdx/mdxDocs')
            ? { path: ownPath('#internal/ui/preview/mdx/docsReactLoad') }
            : undefined,
        );
      }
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
