import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  renderer: 'react',
  stories: ['src/**/*.stories.tsx'],
  addons: ['@soroe/addon-a11y', '@soroe/addon-mdx'],
});
