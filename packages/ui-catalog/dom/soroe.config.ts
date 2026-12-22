import { defineConfig } from '@soroe/soroe';

/** The design system of Soroe's own UI, in a Soroe catalog (`mise run dev:ui`). */
export default defineConfig({
  title: 'Soroe UI',
  renderer: 'vanilla',
  stories: [
    'stories/**/*.stories.ts',
    'docs/**/*.mdx',
    '../docs/{Accessibility,Components,Tokens}.mdx',
  ],
  addons: ['@soroe/addon-a11y', '@soroe/addon-mdx', '@soroe/soroe/addons/dark-mode'],
  features: { backgrounds: false },
  storySort: { order: ['デザインシステム', ['はじめに', 'ルール', 'トークン'], '部品'] },
});
