import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Shop Admin (React)',
  renderer: 'react',
  stories: ['src/**/*.stories.tsx'],
  addons: ['msw-storybook-addon', '@soroe/addon-a11y'],
  // mockServiceWorker.js (made with `npx msw init`) is served from here, as with Storybook.
  staticDirs: ['../shared/public'],
});
