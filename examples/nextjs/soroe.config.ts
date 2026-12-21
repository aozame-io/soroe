import { defineConfig } from 'soroe';
import { nextjs } from 'soroe/nextjs';

export default defineConfig({
  ...nextjs({ root: import.meta.dir }),
  title: 'Acme Store (Next.js)',
  addons: ['@soroe/addon-a11y'],
});
