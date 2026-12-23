import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  renderer: 'vanilla',
  stories: ['src/**/*.stories.ts'],
  addons: ['@soroe/addon-a11y'],
});
