import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Shop Admin (React)',
  renderer: 'react',
  stories: ['src/**/*.stories.tsx'],
  addons: ['web-catalog/addons/msw'],
});
