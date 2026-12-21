import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'hono/jsx UI',
  renderer: 'hono',
  stories: ['src/**/*.stories.tsx'],
  addons: ['@soroe/addon-a11y'],
});
