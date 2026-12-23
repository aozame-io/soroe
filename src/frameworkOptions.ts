/** Storybook's `framework` in main.ts when it stands for a renderer, and `framework.options`. */
import type { AddonEntry, RendererName } from './define';
import { isRecord, stringOr } from './guards';

/** Storybook's framework packages and the renderer that takes their place. */
const STORYBOOK_FRAMEWORKS: Readonly<Record<string, RendererName>> = {
  '@storybook/react-vite': 'react',
  '@storybook/react-webpack5': 'react',
  '@storybook/preact-vite': 'preact',
  '@storybook/vue3-vite': 'vue',
  '@storybook/svelte-vite': 'svelte',
  '@storybook/web-components-vite': 'lit',
  '@storybook/html-vite': 'vanilla',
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

/** `framework.options.strictMode`: React stories render inside `<StrictMode>`. */
export const strictMode = (framework: AddonEntry | undefined): boolean =>
  typeof framework === 'object' && framework.options?.['strictMode'] === true;
