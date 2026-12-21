// usage: WC_OLD=<checkout> WC_DIR=<checkout> bun ab.ts <fixture> <runs>
// Interleaved build A(old) / B(new); prints medians.
import { basename, join } from 'node:path';

import { forceLink, median, needEnv } from '../lib/common';

const [fx, n] = process.argv.slice(2);
if (!fx || !n) throw new Error('usage: ab.ts <fixture> <runs>');
const sides = { old: needEnv('WC_OLD'), new: needEnv('WC_DIR') };
const times: Record<string, number[]> = { old: [], new: [] };
const link = join(fx, 'node_modules/soroe');
for (let i = 0; i < Number(n); i++) {
  for (const v of ['old', 'new'] as const) {
    forceLink(sides[v], link);
    const s = performance.now();
    const p = Bun.spawnSync(['bun', 'node_modules/soroe/src/cli.ts', 'build'], {
      cwd: fx,
      stdio: ['ignore', 'ignore', 'ignore'],
    });
    if (p.exitCode !== 0) console.log('FAIL');
    times[v]?.push(Math.round(performance.now() - s));
  }
}
forceLink(sides.new, link);
const a = times['old'] ?? [];
const b = times['new'] ?? [];
console.log(
  `${basename(fx)}: old median ${String(median(a))} ms [${a.join(' ')}]  new median ${String(median(b))} ms [${b.join(' ')}]`,
);
