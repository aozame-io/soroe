import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Acme UI',
  renderer: 'react',
  stories: ['src/**/*.stories.{ts,tsx}'],
  // Optional addons, like Storybook's addon packages
  addons: [
    'web-catalog/addons/pseudo-states',
    'web-catalog/addons/links',
    'web-catalog/addons/design',
    'msw-storybook-addon',
    'web-catalog/addons/i18n',
    // MDX pages (docs/guide.mdx, Button.mdx), like Storybook's docs addon
    'web-catalog-addon-mdx',
  ],
  storySort: { order: ['Introduction', 'Components', ['Button', '*'], '*'] },
  // `lib/__mocks__/analytics.ts` replaces the real module (session is mocked with sb.mock in the preview file).
  mocks: ['./src/lib/analytics.ts'],
});
