import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Shop Admin (Lit)',
  renderer: 'lit',
  stories: ['src/**/*.stories.ts'],
  addons: ['msw-storybook-addon', '@soroe/addon-a11y'],
  // mockServiceWorker.js (made with `npx msw init`) is served from here, as with Storybook.
  staticDirs: ['../shared/public'],
});
