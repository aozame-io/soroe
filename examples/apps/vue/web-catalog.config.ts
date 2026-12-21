import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Shop Admin (Vue)',
  renderer: 'vue',
  stories: ['src/**/*.stories.ts'],
  addons: ['msw-storybook-addon'],
  // mockServiceWorker.js (made with `npx msw init`) is served from here, as with Storybook.
  staticDirs: ['../shared/public'],
});
