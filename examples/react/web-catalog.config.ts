import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Acme UI',
  renderer: 'react',
  stories: ['src/**/*.stories.{ts,tsx}'],
  // Optional addons, like Storybook's addon packages
  addons: [
    'web-catalog/addons/themes',
    'web-catalog/addons/pseudo-states',
    'web-catalog/addons/links',
    'web-catalog/addons/design',
  ],
  storySort: { order: ['Introduction', 'Components', ['Button', '*'], '*'] },
});
