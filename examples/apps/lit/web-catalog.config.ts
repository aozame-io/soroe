import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Shop Admin (Lit)',
  renderer: 'lit',
  stories: ['src/**/*.stories.ts'],
  addons: ['web-catalog/addons/msw'],
});
