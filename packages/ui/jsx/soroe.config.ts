import { defineConfig } from '@soroe/soroe';

/**
 * The JSX components of the design system, drawn with Preact (`mise run dev:ui-jsx`). The site
 * publishes this catalog as `demo/ui/`, so it also has the pages of ../docs that help a visitor.
 */
export default defineConfig({
  title: 'Soroe UI',
  renderer: 'preact',
  stories: [
    'docs/**/*.mdx',
    '../docs/{Components,Tokens,Accessibility}.mdx',
    'stories/**/*.stories.tsx',
  ],
  addons: [
    '@soroe/addon-a11y',
    '@soroe/addon-mdx',
    '@soroe/soroe/addons/themes',
    '@soroe/soroe/addons/i18n',
    '@soroe/soroe/addons/pseudo-states',
    '@soroe/soroe/addons/devtools',
  ],
  storySort: {
    order: ['Welcome', 'アイコン', 'デザインシステム', ['部品の一覧', 'トークン'], '見本', '部品'],
  },
});
