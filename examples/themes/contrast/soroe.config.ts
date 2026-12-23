import { defineConfig } from '@soroe/soroe';

/** The stories of examples/apps/react in a catalog with a theme of its own (.soroe/theme.ts). */
export default defineConfig({
  title: 'High contrast',
  renderer: 'react',
  stories: ['../../apps/react/src/**/*.stories.tsx'],
  docs: ['Welcome.mdx'],
  addons: [
    '@soroe/soroe/addons/msw',
    '@soroe/addon-mdx',
    // The toolbar button that switches between the light and the dark theme
    '@soroe/soroe/addons/dark-mode',
  ],
  staticDirs: ['public', '../../apps/shared/public'],
  managerHead:
    '<link rel="icon" href="./favicon.svg" /><link rel="stylesheet" href="./manager.css" />',
  storySort: { order: ['Welcome', 'Pages', 'Components'] },
});
