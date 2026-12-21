// Static build time, peak memory and output size for both tools on one fixture.
// usage: bun bench-build.ts <fixture-dir> <runs> <out.json>
import { readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [fx, runsArg, outFile] = process.argv.slice(2);
if (!fx || !outFile) throw new Error('usage: bench-build.ts <fixture-dir> <runs> <out.json>');
const runs = Number(runsArg ?? 5);
const env = { ...process.env, STORYBOOK_DISABLE_TELEMETRY: '1', CI: '1' };
const SB = [
  'node',
  'node_modules/storybook/dist/bin/dispatcher.js',
  'build',
  '-o',
  'sb-static',
  '--quiet',
];
const WC = ['bun', 'node_modules/soroe/src/cli.ts', 'build'];
const rm = (...ps: string[]) => {
  for (const p of ps) rmSync(join(fx, p), { recursive: true, force: true });
};

function once(cmd: string[]) {
  const t = performance.now();
  const p = Bun.spawnSync(cmd, { cwd: fx, env, stdout: 'pipe', stderr: 'pipe' });
  const ms = performance.now() - t;
  if (p.exitCode !== 0)
    throw new Error(`${cmd.join(' ')} failed:\n${p.stderr.toString().slice(-3000)}`);
  return { ms, rssMB: Number(p.resourceUsage?.maxRSS ?? 0) / 1024 / 1024 };
}
function series(prep: () => void, cmd: string[]) {
  const rs = Array.from({ length: runs }, () => (prep(), once(cmd)));
  const ms = rs.map((r) => r.ms).toSorted((a, b) => a - b);
  return {
    runs,
    median_ms: Math.round(ms[Math.floor(runs / 2)]),
    min_ms: Math.round(ms[0]),
    max_ms: Math.round(ms.at(-1)),
    peak_rss_mb: Math.round(Math.max(...rs.map((r) => r.rssMB))),
  };
}
function size(dir: string) {
  let files = 0,
    bytes = 0,
    gzip = 0;
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) {
        walk(p);
        continue;
      }
      files++;
      bytes += statSync(p).size;
      if (/\.(m?js|css|html|json)$/.test(e.name))
        gzip += Bun.gzipSync(new Uint8Array(require('node:fs').readFileSync(p)), {
          level: 9,
        }).length;
    }
  };
  walk(join(fx, dir));
  return { files, kb: Math.round(bytes / 1024), gzip_kb: Math.round(gzip / 1024) };
}

// TOOLS=wc skips Storybook (fixtures it has no renderer for, e.g. hono/jsx)
const withSb = (process.env.TOOLS ?? 'wc sb').split(/\s+/).includes('sb');
const out: Record<string, unknown> & {
  wc: { build: ReturnType<typeof series>; output: object };
  sb_cold?: ReturnType<typeof series>;
  sb_warm?: ReturnType<typeof series>;
} = {
  // soroe keeps no build cache it reuses; its cache dir only holds generated entries. Cold = removed too.
  wc: { build: series(() => rm('catalog-static', 'node_modules/.cache'), WC), output: {} },
};
if (withSb) {
  out.sb_cold = series(() => rm('sb-static', 'node_modules/.cache', 'node_modules/.vite'), SB);
  out.sb_warm = series(() => rm('sb-static'), SB);
}
out.wc.output = size('catalog-static');
if (withSb) out.sb_output = size('sb-static');
writeFileSync(outFile, `${JSON.stringify(out, null, 2)}\n`);
console.log(
  `  build  wc ${out.wc.build.median_ms} ms${
    out.sb_cold ? ` | sb cold ${out.sb_cold.median_ms} ms, warm ${out.sb_warm!.median_ms} ms` : ''
  }`,
);
