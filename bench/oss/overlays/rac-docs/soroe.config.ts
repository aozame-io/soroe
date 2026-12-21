import { defineConfig } from '@soroe/soroe';

// .storybook/main.js, as it is
export default defineConfig({
  stories: ['stories/*.stories.@(js|jsx|mjs|ts|tsx)'],
  renderer: 'react',
  addons: ['@storybook/addon-docs', '@storybook/addon-webpack5-compiler-babel'],
  preview: '.storybook/preview.js',
});
