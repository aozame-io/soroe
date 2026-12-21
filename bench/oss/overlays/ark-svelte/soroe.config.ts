import { defineConfig } from '@soroe/soroe';
import { sveltekit } from '@soroe/soroe/sveltekit';

// .storybook/main.ts, as it is
export default defineConfig({
  ...sveltekit(),
  stories: ['src/**/*.stories.@(js|jsx|ts|tsx|svelte)'],
  preview: '.storybook/preview.ts',
});
