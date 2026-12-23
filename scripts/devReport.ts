/**
 * 開発レポートを作る（`mise run report:dev`）。GitHub から PR・CI・リリースを読み、Soroe UI の部品の 1 枚の HTML
 * （report.html）と、まとめの数字（summary.json）を書き出す。数え方は scripts/devReport/README.md。
 *
 *   bun scripts/devReport.ts [--out <フォルダ>] [--clone <クローン>] [--cache <フォルダ>]
 *
 * サイトを出すワークフロー（.github/workflows/site.yml）が走らせて、/dev-report/ に置く。
 * GitHub は gh（gh api）で読む。gh が無ければ GITHUB_TOKEN か GH_TOKEN。
 */
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { collect } from './devReport/collect';
import { page } from './devReport/page';
import { summarize } from './devReport/summary';

const { values } = parseArgs({
  args: Bun.argv.slice(2),
  options: {
    out: { type: 'string', default: 'dev-report-out' },
    clone: { type: 'string' },
    cache: { type: 'string', default: '.dev-report-cache' },
  },
});

const out = resolve(values.out);
await mkdir(out, { recursive: true });
const data = await collect({ cache: resolve(values.cache), clone: values.clone });
const summary = summarize(data);
await Bun.write(join(out, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
await Bun.write(join(out, 'report.html'), await page(data, summary));
console.warn(`PR ${String(data.prs.length)} 本。書き出した先: ${join(out, 'report.html')}`);
