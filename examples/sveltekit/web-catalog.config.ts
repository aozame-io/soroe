import { defineConfig } from 'web-catalog';
import { sveltekit } from 'web-catalog/sveltekit';

export default defineConfig({ ...sveltekit(), title: 'Acme Blog (SvelteKit)' });
