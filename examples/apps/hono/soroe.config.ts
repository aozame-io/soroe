import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Shop Admin (hono/jsx)',
  renderer: 'hono',
  stories: ['src/**/*.stories.tsx'],
  addons: ['msw-storybook-addon'],
  // mockServiceWorker.js (made with `npx msw init`) is served from here, as with Storybook.
  staticDirs: ['../shared/public'],
});
