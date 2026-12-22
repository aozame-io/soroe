import { defineConfig } from '@soroe/soroe';

/** The JSX components of the design system, drawn with Preact (`mise run dev:ui-jsx`). */
export default defineConfig({
  title: 'Soroe UI (JSX)',
  renderer: 'preact',
  stories: ['stories/**/*.stories.tsx'],
  addons: ['@soroe/addon-a11y', '@soroe/soroe/addons/themes'],
});
