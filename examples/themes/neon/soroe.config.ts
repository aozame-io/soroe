import { defineConfig } from '@soroe/soroe';

/** The web font, for the catalog UI and for the canvas */
const font = '<link rel="stylesheet" href="./fonts/outfit/index.css" />';

/** The stories of examples/apps/react in a catalog with a theme of its own (.soroe/theme.ts). */
export default defineConfig({
  title: 'Neon Arcade Supply',
  renderer: 'react',
  stories: ['../../apps/react/src/**/*.stories.tsx'],
  docs: ['Welcome.mdx'],
  addons: ['@soroe/soroe/addons/msw', '@soroe/addon-mdx'],
  staticDirs: [
    'public',
    '../../apps/shared/public',
    {
      from: '../../../node_modules/@fontsource-variable/outfit',
      to: '/fonts/outfit',
    },
  ],
  managerHead: `${font}<link rel="icon" href="./favicon.svg" />`,
  previewHead: font,
  storySort: { order: ['Welcome', 'Pages', 'Components'] },
});
