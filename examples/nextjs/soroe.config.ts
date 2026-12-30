import { defineConfig } from '@soroe/soroe';
import { nextjs } from '@soroe/soroe/nextjs';

export default defineConfig({
  ...nextjs({ root: import.meta.dirname }),
  title: 'Sample Store (Next.js)',
  addons: ['@soroe/addon-a11y'],
});
