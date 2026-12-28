import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Sample UI',
  renderer: 'react',
  stories: ['src/**/*.stories.{ts,tsx}'],
  // Optional addons, like Storybook's addon packages
  addons: [
    '@soroe/addon-a11y',
    '@soroe/soroe/addons/pseudo-states',
    '@soroe/soroe/addons/links',
    '@soroe/soroe/addons/devtools',
    '@soroe/soroe/addons/design',
    '@soroe/soroe/addons/msw',
    '@soroe/soroe/addons/i18n',
    // MDX pages (docs/guide.mdx, Button.mdx), like Storybook's docs addon
    '@soroe/addon-mdx',
  ],
  storySort: { order: ['Introduction', 'Components', ['Button', '*'], '*'] },
  // `lib/__mocks__/analytics.ts` replaces the real module (session is mocked with sb.mock in the preview file).
  mocks: ['./src/lib/analytics.ts'],
});
