import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Shop Admin (Vue)',
  renderer: 'vue',
  stories: ['src/**/*.stories.ts'],
  addons: ['@soroe/soroe/addons/msw', '@soroe/addon-a11y'],
  // mockServiceWorker.js (made with `npx msw init`) is served from here, as with Storybook.
  staticDirs: ['../shared/public'],
});
