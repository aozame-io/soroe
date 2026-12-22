import { defineConfig } from '@soroe/soroe';

/** The JSX components of the design system, drawn with React (`mise run dev:ui-jsx`). */
export default defineConfig({
  title: 'Soroe UI (JSX)',
  renderer: 'react',
  stories: ['stories/**/*.stories.tsx'],
  addons: ['@soroe/addon-a11y', '@soroe/soroe/addons/themes'],
});
