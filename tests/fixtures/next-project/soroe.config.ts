import { defineConfig } from '@soroe/soroe';
import { nextjs } from '@soroe/soroe/nextjs';

export default defineConfig({ ...nextjs({ root: import.meta.dir }), title: 'Rich Next' });
