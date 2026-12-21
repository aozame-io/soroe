/**
 * Second half of `mise run test:coverage`: checks `coverage/lcov.info` that `bun test --coverage` wrote.
 *
 * `bun test` only counts files that some test imported, so a source file that no test loads would
 * silently drop out of the numbers. This script lists every file under src/ that has runtime code
 * (type-only files are skipped) and fails when one of them is missing from the report. It also prints
 * the totals and, on GitHub Actions, writes them to the job summary.
 *
 * The per-file thresholds themselves are enforced by `bun test` (bunfig.toml `coverageThreshold`).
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
  const loader = path.endsWith('.tsx') ? 'tsx' : 'ts';
  const js = await new Bun.Transpiler({ loader }).transform(code);
  return js.trim() === '';
}

async function sourceFiles(): Promise<string[]> {
  const out: string[] = [];
  for await (const path of new Bun.Glob('src/**/*.{ts,tsx}').scan('.')) {
    const normalized = path.replaceAll('\\', '/');
    // oxlint-disable-next-line no-await-in-loop -- 数十ファイルを順に読むだけなので並べる必要がない
    if (!(await typeOnly(normalized, await Bun.file(normalized).text()))) out.push(normalized);
  }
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
const sum = (key: keyof FileStats): number => counted.reduce((n, s) => n + s[key], 0);
const lines = pct(sum('linesHit'), sum('lines'));
const fns = pct(sum('fnsHit'), sum('fns'));

const summary = [
  `### Coverage (src/, ${String(sources.length)} files)`,
  '',
  '| | covered | minimum |',
  '| --- | --- | --- |',
  `| lines | ${fmt(lines)} | ${fmt(MIN)} per file |`,
  `| functions | ${fmt(fns)} | ${fmt(MIN)} per file |`,
  '',
  ...(missing.length > 0
    ? ['**Not loaded by any test (counted as 0%):**', '', ...missing.map((f) => `- ${f}`)]
    : []),
].join('\n');

console.log(summary);
const stepSummary = process.env['GITHUB_STEP_SUMMARY'];
if (stepSummary !== undefined && stepSummary !== '') await appendFile(stepSummary, `${summary}\n`);

if (missing.length > 0 || lines < MIN || fns < MIN) process.exitCode = 1;
