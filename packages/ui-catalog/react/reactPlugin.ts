import { join } from 'node:path';

import type { BunPlugin } from 'bun';

/** Gives the components and the stories React, as an app does with the condition `react`. */
const plugin: BunPlugin = {
  name: 'soroe-ui-react',
  setup(build) {
    build.onResolve({ filter: /^#jsx(?:$|\/)/u }, async ({ path }) => ({
      path:
        path === '#jsx'
          ? join(import.meta.dir, '../../ui/jsx/runtime.react.ts')
          : await Bun.resolve(path.replace('#jsx', 'react'), import.meta.dir),
    }));
    build.onResolve({ filter: /^#icon-names$/u }, () => ({
      path: join(import.meta.dir, '../../ui/jsx/iconNames.library.ts'),
    }));
    build.onResolve({ filter: /^#icon-runtime$/u }, () => ({
      path: join(import.meta.dir, '../../icons/src/runtime.react.ts'),
    }));
  },
};
export default plugin;
