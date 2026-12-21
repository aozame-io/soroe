import { defineConfig } from '@soroe/soroe';

// .storybook/main.js, as it is
export default defineConfig({
  stories: ['stories/**/*.mdx', 'stories/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  renderer: 'react',
  preview: '.storybook/preview.js',
});
