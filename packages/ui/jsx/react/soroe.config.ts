import { defineConfig } from '@soroe/soroe';

/** The same components and stories as ../soroe.config.ts, drawn with React (`mise run dev:ui-react`). */
export default defineConfig({
  title: 'Soroe UI (React)',
  renderer: 'react',
  stories: ['../stories/**/*.stories.tsx'],
  addons: ['@soroe/addon-a11y', '@soroe/soroe/addons/themes', '@soroe/soroe/addons/i18n'],
});
