/**
 * The tools under comparison. Everything the numbers depend on is pinned here: package versions,
 * the commands, the URL that shows one story, and how a story is found in the built output.
 *
 * Every tool gets the same catalog: the shop admin app of examples/apps (10 components, 45
 * stories) with the play functions taken out, because most of the lightweight tools cannot run
 * them. Tools that read CSF get the story files as they are; the others get thin wrappers that
 * turn each CSF story into the tool's own format (templates/adapters).
 */

import {
  csfId,
  histoireConfig,
  histoireViteConfig,
  previewTs,
  sanitize,
  sbDev,
  sbMain,
  sbStatic,
  sbStory,
  soroeConfig,
  storyliteConfig,
  storyName,
  vueViteConfig,
  type Tool,
} from './toolParts';

export type { Framework, StoryForm, StoryRef, Tool } from './toolParts';

const REACT = '19.3.1';
const VUE = '3.5.48';
const MSW = '2.15.0';
const STORYBOOK = '11.0.7';

export const TOOLS: readonly Tool[] = [
  {
    name: 'soroe',
    framework: 'react',
    form: 'csf',
    deps: { react: REACT, 'react-dom': REACT, msw: MSW },
    files: {
      'soroe.config.ts': soroeConfig('react', 'tsx'),
      '.soroe/preview.tsx': previewTs('../src/preview', '@soroe/soroe'),
    },
    build: {
      cmd: ['bun', 'node_modules/@soroe/soroe/src/cli.ts', 'build', '--quiet'],
      out: 'catalog-static',
    },
    caches: ['catalog-static'],
    dev: {
      cmd: (port) => [
        'bun',
        'node_modules/@soroe/soroe/src/cli.ts',
        'dev',
        '-p',
        String(port),
        '--exact-port',
        '--ci',
      ],
      storyUrl: sbStory,
    },
    staticStoryUrl: sbStatic,
  },
  {
    name: 'storybook',
    framework: 'react',
    form: 'csf',
    deps: {
      react: REACT,
      'react-dom': REACT,
      msw: MSW,
      storybook: STORYBOOK,
      '@storybook/react-vite': STORYBOOK,
      typescript: '6.0.3',
      '@storybook/addon-docs': STORYBOOK,
      vite: '8.4.5',
    },
    files: {
      '.storybook/main.ts': sbMain('@storybook/react-vite'),
      '.storybook/preview.tsx': previewTs('../src/preview', '@storybook/react-vite'),
    },
    build: {
      cmd: [
        'node',
        'node_modules/storybook/dist/bin/dispatcher.js',
        'build',
        '--quiet',
        '-o',
        'storybook-static',
      ],
      out: 'storybook-static',
    },
    caches: ['storybook-static', 'node_modules/.cache', 'node_modules/.vite'],
    dev: { cmd: sbDev, storyUrl: sbStory },
    staticStoryUrl: sbStatic,
  },
  {
    name: 'ladle',
    framework: 'react',
    form: 'ladle',
    deps: { react: REACT, 'react-dom': REACT, msw: MSW, '@ladle/react': '5.1.1' },
    files: {
      // Ladle has msw built in: the adapter hands parameters.msw.handlers to it.
      '.ladle/config.mjs':
        "export default { stories: 'src/**/*.stories.tsx', addons: { msw: { enabled: true } } };\n",
      '.ladle/components.tsx': "import '../shared/theme.css';\n",
    },
    build: { cmd: ['node', 'node_modules/@ladle/react/lib/cli/cli.js', 'build'], out: 'build' },
    caches: ['build', 'node_modules/.vite'],
    dev: {
      cmd: (port) => [
        'node',
        'node_modules/@ladle/react/lib/cli/cli.js',
        'serve',
        '-p',
        String(port),
      ],
      storyUrl: (port) => `http://localhost:${port}/?story=components--button--primary`,
    },
    // Ladle ids: each title level and the story name, joined with "--".
    staticStoryUrl: (base, s) =>
      `${base}/?story=${[...s.title.split('/'), storyName(s.name)].map(sanitize).join('--')}&mode=preview`,
  },
  {
    name: 'storylite',
    framework: 'react',
    form: 'storylite',
    deps: {
      react: REACT,
      'react-dom': REACT,
      msw: MSW,
      '@storylite/storylite': '1.6.1',
      '@storylite/renderer-react': '1.6.1',
    },
    files: {
      '.storylite/config.ts': storyliteConfig,
    },
    build: {
      cmd: ['node', 'node_modules/@storylite/storylite/bin/storylite.mjs', 'build'],
      out: 'dist-storylite',
    },
    caches: ['dist-storylite', 'node_modules/.vite'],
    dev: {
      cmd: (port) => [
        'node',
        'node_modules/@storylite/storylite/bin/storylite.mjs',
        'dev',
        '--port',
        String(port),
      ],
      storyUrl: (port) => `http://localhost:${port}/#/story/components-button--primary`,
    },
    // The per-story pages (stories/<id>/index.html) are prerendered without JavaScript, which React
    // stories do not survive ("[object Object]"), so the check opens the app's canvas route.
    staticStoryUrl: (base, s) => `${base}/index.html#/canvas/${csfId(s)}`,
  },
  {
    name: 'openstory',
    framework: 'react',
    form: 'csf',
    deps: {
      react: REACT,
      'react-dom': REACT,
      msw: MSW,
      openstory: '0.1.0',
      vite: '7.3.2',
      '@vitejs/plugin-react': '5.1.4',
    },
    // Openstory reads src/preview.tsx and wants Storybook's default export there.
    appendToPreview: '\nexport default { decorators, globalTypes, initialGlobals, parameters };\n',
    files: {},
    build: { cmd: ['node', 'node_modules/openstory/dist/cli.mjs', 'build'], out: 'dist' },
    caches: ['dist', 'node_modules/.vite'],
    dev: {
      cmd: (port) => ['node', 'node_modules/openstory/dist/cli.mjs', 'dev', '--port', String(port)],
      storyUrl: (port) => `http://localhost:${port}/?story=components-button--primary`,
    },
    staticStoryUrl: (base, s) => `${base}/__story/${csfId(s)}/`,
  },
  {
    name: 'soroe-vue',
    framework: 'vue',
    form: 'csf',
    deps: { vue: VUE, '@vue/compiler-sfc': VUE, msw: MSW },
    files: {
      'soroe.config.ts': soroeConfig('vue', 'ts'),
      // As docs/get-started/frameworks/vue.md says: Bun compiles .vue through this plugin.
      'bunfig.toml': '[serve.static]\nplugins = ["@soroe/soroe/plugins/vue"]\n',
      '.soroe/preview.ts': previewTs('../src/preview', '@soroe/soroe'),
    },
    build: {
      cmd: ['bun', 'node_modules/@soroe/soroe/src/cli.ts', 'build', '--quiet'],
      out: 'catalog-static',
    },
    caches: ['catalog-static'],
    dev: {
      cmd: (port) => [
        'bun',
        'node_modules/@soroe/soroe/src/cli.ts',
        'dev',
        '-p',
        String(port),
        '--exact-port',
        '--ci',
      ],
      storyUrl: sbStory,
    },
    staticStoryUrl: sbStatic,
  },
  {
    name: 'storybook-vue',
    framework: 'vue',
    form: 'csf',
    deps: {
      vue: VUE,
      msw: MSW,
      storybook: STORYBOOK,
      '@storybook/vue3-vite': STORYBOOK,
      // Storybook's docgen needs the TypeScript 6 compiler API (TypeScript 7 has none).
      typescript: '6.0.3',
      '@storybook/addon-docs': STORYBOOK,
      vite: '8.4.5',
      '@vitejs/plugin-vue': '6.1.2',
    },
    files: {
      '.storybook/main.ts': sbMain('@storybook/vue3-vite'),
      '.storybook/preview.ts': previewTs('../src/preview', '@storybook/vue3-vite'),
      'vite.config.ts': vueViteConfig,
    },
    build: {
      cmd: [
        'node',
        'node_modules/storybook/dist/bin/dispatcher.js',
        'build',
        '--quiet',
        '-o',
        'storybook-static',
      ],
      out: 'storybook-static',
    },
    caches: ['storybook-static', 'node_modules/.cache', 'node_modules/.vite'],
    dev: { cmd: sbDev, storyUrl: sbStory },
    staticStoryUrl: sbStatic,
  },
  {
    name: 'histoire',
    framework: 'vue',
    form: 'histoire',
    deps: {
      vue: VUE,
      msw: MSW,
      histoire: '1.0.0-beta.7',
      '@histoire/plugin-vue': '1.0.0-beta.7',
      vite: '8.4.5',
      '@vitejs/plugin-vue': '6.1.2',
    },
    files: {
      'vite.config.ts': histoireViteConfig,
      'histoire.config.ts': histoireConfig,
      'histoire.setup.ts': "import './shared/theme.css';\n",
    },
    build: { cmd: ['node', 'node_modules/histoire/bin.mjs', 'build'], out: '.histoire/dist' },
    caches: ['.histoire', 'node_modules/.vite'],
    dev: {
      cmd: (port) => ['node', 'node_modules/histoire/bin.mjs', 'dev', '--port', String(port)],
      storyUrl: (port) =>
        `http://localhost:${port}/story/src-components-button-story-vue?variantId=src-components-button-story-vue-0`,
    },
    staticStoryUrl: (base, s) => {
      const story = `src-components-${s.file.toLowerCase()}-story-vue`;
      return `${base}/__sandbox.html?storyId=${story}&variantId=${story}-${String(s.index)}`;
    },
  },
];
