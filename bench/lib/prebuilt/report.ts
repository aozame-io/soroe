// Writes PREBUILT.md from the prebuilt.sh results.
// usage: bun report.ts <results-dir> <out.md> <fixture...>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, outFile, ...fixtures] = process.argv.slice(2);
if (!dir || !outFile) throw new Error('usage: report.ts <results-dir> <out.md> <fixture...>');
const read = (f: string) =>
  existsSync(join(dir, f)) ? JSON.parse(readFileSync(join(dir, f), 'utf8')) : undefined;
const ms = (v: number | undefined) => (v === undefined ? '-' : `${Math.round(v)} ms`);
const s = (v: number | undefined) => (v === undefined ? '-' : `${(v / 1000).toFixed(2)} s`);
const diff = (a?: number, b?: number) =>
  a && b ? `${b < a ? '' : '+'}${Math.round(((b - a) / a) * 100)}%` : '-';
let md = `# Prebuilt JS vs .ts sources, running on Bun\n\nSame soroe commit packed twice: as today (src/*.ts) and with src transpiled per file to dist/*.js (bench/lib/prebuilt/make.ts). Medians. js vs ts in parentheses.\n`;
const ts = read('ci-ts/ci.json');
const js = read('ci-js/ci.json');
if (ts && js) {
  md += `\n## In a user's project (ci.sh: React example, ${ts.runs} runs)\n\ntarball: ts ${(ts.tarballBytes / 1e3).toFixed(0)} KB, js ${(js.tarballBytes / 1e3).toFixed(0)} KB\n\n| PM | form | cold install | warm install | --version | build |\n|---|---|---|---|---|---|\n`;
  for (const pm of Object.keys(ts.results).filter((k) => k !== 'test')) {
    const a = ts.results[pm];
    const b = js.results[pm];
    md += `| ${pm} | ts | ${s(a.coldInstallMs)} | ${s(a.warmInstallMs)} | ${ms(a.versionMs)} | ${ms(a.buildMs)} |\n`;
    md += `| ${pm} | js | ${s(b.coldInstallMs)} (${diff(a.coldInstallMs, b.coldInstallMs)}) | ${s(b.warmInstallMs)} (${diff(a.warmInstallMs, b.warmInstallMs)}) | ${ms(b.versionMs)} (${diff(a.versionMs, b.versionMs)}) | ${ms(b.buildMs)} (${diff(a.buildMs, b.buildMs)}) |\n`;
  }
  md += `\n\`soroe test\`: ts ${s(ts.results.test.ms)}, js ${s(js.results.test.ms)}\n`;
}
for (const fx of fixtures) {
  const a = read(`${fx}.prebuilt-ts.json`);
  const b = read(`${fx}.prebuilt-js.json`);
  if (!a || !b) continue;
  const da = read(`${fx}.prebuilt-dev-ts.json`);
  const db = read(`${fx}.prebuilt-dev-js.json`);
  const first = (d: { first_story_ms?: number; start_ms?: number } | undefined) =>
    d?.first_story_ms ?? d?.start_ms;
  md += `\n## ${fx} (bun <cli> …)\n\n| form | --help | index | build | dev: first story | entries |\n|---|---|---|---|---|---|\n`;
  md += `| ts | ${ms(a.help.median_ms)} | ${ms(a.index.median_ms)} | ${ms(a.build.median_ms)} | ${ms(first(da))} | ${a.entries} |\n`;
  md += `| js | ${ms(b.help.median_ms)} (${diff(a.help.median_ms, b.help.median_ms)}) | ${ms(b.index.median_ms)} (${diff(a.index.median_ms, b.index.median_ms)}) | ${ms(b.build.median_ms)} (${diff(a.build.median_ms, b.build.median_ms)}) | ${ms(first(db))} (${diff(first(da), first(db))}) | ${b.entries}${a.index_hash === b.index_hash ? ' (same index.json)' : ' (index.json DIFFERS)'} |\n`;
}
writeFileSync(outFile, md);
console.log(md);
