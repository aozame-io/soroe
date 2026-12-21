import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'hono/jsx UI',
  renderer: 'hono',
  stories: ['src/**/*.stories.tsx'],
});
