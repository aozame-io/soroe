import { defineConfig } from '@soroe/soroe';

/** The web font, for the catalog UI and for the canvas */
const font = '<link rel="stylesheet" href="./fonts/pixelify-sans/index.css" />';

/** The stories of examples/apps/react in a catalog with a theme of its own (.soroe/theme.ts). */
export default defineConfig({
  title: 'SHOP ADMIN  1UP',
  renderer: 'react',
  stories: ['../../apps/react/src/**/*.stories.tsx'],
  docs: ['Welcome.mdx'],
  addons: ['@soroe/soroe/addons/msw', '@soroe/addon-mdx'],
  staticDirs: [
    'public',
    '../../apps/shared/public',
    {
      from: '../../../node_modules/@fontsource-variable/pixelify-sans',
      to: '/fonts/pixelify-sans',
    },
  ],
  managerHead: `${font}<link rel="icon" href="./favicon.svg" /><link rel="stylesheet" href="./manager.css" />`,
  previewHead: font,
  storySort: { order: ['Welcome', 'Pages', 'Components'] },
});
