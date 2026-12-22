import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Svelte UI',
  renderer: 'svelte',
  stories: ['src/**/*.stories.@(ts|svelte)'],
});
