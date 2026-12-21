import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Shop Admin (Svelte)',
  renderer: 'svelte',
  stories: ['src/**/*.stories.ts'],
  addons: ['web-catalog/addons/msw'],
});
