// Pieces shared by the tool definitions in tools.ts: story ids and the config files written into
// the generated projects.
export type Framework = 'react' | 'vue';

/** How the story files are handed to the tool. */
export type StoryForm = 'csf' | 'ladle' | 'storylite' | 'histoire';

export type Tool = {
  readonly name: string;
  readonly framework: Framework;
  readonly form: StoryForm;
  /** package.json dependencies (exact versions). `soroe` is packed from this checkout. */
  readonly deps: Readonly<Record<string, string>>;
  /** Added to the end of src/preview.* (the catalog's decorators, globals and parameters). */
  readonly appendToPreview?: string;
  /** Files written into the project, relative to its root. */
  readonly files: Readonly<Record<string, string>>;
  readonly build: { readonly cmd: readonly string[]; readonly out: string };
  /** Removed before every cold build / cold dev start (output, bundler caches). */
  readonly caches: readonly string[];
  readonly dev: {
    readonly cmd: (port: number) => readonly string[];
    /** Page that shows the Button "Primary" story inside the tool's UI. */
    readonly storyUrl: (port: number) => string;
  };
  /** URL of one story's isolated preview in the static build, for the render check. */
  readonly staticStoryUrl: (base: string, s: StoryRef) => string;
};

export type StoryRef = {
  /** CSF title, e.g. "Components/Button". */
  readonly title: string;
  /** Export name, e.g. "Primary". */
  readonly name: string;
  /** Story file name without extensions, e.g. "Button". */
  readonly file: string;
  /** Position of the export in its file, from 0. */
  readonly index: number;
};

/** Storybook's id rules: lower case, runs of other characters become "-". */
export const sanitize = (s: string): string =>
  s
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/^-+|-+$/gu, '');
/** "Primary" + "ClickCallsHandler" style export names → "primary", "click-calls-handler". */
export const storyName = (exportName: string): string =>
  exportName
    .replaceAll(/([a-z0-9])([A-Z])/gu, '$1-$2')
    .replaceAll(/([A-Z])([A-Z][a-z])/gu, '$1-$2');
export const csfId = (s: StoryRef): string =>
  `${sanitize(s.title)}--${sanitize(storyName(s.name))}`;

export const sbMain = (
  framework: string,
): string => `import type { StorybookConfig } from '${framework}';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs'],
  framework: { name: '${framework}', options: {} },
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  // The stories import @soroe/soroe/test (fn); point it at Storybook's own.
  viteFinal: (c) => {
    c.resolve ??= {};
    c.resolve.alias = [{ find: /^@soroe\\/soroe\\/test$/, replacement: 'storybook/test' }];
    return c;
  },
};
export default config;
`;

export const soroeConfig = (
  renderer: Framework,
  ext: string,
): string => `import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Shop Admin',
  renderer: '${renderer}',
  stories: ['src/**/*.stories.${ext}'],
});
`;

export const previewTs = (
  from: string,
  type: string,
): string => `import type { Preview } from '${type}';

import { decorators, globalTypes, initialGlobals, parameters } from '${from}';

const preview: Preview = { decorators, globalTypes, initialGlobals, parameters, tags: ['autodocs'] };
export default preview;
`;

export const sbDev = (port: number): readonly string[] => [
  'node',
  'node_modules/storybook/dist/bin/dispatcher.js',
  'dev',
  '-p',
  String(port),
  '--ci',
  '--no-open',
  '--quiet',
];
export const sbStory = (port: number): string =>
  `http://localhost:${port}/?path=/story/components-button--primary`;
export const sbStatic = (base: string, s: StoryRef): string =>
  `${base}/iframe.html?id=${csfId(s)}&viewMode=story`;

export const storyliteConfig = `import { defineConfig } from '@storylite/storylite';
import react from '@storylite/renderer-react';

export default defineConfig({
  stories: ['./src/**/*.stories.tsx'],
  css: ['./shared/theme.css'],
  renderers: [react()],
});
`;

export const histoireViteConfig = `import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue()],
  // The CSF stories use template strings, which need Vue's runtime compiler (as in Storybook).
  resolve: { alias: { vue: 'vue/dist/vue.esm-bundler.js' } },
});
`;

export const histoireConfig = `import { HstVue } from '@histoire/plugin-vue';
import { defineConfig } from 'histoire';

export default defineConfig({
  plugins: [HstVue()],
  setupFile: './histoire.setup.ts',
  storyMatch: ['src/**/*.story.vue'],
});
`;

/** Storybook's Vue builder needs the project's Vite config to compile .vue files. */
export const vueViteConfig = `import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({ plugins: [vue()] });
`;
