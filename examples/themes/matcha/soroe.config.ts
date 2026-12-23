import { defineConfig } from '@soroe/soroe';

/** The web font, for the catalog UI and for the canvas */
const font = '<link rel="stylesheet" href="./fonts/nunito/index.css" />';

/** The stories of examples/apps/react in a catalog with a theme of its own (.soroe/theme.ts). */
export default defineConfig({
  title: 'Matcha UI',
  renderer: 'react',
  stories: ['../../apps/react/src/**/*.stories.tsx'],
  docs: ['Welcome.mdx'],
  addons: ['@soroe/soroe/addons/msw', '@soroe/addon-mdx'],
  staticDirs: [
    'public',
    '../../apps/shared/public',
    {
      from: '../../../node_modules/@fontsource-variable/nunito',
      to: '/fonts/nunito',
    },
  ],
  managerHead: `${font}<link rel="icon" href="./favicon.svg" /><link rel="stylesheet" href="./manager.css" />`,
  previewHead: font,
  storySort: { order: ['Welcome', 'Pages', 'Components'] },
});
