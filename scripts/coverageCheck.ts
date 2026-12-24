/**
 * Second half of `mise run test:coverage`: checks `coverage/lcov.info` that `bun test --coverage` wrote.
 *
 * `bun test` only counts files that some test imported, so a source file that no test loads would
 * silently drop out of the numbers. This script lists every file under src/, bin/ and the workspace
 * packages (packages/: each one's src/, and the JSX parts of the design system) that has runtime code
 * (type-only files are skipped) and fails when one of them is missing from the report. It also prints
 * the totals and, on GitHub Actions, writes them to the job summary.
 *
 * It also checks the per-file minimum itself: `bun test` (bunfig.toml `coverageThreshold`) let a
 * file below it pass (seen with Bun 1.5.0), so the rule is enforced here from lcov.info.
 */
import { appendFile } from 'node:fs/promises';

const MIN = 0.9;
const LCOV = 'coverage/lcov.info';

type FileStats = { lines: number; linesHit: number; fns: number; fnsHit: number };

function parseLcov(text: string): Map<string, FileStats> {
  const files = new Map<string, FileStats>();
  let current: FileStats | undefined;
  for (const line of text.split('\n')) {
    const [tag = '', value = ''] = line.split(':', 2);
    if (tag === 'SF') {
      current = { lines: 0, linesHit: 0, fns: 0, fnsHit: 0 };
      files.set(value, current);
    } else if (current !== undefined) {
      const n = Number(value);
      if (tag === 'LF') current.lines = n;
      else if (tag === 'LH') current.linesHit = n;
      else if (tag === 'FNF') current.fns = n;
      else if (tag === 'FNH') current.fnsHit = n;
    }
  }
  return files;
}

/** True when the file compiles to nothing (only types and type imports). */
async function typeOnly(path: string, code: string): Promise<boolean> {
  const loader = path.endsWith('.tsx') ? 'tsx' : path.endsWith('.js') ? 'js' : 'ts';
  const js = await new Bun.Transpiler({ loader }).transform(code);
  return js.trim() === '';
}

/**
 * Shipped code that `bun test` cannot count.
 *
 * - bin/cli.js is the Node entry of the npm package: it only finds bun and re-runs src/cli.ts, and
 *   runs under Node in tests/install.ts (`mise run test:install`). Its logic lives in
 *   bin/locateBun.js and what that uses, which are counted.
 * - The design system, the icons, the charts, the map, the Markdown parts, the PDF viewer, the viewer for 3D models, the code viewer, the Office viewers, the street map and the diagram editor are written once and bundled for React, Preact and
 *   hono/jsx (packages/ui/pack.ts, packages/icons/pack.ts, packages/charts/pack.ts, packages/maps/pack.ts, packages/markdown/pack.ts, packages/pdf/pack.ts, packages/model/pack.ts, packages/code/pack.ts, packages/office/pack.ts, packages/street-map/pack.ts, packages/diagram/pack.ts). What differs per framework is in these few
 *   lines of names. The tests of the packed packages (packages/ui/tests/pack.test.ts and
 *   jsx.test.ts, packages/icons/tests/icons.test.ts, packages/charts/tests/pack.test.ts, packages/maps/tests/pack.test.ts, packages/markdown/tests/pack.test.ts, packages/pdf/tests/browser.test.ts, packages/model/tests/browser.test.ts, packages/code/tests/pack.test.ts, packages/office/tests/browser.test.ts, packages/street-map/tests/browser.test.ts, packages/diagram/tests/browser.test.ts) bundle them and run the result for each
 *   framework, in Chrome or in another process, where the coverage does not look.
 * - packages/addon-a11y/src/index.ts is one line that passes on `runAxe` (src/run.ts, counted).
 */
