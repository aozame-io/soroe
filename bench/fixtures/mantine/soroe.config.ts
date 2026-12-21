import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Mantine',
  renderer: 'react',
  stories: ['stories/**/*.story.tsx'],
  // a11y is its own package since 0.0.1; Storybook's config has @storybook/addon-a11y
  addons: ['@soroe/addon-a11y'],
});
