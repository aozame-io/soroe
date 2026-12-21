/**
 * Turns the JSON files of one run into tables (RESULTS.md in the same folder).
 *
 * usage: bun report.ts <results-dir>
 */
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { readJson } from './common';
import { TOOLS } from './tools';

const [dir] = process.argv.slice(2);
if (dir === undefined) throw new Error('usage: bun report.ts <results-dir>');

type Json = Record<string, Record<string, number | number[] | string[]>>;
const load = (name: string): Json => {
  const file = path.join(dir, name);
  return existsSync(file) ? readJson<Json>(file) : {};
};
const build = load('build.json');
const dev = load('dev.json');
const verify = load('verify.json');
const install = load('install.json');
const metaFile = path.join(dir, 'meta.json');
const meta = existsSync(metaFile) ? readJson<Record<string, string>>(metaFile) : {};

const num = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined);
const sec = (ms: unknown): string =>
  num(ms) === undefined ? '—' : `${((num(ms) ?? 0) / 1000).toFixed(2)} s`;
const msf = (ms: unknown): string => (num(ms) === undefined ? '—' : `${String(num(ms))} ms`);
const mb = (b: unknown): string =>
  num(b) === undefined ? '—' : `${((num(b) ?? 0) / 1e6).toFixed(1)} MB`;
const ratio = (v: unknown, ref: unknown): string => {
  const a = num(v);
  const b = num(ref);
  return a === undefined || b === undefined || b === 0 ? '' : ` (×${(a / b).toFixed(1)})`;
};

const lines: string[] = [
  `# Results ${meta['label'] ?? ''}`,
  '',
  `- soroe: ${meta['soroe'] ?? '?'} / Bun ${meta['bun'] ?? '?'} / Node ${meta['node'] ?? '?'} / ${meta['cpus'] ?? '?'} CPUs / ${meta['date'] ?? ''}`,
  `- build: median of ${meta['rounds'] ?? '?'} cold rounds (tools take turns, one warm-up round not counted); dev: median of ${meta['runs'] ?? '?'} cold starts, HMR median of 3 saves each`,
  '- (×n) = time relative to soroe for the same framework',
  '',
];

for (const fw of ['react', 'vue'] as const) {
  const tools = TOOLS.filter((t) => t.framework === fw);
  const ref = tools.find((t) => t.name.startsWith('soroe'))?.name ?? '';
  const baseline = install[`baseline-${fw}`] ?? {};
  lines.push(
    `## ${fw === 'react' ? 'React' : 'Vue'}`,
    '',
    '| tool | rendered | build | output | dev: first story | HMR | npm install (cold) | bun install (cold) | + packages | + node_modules |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  );
  for (const t of tools) {
    const b = build[t.name] ?? {};
    const d = dev[t.name] ?? {};
    const v = verify[t.name] ?? {};
    const i = install[t.name] ?? {};
    const rendered =
      num(v['rendered']) === undefined ? '—' : `${String(v['rendered'])}/${String(v['total'])}`;
    const plusPkgs =
      num(i['packages']) === undefined
        ? '—'
        : String((num(i['packages']) ?? 0) - (num(baseline['packages']) ?? 0));
    const plusNm =
      num(i['node_modules_bytes']) === undefined
        ? '—'
        : mb((num(i['node_modules_bytes']) ?? 0) - (num(baseline['node_modules_bytes']) ?? 0));
    lines.push(
      `| ${t.name} | ${rendered} | ${sec(b['median_ms'])}${ratio(b['median_ms'], build[ref]?.['median_ms'])} | ${mb(b['output_bytes'])} | ${sec(d['first_story_ms'])}${ratio(d['first_story_ms'], dev[ref]?.['first_story_ms'])} | ${msf(d['hmr_ms'])} | ${sec(i['npm_cold_ms'])} | ${sec(i['bun_cold_ms'])} | ${plusPkgs} | ${plusNm} |`,
    );
  }
  lines.push(
    '',
    `Baseline (${fw === 'react' ? 'react + react-dom' : 'vue'} + msw only): npm ${sec(baseline['npm_cold_ms'])}, bun ${sec(baseline['bun_cold_ms'])}, ${String(baseline['packages'] ?? '—')} packages, ${mb(baseline['node_modules_bytes'])}.`,
    '',
  );
}

const failed = Object.entries(verify).filter(
  ([, v]) => Array.isArray(v['failed']) && v['failed'].length > 0,
);
if (failed.length > 0) {
  lines.push('## Stories that did not render', '');
  for (const [name, v] of failed)
    lines.push(`- ${name}: ${(Array.isArray(v['failed']) ? v['failed'] : []).join(', ')}`);
  lines.push('');
}
writeFileSync(path.join(dir, 'RESULTS.md'), lines.join('\n'));
console.log(`wrote ${path.join(dir, 'RESULTS.md')}`);
