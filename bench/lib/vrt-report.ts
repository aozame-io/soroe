// vrt.jsonl → VRT.md: median times per tool and phase, false positives, what the change caught.
// usage: bun vrt-report.ts <results-dir>
const dir = process.argv[2];
if (!dir) throw new Error('usage: vrt-report.ts <results-dir>');
type Row = {
  tool: string;
  phase: string;
  run: number | string;
  s: number;
  failed: number;
  shots: number;
};
const rows: Row[] = (await Bun.file(`${dir}/vrt.jsonl`).text())
  .split('\n')
  .filter(Boolean)
  .map((l) => JSON.parse(l) as Row);
const env = (await Bun.file(`${dir}/env.json`).exists())
  ? await Bun.file(`${dir}/env.json`).json()
  : {};
const median = (xs: number[]): number => {
  const s = xs.toSorted((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length === 0 ? Number.NaN : s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
const sbBuild = median(
  rows.filter((r) => r.tool === 'sb-build' && !String(r.run).includes('change')).map((r) => r.s),
);
const tools = [...new Set(rows.map((r) => r.tool))].filter((t) => t !== 'sb-build');
const needsBuild = (t: string) => ['sb-test-runner', 'playwright', 'lost-pixel'].includes(t);
const NAMES: Record<string, string> = {
  'sb-test-runner': 'Storybook test-runner + jest-image-snapshot',
  playwright: 'Playwright Test toHaveScreenshot (over the Storybook build)',
  vitest: 'Storybook addon-vitest + Vitest toMatchScreenshot',
  'lost-pixel': 'Lost Pixel (OSS mode)',
};
const name = (t: string) =>
  NAMES[t] ?? (t.startsWith('wc-') ? `soroe \`test --visual\` (${t.slice(3)})` : t);
const f = (n: number) => (Number.isNaN(n) ? '–' : n.toFixed(1));
const lines = [
  '# Visual regression tests: soroe vs Playwright-based tools',
  '',
  `${env.date ?? ''} · ${env.cpu ?? ''} (${env.cores ?? '?'} cores) · ${env.os ?? ''} · bun ${env.bun ?? ''} · node ${env.node ?? ''} · ${env.chrome ?? ''}`,
  `Storybook ${env.storybook ?? ''} · test-runner ${env.testRunner ?? ''} · jest-image-snapshot ${env.jestImageSnapshot ?? ''} · Playwright ${env.playwright ?? ''} · Vitest ${env.vitest ?? ''} · Lost Pixel ${env.lostPixel ?? ''} · soroe ${env.wc ?? ''} (tabs: ${env.wcWorkers ?? 'default'})`,
  '',
  `Same React catalog (45 stories, 15 play functions, msw). Median of ${env.runs ?? '?'} runs, seconds, wall clock.`,
  `"+ build" adds the Storybook static build those tools test (${f(sbBuild)} s); soroe's own build is inside its time, Vitest compiles on the fly.`,
  '',
  '| tool | create baselines | compare (no change) | + build | false failures (compare) | change caught (shots failed) |',
  '| --- | ---: | ---: | ---: | ---: | --- |',
];
for (const t of tools) {
  const of = (phase: string) => rows.filter((r) => r.tool === t && r.phase === phase);
  const compare = median(of('compare').map((r) => r.s));
  const total = needsBuild(t) ? compare + sbBuild : compare;
  const fp = of('compare').map((r) => r.failed);
  const caught = of('change').map((r) => `${r.failed}/${r.shots}`);
  lines.push(
    `| ${name(t)} | ${f(median(of('create').map((r) => r.s)))} | ${f(compare)} | ${f(total)} | ${fp.join(', ')} | ${caught.join(', ')} |`,
  );
}
lines.push('', "Raw rows: vrt.jsonl · logs/ has every run's output.", '');
await Bun.write(`${dir}/VRT.md`, lines.join('\n'));
console.log(lines.join('\n'));
