import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Acme UI',
  renderer: 'react',
  stories: ['src/**/*.stories.{ts,tsx}'],
});
