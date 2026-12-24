import { join } from 'node:path';

import type { BunPlugin } from 'bun';

/** Gives the components of the catalog the Preact that draws its stories (see bunfig.toml). */
const plugin: BunPlugin = {
  name: 'soroe-ui-preact',
  setup(build) {
    build.onResolve({ filter: /^#jsx(?:$|\/)/u }, () => ({
      path: join(import.meta.dir, '../ui/jsx/runtime.preact.ts'),
    }));
    build.onResolve({ filter: /^#icon-names$/u }, () => ({
      path: join(import.meta.dir, '../ui/jsx/iconNames.library.ts'),
    }));
    build.onResolve({ filter: /^#icon-runtime$/u }, () => ({
      path: join(import.meta.dir, '../icons/src/runtime.preact.ts'),
    }));
    build.onResolve({ filter: /^#editing$/u }, () => ({
      path: join(import.meta.dir, '../markdown/src/editing.preact.ts'),
    }));
  },
};
export default plugin;
