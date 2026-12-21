import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Shop Admin (Svelte)',
  renderer: 'svelte',
  stories: ['src/**/*.stories.ts'],
  addons: ['msw-storybook-addon'],
  // mockServiceWorker.js (made with `npx msw init`) is served from here, as with Storybook.
  staticDirs: ['../shared/public'],
});
