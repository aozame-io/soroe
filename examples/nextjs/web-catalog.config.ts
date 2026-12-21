import { defineConfig } from 'web-catalog';
import { nextjs } from 'web-catalog/nextjs';

export default defineConfig({
  ...nextjs({ root: import.meta.dir }),
  title: 'Acme Store (Next.js)',
});
