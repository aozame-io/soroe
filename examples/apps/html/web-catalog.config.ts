import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Shop Admin (HTML)',
  renderer: 'vanilla',
  stories: ['src/**/*.stories.ts'],
  addons: ['web-catalog/addons/msw'],
});
