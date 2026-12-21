/** Where mdx.sh installed the compilers (fixtures/mdx → $WORK/mdx). */
import { createRequire } from 'node:module';
import { join } from 'node:path';

export const DEPS =
  process.env.MDX_DEPS ?? join(process.env.TMPDIR ?? '/tmp', 'wc-bench-mdx', 'mdx');
export const requireDep = createRequire(join(DEPS, 'package.json'));
