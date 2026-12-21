import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Vanilla & Web Components',
  renderer: 'vanilla',
  stories: ['src/**/*.stories.ts'],
  // Sample addon made with `web-catalog init addon outline-count`.
  addons: ['./addons/outline-count'],
});
