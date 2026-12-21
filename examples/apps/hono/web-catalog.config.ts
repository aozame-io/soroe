import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Shop Admin (hono/jsx)',
  renderer: 'hono',
  stories: ['src/**/*.stories.tsx'],
  addons: ['web-catalog/addons/msw'],
});
