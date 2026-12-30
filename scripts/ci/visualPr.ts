/**
 * PR の見た目の差分（`mise run test:visual:base` の visual-report/）を、PR から 1 クリックで見られる形にする（CI の stories ジョブ）。
 *
 *   bun scripts/ci/visualPr.ts html <レポートの置き場> <出す .html>
 *     例ごとのレポートを 1 つの HTML にまとめ、画像を中に埋める。`actions/upload-artifact` の `archive: false` で
 *     上げると、zip を落とさずにブラウザーで開ける（開けるのは、外の CSS・JS・画像を読まない 1 ファイルだけ）
 *   bun scripts/ci/visualPr.ts comment <レポートの置き場> [レポートの URL]
 *     PR に付けるコメントの文を、GITHUB_OUTPUT の `body` に書く（手元では標準出力に出す）。書くのは CI の visual-comment ジョブ
 */
import { appendFile, mkdtemp, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import type { VisualResult } from '../../src/server/visual/visual';
import { countByStatus, writeReport } from '../../src/server/visual/visualReport';
import { isRecord } from '../../src/shared/guards';

/** PR のコメントを探す印。同じ PR には 1 つだけ付け、push のたびに書き換える */
export const MARKER = '<!-- soroe-visual-report -->';

/** 埋める画像の合計の上限（バイト）。超えたぶんのストーリーは、画像なしで載せる */
export const IMAGE_BUDGET = 24 * 1024 * 1024;

/** コメントの表に載せる行の上限。全体が変わる PR でコメントを長くしない */
const COMMENT_ROWS = 30;

export type ExampleReport = { example: string; dir: string; results: VisualResult[] };

/** report.json の 1 件。同じ実行の `soroe test --visual` が書いたもの（writeReport）なので、要る所だけ確かめる */
function isResult(value: unknown): value is VisualResult {
  return (
    isRecord(value) &&
    typeof value['status'] === 'string' &&
    typeof value['label'] === 'string' &&
    isRecord(value['viewport']) &&
    isRecord(value['images'])
  );
}

/** <レポートの置き場>/<例>/report.json を読む。無い例（撮る前に落ちた）は載せない */
export async function readReports(reportDir: string): Promise<ExampleReport[]> {
  let found: string[];
  try {
    found = await Array.fromAsync(new Bun.Glob('*/report.json').scan({ cwd: reportDir }));
  } catch {
    // 置き場そのものが無い（どの例も撮る前に落ちた）
    return [];
  }
  return Promise.all(
    found.toSorted().map(async (file) => {
      const example = file.split('/')[0] ?? '';
      const json: unknown = await Bun.file(join(reportDir, file)).json();
      const all: unknown[] =
        isRecord(json) && Array.isArray(json['results']) ? json['results'] : [];
      return { example, dir: join(reportDir, example), results: all.filter(isResult) };
    }),
  );
}

/** 見る必要のあるもの（通ったもの以外）。ラベルの頭に例の名前を付ける */
export function needLook(reports: readonly ExampleReport[]): (VisualResult & { dir: string })[] {
  const look: (VisualResult & { dir: string })[] = [];
  reports.forEach(({ example, dir, results }) => {
    results.forEach((r) => {
      if (r.status !== 'passed') look.push({ ...r, label: `${example} › ${r.label}`, dir });
    });
  });
  return look;
}

type Images = VisualResult['images'];

/** 画像を data: の URL にする。上限を超えるストーリーは画像を外し、その旨を書く */
async function inlined(
  results: readonly (VisualResult & { dir: string })[],
  budget: number,
): Promise<VisualResult[]> {
  let left = budget;
  const out: VisualResult[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- 上限まで順に足す。並べると、どれを外すかが毎回変わる
  for (const { dir, ...r } of results) {
    const entries = Object.entries(r.images);
    const files = entries.map(([, path]) => Bun.file(join(dir, path)));
    // レポートは 1 枚を何か所かで使う（並べた図・拡大・スライダー）ので、そのぶんも数える
    const cost = files.reduce((sum, file) => sum + file.size, 0) * 3;
    if (cost > left) {
      const note = 'images left out to keep this file small: see the visual-report artifact (zip)';
      out.push({
        ...r,
        images: {},
        message: r.message === undefined ? note : `${r.message} (${note})`,
      });
      continue;
    }
    left -= cost;
    const images: Images = {};
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const bytes = await Promise.all(files.map((file) => file.bytes()));
    entries.forEach(([kind], index) => {
      const data = bytes[index];
      if (data !== undefined && (kind === 'baseline' || kind === 'actual' || kind === 'diff'))
        images[kind] = `data:image/png;base64,${data.toBase64()}`;
    });
    out.push({ ...r, images });
  }
  return out;
}

/** 例ごとのレポートを、画像を埋めた 1 つの HTML にする */
export async function writeSingleFile(
  reportDir: string,
  outFile: string,
  budget = IMAGE_BUDGET,
): Promise<void> {
  const reports = await readReports(reportDir);
  const passed = reports.flatMap(({ results }) => results.filter((r) => r.status === 'passed'));
  const results = [...(await inlined(needLook(reports), budget)), ...passed];
  const work = await mkdtemp(join(tmpdir(), 'soroe-visual-pr-'));
  try {
    const html = await Bun.file(await writeReport(work, results)).text();
    // 画像を別のタブで開くリンクは外す（data: の URL へは、ブラウザーがリンクで移らせない）
    await Bun.write(
      join(work, 'single.html'),
      html.replaceAll(/<a href="data:[^"]*">(?<img><img [^>]*>)<\/a>/gu, '$<img>'),
    );
    await rename(join(work, 'single.html'), outFile);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

/** Markdown の表のセル: 縦線・改行・HTML・メンションを効かせない */
const cell = (s: string): string =>
  s
    .replaceAll('|', String.raw`\|`)
    .replaceAll('\n', ' ')
    .replaceAll('<', '&lt;')
    .replaceAll('@', '@\u200B');

const STATUS_WORDS: Partial<Record<VisualResult['status'], string>> = {
  changed: '変わった',
  new: '新しい',
  missing: '基準が無い',
  error: '撮れなかった',
  obsolete: '無くなった',
};

/**
 * PR のコメントの文。差分が無いときは短い 1 行（前の push で付けたコメントを書き換えるため）。
 * `url` はブラウザーで開けるレポート（上げられなかったときは無い）。
 */
export function commentBody(reports: readonly ExampleReport[], url?: string): string {
  const look = needLook(reports);
  if (reports.length === 0)
    return `${MARKER}\n### 🖼️ 見た目の差分\n\n撮る前に止まりました。stories ジョブのログを見てください。\n`;
  if (look.length === 0)
    return `${MARKER}\n### 🖼️ 見た目の差分\n\nbase と比べて、見た目の変わったストーリーはありません。\n`;
  const counts = countByStatus(look);
  const tally = Object.entries(STATUS_WORDS)
    .flatMap(([status, word]) => {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- STATUS_WORDS のキーは VisualStatus
      const n = counts[status as VisualResult['status']];
      return n > 0 ? [`${word} ${String(n)}`] : [];
    })
    .join(' · ');
  const rows = look
    .slice(0, COMMENT_ROWS)
    .map(
      (r) =>
        `| ${STATUS_WORDS[r.status] ?? r.status} | ${cell(r.label)} | ${cell(r.message ?? '')} |`,
    );
  const more =
    look.length > COMMENT_ROWS ? [``, `ほか ${String(look.length - COMMENT_ROWS)} 件。`] : [];
  const link =
    url === undefined || url === ''
      ? 'レポートは上げられませんでした。表は stories ジョブのサマリーにもあります。'
      : `**[レポートを開く](${url})**（基準・今回・差分の画像。zip を落とさずにブラウザーで開けます。GitHub へのログインが要り、7 日で消えます）`;
  return [
    MARKER,
    '### 🖼️ 見た目の差分',
    '',
    `base と比べて: ${tally}`,
    '',
    link,
    '',
    '<details><summary>ストーリーの一覧</summary>',
    '',
    '| | ストーリー | 中身 |',
    '| --- | --- | --- |',
    ...rows,
    ...more,
    '',
    '</details>',
    '',
    '意図した変更なら、そのままで構いません（このチェックは PR を止めません）。',
    '',
  ].join('\n');
}

/** コマンドの中身。終了コードを返す（`output` は GITHUB_OUTPUT のファイル。無ければ標準出力に出す） */
export async function main(
  [command, reportArg, extra]: readonly string[],
  output = process.env['GITHUB_OUTPUT'],
): Promise<number> {
  if (
    (command !== 'html' && command !== 'comment') ||
    reportArg === undefined ||
    (command === 'html' && extra === undefined)
  ) {
    console.error(
      '使い方: bun scripts/ci/visualPr.ts html <レポートの置き場> <出す .html> | comment <レポートの置き場> [URL]',
    );
    return 2;
  }
  const reportDir = resolve(reportArg);
  if (command === 'html') {
    await writeSingleFile(reportDir, resolve(extra ?? ''));
    return 0;
  }
  const reports = await readReports(reportDir);
  const body = commentBody(reports, extra);
  if (output === undefined || output === '') {
    console.log(body);
    return 0;
  }
  // fresh: コメントのまだ無い PR にも付けるか。差分が無いと知らせるだけのコメントは、新しくは付けない
  const fresh = needLook(reports).length > 0 || reports.length === 0;
  // 文の中に出てこない区切りにする（出てくると、そこで値が切れる）
  const end = `END_${crypto.randomUUID()}`;
  await appendFile(output, `fresh=${String(fresh)}\nbody<<${end}\n${body}\n${end}\n`);
  return 0;
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
