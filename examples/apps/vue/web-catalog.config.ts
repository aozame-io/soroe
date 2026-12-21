import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Shop Admin (Vue)',
  renderer: 'vue',
  stories: ['src/**/*.stories.ts'],
  addons: ['web-catalog/addons/msw'],
});
