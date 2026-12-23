import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [tailwindcss(), sveltekit()],
  define: { __BUILD__: JSON.stringify('b42') },
  css: { preprocessorOptions: { scss: { additionalData: '$brand: rgb(1, 2, 3);' } } },
});
