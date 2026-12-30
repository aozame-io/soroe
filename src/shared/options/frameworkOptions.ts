/** Storybook's `framework` in main.ts when it stands for a renderer, and `framework.options`. */
import { isRecord, stringOr } from '../guards';
import { ownPath } from '../ownPaths';
import type { AddonEntry, RendererName, UserConfig } from './define';

/** Storybook's framework packages and the renderer that takes their place. */
const STORYBOOK_FRAMEWORKS: Readonly<Record<string, RendererName>> = {
  '@storybook/react-vite': 'react',
  '@storybook/react-webpack5': 'react',
  '@storybook/preact-vite': 'preact',
  '@storybook/vue3-vite': 'vue',
  '@storybook/svelte-vite': 'svelte',
  '@storybook/web-components-vite': 'lit',
  '@storybook/html-vite': 'vanilla',
  '@storybook/angular': 'angular',
  '@storybook/angular-vite': 'angular',
};

/**
 * The renderer a `framework` entry names: a renderer's own name (`{ name: 'react', options }`) or a
 * Storybook framework package. `undefined` for a preset file (the meta-framework presets).
 */
export function frameworkRenderer(
  framework: AddonEntry | undefined,
  isRenderer: (name: string) => name is RendererName,
): RendererName | undefined {
  if (framework === undefined) return undefined;
  const name = typeof framework === 'string' ? framework : framework.name;
  return isRenderer(name) ? name : STORYBOOK_FRAMEWORKS[name];
}

/** `framework.options.builder.viteConfigPath`, where Storybook's Vite frameworks take the path. */
export function builderConfigPath(framework: AddonEntry | undefined): string | undefined {
  const builder = typeof framework === 'object' ? framework.options?.['builder'] : undefined;
  return isRecord(builder) ? stringOr(builder['viteConfigPath']) : undefined;
}

/** `framework.options.customElementsManifest` (web components): the path of the project's manifest. */
export function customElementsManifest(framework: AddonEntry | undefined): string | undefined {
  const path = typeof framework === 'object' ? framework.options?.['customElementsManifest'] : '';
  return typeof path === 'string' && path !== '' ? path : undefined;
}

/** `framework.options.strictMode`: React stories render inside `<StrictMode>`. */
export const strictMode = (framework: AddonEntry | undefined): boolean =>
  typeof framework === 'object' && framework.options?.['strictMode'] === true;

/**
 * The preset an Angular project gets: the settings of its workspace (`angular.json`).
 * `framework.options.project` names the project of the workspace to read.
 */
export function angularPreset(
  renderer: string,
  root: string,
  framework: AddonEntry | undefined,
): AddonEntry[] {
  if (renderer !== 'angular') return [];
  const project = typeof framework === 'object' ? framework.options?.['project'] : undefined;
  return [{ name: ownPath('#internal/compile/angular/preset'), options: { root, project } }];
}

/**
 * The addons of a project, in the order they load: its framework when that is a preset of its own
 * (not the name of a built-in renderer), what its renderer brings, then the ones it lists.
 */
export function addonEntries(
  user: { framework?: AddonEntry | undefined; addons?: AddonEntry[] | undefined },
  builtin: string | undefined,
  renderer: string,
  root: string,
): AddonEntry[] {
  return [
    ...(user.framework === undefined || builtin !== undefined ? [] : [user.framework]),
    ...angularPreset(renderer, root, user.framework),
    ...(user.addons ?? []),
  ];
}

const TANSTACK_PRESET = ownPath('#internal/compile/frameworks/tanstack/preset');

const nameOf = (framework: AddonEntry | undefined): string | undefined =>
  typeof framework === 'string' ? framework : framework?.name;

/**
 * `framework: '@storybook/tanstack-react'`, as a Storybook main.ts has it, stands for what the
 * `tanstackReact()` preset sets: its renderer and its preview annotations.
 */
export function namedFramework(user: UserConfig): UserConfig {
  const { framework } = user;
  if (nameOf(framework) !== '@storybook/tanstack-react') return user;
  return {
    ...user,
    renderer: user.renderer ?? ownPath('#internal/compile/frameworks/tanstack/renderer'),
    framework: {
      name: TANSTACK_PRESET,
      options: typeof framework === 'object' ? framework.options : undefined,
    },
  };
}

/** True for a config with the TanStack framework: its bundling part goes with the Vite config. */
export const isTanstack = (framework: AddonEntry | undefined): boolean =>
  nameOf(framework) === TANSTACK_PRESET;
