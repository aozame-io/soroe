import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Vanilla & Web Components',
  renderer: 'vanilla',
  stories: ['src/**/*.stories.ts'],
  // Sample addon made with `soroe init addon outline-count`.
  addons: [
    '@soroe/addon-a11y',
    '@soroe/addon-baseline',
    '@soroe/addon-flow',
    './addons/outline-count',
  ],
});
