import { defineConfig } from '@soroe/soroe';

// .storybook/main.ts, as it is
export default defineConfig({
  stories: ['stories/**/*.mdx', 'stories/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  renderer: 'react',
  preview: '.storybook/preview.ts',
  manager: '.storybook/manager.ts',
});
