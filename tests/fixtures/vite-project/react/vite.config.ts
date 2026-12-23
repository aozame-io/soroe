import { fileURLToPath } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import AutoImport from 'unplugin-auto-import/vite';
import Icons from 'unplugin-icons/vite';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import svgr from 'vite-plugin-svgr';

const virtual: Plugin = {
  name: 'my:virtual',
  resolveId: (id) => (id === 'virtual:build-info' ? '\0virtual:build-info' : undefined),
  load: (id) => (id === '\0virtual:build-info' ? "export const builtBy = 'my-plugin';" : undefined),
};
const replace: Plugin = {
  name: 'my:transform',
  transform: (code, id) =>
    id.endsWith('.tsx') && code.includes('__REPLACED__')
      ? { code: code.replaceAll('__REPLACED__', '"by plugin"'), map: null }
      : undefined,
};
const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    svgr(),
    AutoImport({ imports: ['react'], dts: false }),
    Icons({ compiler: 'jsx', jsx: 'react' }),
    virtual,
    replace,
  ],
  resolve: { alias: { '@': at('./src'), '~only-vite': at('./src/pages') } },
  define: {
    __APP_VERSION__: JSON.stringify('1.2.3'),
    __FROM_ENV__: JSON.stringify(loadEnv(mode, at('.'), '').NAME_FOR_CONFIG),
  },
  css: {
    preprocessorOptions: { scss: { additionalData: '$brand: rgb(1, 2, 3);\n' } },
    modules: { localsConvention: 'camelCase' },
  },
}));
