// usage: bun report.ts <results-dir> <out.md> <fixture...>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, outFile, ...fixtures] = process.argv.slice(2);
if (!dir || !outFile) throw new Error('usage: report.ts <results-dir> <out.md> <fixture...>');
const j = (f: string) =>
  existsSync(join(dir, f)) ? JSON.parse(readFileSync(join(dir, f), 'utf8')) : undefined;
const env = j('aot-env.json') ?? {};
type T = { median_ms?: number; peak_rss_mb?: number; error?: string };
const ms = (t?: T) => (t === undefined ? '-' : t.error ? 'fails' : `${t.median_ms} ms`);
const forms = [
  'src',
  'npm-shim',
  'bundle',
  'bundle-minify',
  'compile',
  'compile-bytecode',
  'aot',
  'aot-trim',
];
const label: Record<string, string> = {
  src: 'bun src/cli.ts (today, bunx)',
  'npm-shim': 'node bin/cli.js (today, npm/pnpm)',
  bundle: 'bundled JS (bun build)',
  'bundle-minify': 'bundled + minified JS',
  compile: 'bun build --compile',
  'compile-bytecode': 'bun build --compile --bytecode',
  aot: 'bun compile (--aot)',
  'aot-trim': 'bun compile --trim',
};
const lines = [
  '# Bun AOT forms of the soroe CLI',
  '',
  `soroe ${String(env.wcRef ?? '').slice(0, 12)}, bun ${env.bun ?? '?'}, ${env.cpu ?? ''} (${env.cores ?? '?'} cores). Medians.`,
  '',
];
for (const fx of fixtures) {
  const a = j(`${fx}.aot.json`);
  if (!a) continue;
  lines.push(
    `## ${fx}`,
    '',
    '| CLI form | exe | --help | index | build | build RSS | dev: first story | HMR | same output |',
    '|---|---|---|---|---|---|---|---|---|',
  );
  for (const f of forms) {
    const r = a[f];
    if (!r) continue;
    const d = j(`${fx}.aot-dev-${f}.json`);
    if (r.error) {
      lines.push(`| ${label[f]} | | ${r.error} | | | | | | |`);
      continue;
    }
    lines.push(
      `| ${label[f]} | ${r.exe_mb ? `${r.exe_mb} MB` : '-'} | ${ms(r.help)} | ${ms(r.index)} | ${ms(r.build)} | ${r.build?.peak_rss_mb ?? '-'} MB | ${d?.first_story_ms ? `${d.first_story_ms} ms` : d ? 'fails' : '-'} | ${d?.hmr_ms === undefined ? '-' : `${d.hmr_ms} ms`} | ${r.same_output ? 'yes' : 'NO'} |`,
    );
  }
  lines.push('');
}
lines.push(
  'Known "fails" (2026-12, soroe 0.0.2, bun 1.5.0):',
  '',
  "- `bun build --compile` (with or without --bytecode): the executable can't resolve `@soroe/soroe` from the project's soroe.config.ts (loaded from disk at run time). `bun compile` (--aot) can.",
  '- dev with any compiled form: `soroe dev` starts itself again as `bun --config=<generated bunfig> …` (Bun.serve reads plugins only from bunfig), and a compiled executable takes no bun runtime flags.',
  '',
);
writeFileSync(outFile, lines.join('\n'));
console.log(`▶ wrote ${outFile}`);
