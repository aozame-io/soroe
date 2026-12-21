import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Install cost of shipping satteri as an optional dependency, for a project with no MDX.
//   BASE=<checkout without it> HEAD=<checkout with it> RUNS=5 bun mdx-install.ts
// Packs both checkouts, then installs each tarball into an empty project with an empty package
// cache, interleaved (base, head, base, ...), per package manager. Prints medians (ms) and
// node_modules size. Needs bun, node/npm, pnpm (via npx), network to the npm registry.
import { $ } from 'bun';

import { env, median, needEnv, packSoroe, words } from './lib/common';

const RUNS = Number(env('RUNS', '5'));
const PMS = words(env('PMS', 'npm pnpm bun'));
const WORK = env('WORK', join(tmpdir(), 'wc-bench-mdx-install'));
rmSync(WORK, { recursive: true, force: true });
mkdirSync(WORK, { recursive: true });
const sides = ['BASE', 'HEAD'] as const;
for (const side of sides)
  renameSync(await packSoroe(needEnv(side), WORK), join(WORK, `${side}.tgz`));

const kb = async (dir: string): Promise<number> =>
  Number((await $`du -sk ${dir}`.text()).split('\t')[0]);
for (const pm of PMS) {
  const times: Record<string, number[]> = { BASE: [], HEAD: [] };
  const size: Record<string, number> = {};
  for (let i = 1; i <= RUNS; i++) {
    for (const side of sides) {
      const p = join(WORK, `p-${pm}-${side}-${String(i)}`);
      const c = join(WORK, `c-${pm}-${side}-${String(i)}`);
      mkdirSync(p, { recursive: true });
      mkdirSync(c, { recursive: true });
      writeFileSync(join(p, 'package.json'), '{"name":"x","private":true}\n');
      const tgz = join(WORK, `${side}.tgz`);
      const cmd =
        pm === 'npm'
          ? ['npm', 'install', '--cache', c, '--no-audit', '--no-fund', tgz]
          : pm === 'pnpm'
            ? ['npx', '--yes', 'pnpm@10', 'add', '--store-dir', c, tgz]
            : ['bun', 'add', tgz];
      const s = performance.now();
      Bun.spawnSync(cmd, {
        cwd: p,
        env: { ...process.env, BUN_INSTALL_CACHE_DIR: c },
        stdio: ['ignore', 'ignore', 'ignore'],
      });
      times[side]?.push(Math.round(performance.now() - s));
      size[side] = await kb(join(p, 'node_modules'));
      rmSync(c, { recursive: true, force: true });
    }
  }
  const b = median(times['BASE'] ?? []);
  const h = median(times['HEAD'] ?? []);
  const mb = (side: string): number => Math.floor((size[side] ?? 0) / 1024);
  console.log(
    `${pm}: without satteri ${String(b)} ms (${String(mb('BASE'))} MB) | with ${String(h)} ms (${String(mb('HEAD'))} MB) | +${String(h - b)} ms`,
  );
}
