import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Tailwind UI',
  renderer: 'react',
  stories: ['src/**/*.stories.tsx'],
  docs: ['docs/**/*.mdx'],
  addons: ['web-catalog-addon-mdx'],
});
