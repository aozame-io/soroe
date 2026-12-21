import { defineConfig } from 'soroe';

// .storybook/main.ts, as it is
export default defineConfig({
  stories: ['src/components/**/*.stories.tsx', 'src/providers/**/*.stories.tsx'],
  renderer: 'react',
  preview: '.storybook/preview.ts',
});
