import { join } from 'node:path';

import type { BunPlugin } from 'bun';

/** Gives the components and the stories hono/jsx, as an app does with the condition `hono`. */
const plugin: BunPlugin = {
  name: 'soroe-ui-hono',
  setup(build) {
    build.onResolve({ filter: /^#jsx(?:$|\/)/u }, ({ path }) => ({
      path:
        path === '#jsx'
          ? join(import.meta.dir, '../../ui/jsx/runtime.hono.ts')
          : join(import.meta.dir, 'jsxRuntime.ts'),
    }));
    build.onResolve({ filter: /^#icon-names$/u }, () => ({
      path: join(import.meta.dir, '../../ui/jsx/iconNames.library.ts'),
    }));
    build.onResolve({ filter: /^#icon-runtime$/u }, () => ({
      path: join(import.meta.dir, '../../icons/src/runtime.hono.ts'),
    }));
    build.onResolve({ filter: /^#editing$/u }, () => ({
      path: join(import.meta.dir, '../../markdown/src/editing.hono.ts'),
    }));
  },
};
export default plugin;
