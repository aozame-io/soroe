import { defineConfig } from '@soroe/soroe';
import remarkGfm from 'remark-gfm';

// .storybook/main.ts in its `build` mode (NODE_ENV=production), as it is
const COMPONENT_STORIES = { directory: 'components', titlePrefix: 'Components' };
const PATTERN_STORIES = { directory: 'patterns', titlePrefix: 'Patterns' };
const ICONS_STORIES = { directory: '../icons', titlePrefix: 'Icons' };
const GUIDES = [
  { directory: '.storybook/learn-about-swc', files: '*.mdx', titlePrefix: 'Learn about SWC' },
  { directory: '.storybook/guides', files: '**/!(*documentation).mdx', titlePrefix: 'Guides' },
  { directory: '.storybook/resources', files: '**/*.mdx', titlePrefix: 'Resources' },
];
export default defineConfig({
  stories: [
    { ...COMPONENT_STORIES, files: '**/!(*.internal).stories.ts' },
    { ...PATTERN_STORIES, files: '**/!(*.internal).stories.ts' },
    { ...PATTERN_STORIES, files: '**/!(*.internal).mdx' },
    { ...COMPONENT_STORIES, files: '**/!(*.internal).mdx' },
    { ...ICONS_STORIES, files: '**/!(*.internal).stories.ts' },
    { ...ICONS_STORIES, files: '**/!(*.internal).mdx' },
    ...GUIDES,
  ],
  renderer: 'lit',
  managerMode: 'react', // manager.tsx is a React addon
  preview: '.storybook/preview.ts',
  manager: '.storybook/manager.tsx',
  previewHead: await Bun.file(`${import.meta.dir}/.storybook/preview-head.html`).text(),
  staticDirs: ['public', { from: 'coverage', to: '/coverage' }],
  addons: [
    {
      name: '@storybook/addon-docs',
      options: {
        transcludeMarkdown: true,
        mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } },
      },
    },
    '@storybook/addon-a11y',
    // '@storybook/addon-designs': the real package needs storybook/theming/emotion (not in the compat mode)
    '@storybook/addon-vitest',
    '@chromatic-com/storybook',
  ],
  refs: {
    '1st-gen': {
      title: 'SWC Gen1',
      url: 'https://opensource.adobe.com/spectrum-web-components/storybook/',
      expanded: false,
    },
  },
});
