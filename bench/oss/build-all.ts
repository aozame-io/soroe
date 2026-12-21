// soroe static build of every project into $WORK/wc/<name> (after setup.ts).
// usage: [WC_DIR=<checkout>] bun build-all.ts [name ...]
import { join } from 'node:path';

import { REPO, env, run } from '../lib/common';
import { DIRS, dirOf } from './projects';

const WORK = env('WORK', '/tmp/wc-oss-work');
const WC_DIR = env('WC_DIR', REPO); // default: this checkout
const args = process.argv.slice(2);
for (const name of args.length > 0 ? args : Object.keys(DIRS))
  run(
    ['bun', join(WC_DIR, 'src/cli.ts'), 'build', '-o', join(WORK, 'wc', name)],
    join(WORK, dirOf(name)),
    {
      NODE_ENV: 'production',
    },
  );
