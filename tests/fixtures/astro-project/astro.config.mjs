import react from '@astrojs/react';
import svelte from '@astrojs/svelte';
import vue from '@astrojs/vue';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  integrations: [react(), vue(), svelte()],
  vite: { plugins: [tailwindcss()], define: { __BUILD__: JSON.stringify('b42') } },
  i18n: { defaultLocale: 'en', locales: ['en', 'ja'] },
});
