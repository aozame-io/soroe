// Interleaved build timing: soroe vs Storybook default vs Storybook match (same features: docgen on,
// manifests off) vs Storybook lean (no docgen/manifests) vs `storybook build --test`. Pick with VARIANTS="wc sb_match".
// Every run is cold for every tool (build output + node_modules/.cache + .vite removed), rounds are interleaved
// (wc, sb, sb-lean, sb-test, wc, ...) so drift on a shared machine hits all tools alike.
// usage: bun build-ab.ts <fixture-dir> <runs> <out.json>
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [fx, runsArg, outFile] = process.argv.slice(2);
if (!fx || !outFile) throw new Error('usage: build-ab.ts <fixture-dir> <runs> <out.json>');
const runs = Number(runsArg ?? 5);
const env = { ...process.env, STORYBOOK_DISABLE_TELEMETRY: '1', CI: '1' };
const sb = (...a: string[]) => [
  'node',
  'node_modules/storybook/dist/bin/dispatcher.js',
  'build',
  '-o',
  'sb-static',
  '--quiet',
  ...a,
];
const variants: Record<string, string[]> = {
  wc: ['bun', 'node_modules/soroe/src/cli.ts', 'build'],
  sb: sb(),
  sb_lean: sb('-c', '.storybook-lean'),
  sb_match: sb('-c', '.storybook-match'), // same features as soroe (config.ts match)
  sb_test: sb('--test'),
};
const only = (process.env.VARIANTS ?? Object.keys(variants).join(' ')).split(/\s+/);
const clean = () => {
  for (const p of ['catalog-static', 'sb-static', 'node_modules/.cache', 'node_modules/.vite'])
    rmSync(join(fx, p), { recursive: true, force: true });
};
const times: Record<string, number[]> = Object.fromEntries(only.map((k) => [k, []]));
for (let i = 0; i < runs + 1; i++) {
  for (const k of only) {
    clean();
    const t = performance.now();
    const p = Bun.spawnSync(variants[k], { cwd: fx, env, stdout: 'pipe', stderr: 'pipe' });
    const ms = performance.now() - t;
    if (p.exitCode !== 0) throw new Error(`${k} failed:\n${p.stderr.toString().slice(-2000)}`);
    if (i > 0) times[k].push(ms); // round 0 = warm-up (OS file cache, Bun/Node compile caches)
  }
}
const med = (a: number[]) => {
  const s = a.toSorted((x, y) => x - y);
  return Math.round(s[Math.floor(s.length / 2)]);
};
const out = Object.fromEntries(
  Object.entries(times).map(([k, v]) => [
    k,
    {
      median_ms: med(v),
      min_ms: Math.round(Math.min(...v)),
      max_ms: Math.round(Math.max(...v)),
      runs: v.map(Math.round),
    },
  ]),
);
writeFileSync(outFile, `${JSON.stringify(out, null, 2)}\n`);
console.log(
  fx.split('/').at(-1),
  Object.entries(out)
    .map(([k, v]) => `${k} ${v.median_ms}ms`)
    .join(' | '),
);
