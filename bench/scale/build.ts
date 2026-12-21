// usage: bun build.ts <fixture> [runs]  -> cold soroe builds (no catalog-static, cache dir or MDX tmp), prints ms + peak RSS
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [fx, n = '3'] = process.argv.slice(2);
if (!fx) throw new Error('usage: build.ts <fixture> [runs]');
for (let i = 0; i < Number(n); i++) {
  for (const p of [
    join(fx, 'catalog-static'),
    join(fx, 'node_modules/.cache'),
    join(tmpdir(), 'soroe-mdx'),
  ])
    rmSync(p, { recursive: true, force: true });
  const t = performance.now();
  const p = Bun.spawnSync(['bun', 'node_modules/soroe/src/cli.ts', 'build'], {
    cwd: fx,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  if (p.exitCode !== 0) {
    console.log(p.stderr.toString().slice(-2000));
    process.exit(1);
  }
  console.log(
    `${String(Math.round(performance.now() - t))} ms, rss ${String(Math.round(Number(p.resourceUsage.maxRSS) / 1048576))} MB`,
  );
}
