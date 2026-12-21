import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Shop Admin (Preact)',
  renderer: 'preact',
  stories: ['src/**/*.stories.tsx'],
  addons: ['web-catalog/addons/msw'],
});
