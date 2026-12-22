import { defineConfig } from '@soroe/soroe';

/**
 * The JSX components of the design system, drawn with Preact (`mise run dev:ui-jsx`). The site
 * publishes this catalog as `demo/ui/`. The rules for Soroe's own screens are in dom/.
 */
export default defineConfig({
  title: 'Soroe UI',
  renderer: 'preact',
  stories: ['docs/**/*.mdx', 'stories/**/*.stories.tsx'],
  addons: [
    '@soroe/addon-a11y',
    '@soroe/addon-mdx',
    '@soroe/soroe/addons/dark-mode',
    '@soroe/soroe/addons/i18n',
    '@soroe/soroe/addons/pseudo-states',
    '@soroe/soroe/addons/devtools',
  ],
  // The stories paint their own background, light or dark as the UI is
  features: { backgrounds: false },
  storySort: {
    order: ['Welcome', 'アイコン', 'デザインシステム', ['部品の一覧', 'トークン'], '見本', '部品'],
  },
});
