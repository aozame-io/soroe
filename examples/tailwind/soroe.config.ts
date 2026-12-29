import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Tailwind UI',
  renderer: 'react',
  stories: ['src/**/*.stories.tsx'],
  docs: ['docs/**/*.mdx'],
  addons: ['@soroe/addon-a11y', '@soroe/addon-mdx'],
  storySort: { order: ['Guides', 'Components'] },
});