const NOT_COUNTED = new Set([
  'bin/cli.js',
  'packages/addon-a11y/src/index.ts',
  'packages/charts/src/runtime.hono.ts',
  'packages/charts/src/runtime.preact.ts',
  'packages/charts/src/runtime.react.ts',
  'packages/pdf/src/runtime.hono.ts',
  'packages/pdf/src/runtime.preact.ts',
  'packages/pdf/src/runtime.react.ts',
  'packages/model/src/runtime.hono.ts',
  'packages/model/src/runtime.preact.ts',
  'packages/model/src/runtime.react.ts',
  'packages/code/src/runtime.hono.ts',
  'packages/code/src/runtime.preact.ts',
  'packages/code/src/runtime.react.ts',
  'packages/office/src/runtime.hono.ts',
  'packages/office/src/runtime.preact.ts',
  'packages/office/src/runtime.react.ts',
  'packages/street-map/src/runtime.hono.ts',
  'packages/street-map/src/runtime.preact.ts',
  'packages/street-map/src/runtime.react.ts',
  'packages/diagram/src/runtime.hono.ts',
  'packages/diagram/src/runtime.preact.ts',
  'packages/diagram/src/runtime.react.ts',
  'packages/icons/src/runtime.hono.ts',
  'packages/icons/src/runtime.preact.ts',
  'packages/icons/src/runtime.react.ts',
  'packages/maps/src/runtime.hono.ts',
  'packages/maps/src/runtime.preact.ts',
  'packages/maps/src/runtime.react.ts',
  'packages/markdown/src/runtime.hono.ts',
  'packages/markdown/src/runtime.preact.ts',
  'packages/markdown/src/runtime.react.ts',
  'packages/ui/jsx/iconNames.library.ts',
  'packages/ui/jsx/runtime.hono.ts',
  'packages/ui/jsx/runtime.preact.ts',
  'packages/ui/jsx/runtime.react.ts',
]);

async function sourceFiles(): Promise<string[]> {
  const scans = [
    'src/**/*.{ts,tsx}',
    'bin/**/*.js',
    'packages/*/src/**/*.{ts,tsx,js}',
    'packages/ui/jsx/**/*.{ts,tsx}',
    'packages/ui/drag/**/*.ts',
    'packages/ui/draw/**/*.ts',
    'packages/ui/page/**/*.ts',
    'packages/ui/picture/**/*.ts',
  ].map((p) => Array.fromAsync(new Bun.Glob(p).scan('.')));
  const found = await Promise.all(scans);
  const paths = found
    .flat()
    .map((p) => p.replaceAll('\\', '/'))
    // (*.d.ts gives the types of a .svelte file, and nothing imports it at run time)
    .filter((p) => !NOT_COUNTED.has(p) && !p.endsWith('.d.ts'));
  const runtime = await Promise.all(
    paths.map(async (p) => ((await typeOnly(p, await Bun.file(p).text())) ? [] : [p])),
  );
  const out = runtime.flat();
  // Running from the wrong directory would find nothing and pass: treat that as an error.
  if (out.length === 0) throw new Error('no source files found; run from the repository root');
  return out.toSorted();
}

const pct = (hit: number, total: number): number => (total === 0 ? 1 : hit / total);
const fmt = (ratio: number): string => `${(ratio * 100).toFixed(2)}%`;

const report = parseLcov(await Bun.file(LCOV).text());
const sources = await sourceFiles();
const missing = sources.filter((f) => !report.has(f));
const counted = sources.flatMap((f) => {
  const stats = report.get(f);
  return stats === undefined ? [] : [stats];
});
const low = sources.flatMap((f) => {
  const s = report.get(f);
  if (s === undefined) return [];
  const l = pct(s.linesHit, s.lines);
  const fn = pct(s.fnsHit, s.fns);
  return l < MIN || fn < MIN ? [`- ${f}: lines ${fmt(l)}, functions ${fmt(fn)}`] : [];
});
const sum = (key: keyof FileStats): number => counted.reduce((n, s) => n + s[key], 0);
const lines = pct(sum('linesHit'), sum('lines'));
const fns = pct(sum('fnsHit'), sum('fns'));

const summary = [
  `### Coverage (src/, bin/ and packages/, ${String(sources.length)} files)`,
  '',
  '| | covered | minimum |',
  '| --- | --- | --- |',
  `| lines | ${fmt(lines)} | ${fmt(MIN)} per file |`,
  `| functions | ${fmt(fns)} | ${fmt(MIN)} per file |`,
  '',
  ...(missing.length > 0
    ? ['**Not loaded by any test (counted as 0%):**', '', ...missing.map((f) => `- ${f}`)]
    : []),
  ...(low.length > 0 ? ['', `**Below ${fmt(MIN)}:**`, '', ...low] : []),
].join('\n');

process.stdout.write(`${summary}\n`);
const stepSummary = process.env['GITHUB_STEP_SUMMARY'];
if (stepSummary !== undefined && stepSummary !== '') await appendFile(stepSummary, `${summary}\n`);

if (missing.length > 0 || low.length > 0 || lines < MIN || fns < MIN) process.exitCode = 1;
