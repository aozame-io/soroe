import { defineConfig } from '@soroe/soroe';

// .storybook/main.ts, as it is
export default defineConfig({
  stories: ['src/**/*.stories.@(js|jsx|mjs|ts|tsx|vue)'],
  renderer: 'vue',
  preview: '.storybook/preview.ts',
});
