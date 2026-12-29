import { defineConfig } from '@soroe/soroe';

// 同梱アドオンの E2E（addonsBundled.spec.ts）専用。examples/react に入っていないアドオンを 1 つに集める。
export default defineConfig({
  title: 'Addons fixture',
  renderer: 'react',
  stories: ['src/**/*.stories.tsx', 'src/**/*.mdx'],
  staticDirs: ['public'],
  addons: [
    '@soroe/addon-a11y',
    '@soroe/addon-mdx',
    '@soroe/addon-semantic-search',
    '@soroe/addon-slides',
    '@soroe/soroe/addons/themes',
    '@soroe/soroe/addons/dark-mode',
    '@soroe/soroe/addons/rtl',
    '@soroe/soroe/addons/tag-badges',
    '@soroe/soroe/addons/react-i18next',
    '@soroe/soroe/addons/react-router',
    '@soroe/soroe/addons/pseudo-states',
    '@soroe/soroe/addons/links',
    '@soroe/soroe/addons/design',
    '@soroe/soroe/addons/devtools',
    '@soroe/soroe/addons/draw',
    '@soroe/soroe/addons/pin-notes',
    '@soroe/soroe/addons/export',
  ],
});
