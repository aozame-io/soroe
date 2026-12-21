// viteFinal's resolve.alias.styles
import { resolve } from 'node:path';

import type { BunPlugin } from 'bun';
const dir = resolve(import.meta.dir, '../../.storybook/modules');
export default {
  name: 'alias',
  setup(b) {
    b.onResolve({ filter: /^styles\// }, (a) => ({ path: resolve(dir, a.path.slice(7)) }));
  },
} satisfies BunPlugin;
