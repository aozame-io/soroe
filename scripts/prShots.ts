/**
 * PR の画面写真（変更前と変更後）を、1 枚の HTML にまとめる。撮るのは CI（.github/workflows/review-shots.yml）で、
 * できた HTML は zip にしない成果物として上げ、PR のコメントから開く。写真はリポジトリにもブランチにも置かない。
 *
 *   bun scripts/prShots.ts page <写真の置き場> <出す .html>   1 枚の HTML を書く
 *   bun scripts/prShots.ts comment <写真の置き場> [URL]       PR のコメントの文を GITHUB_OUTPUT に出す
 *                                                            （body: リンクだけの文、inline: 写真を中に並べる文）
 *
 * どの画面を撮るかは、PR の本文に書く（scripts/prShotsRecipe.ts）。写真の置き場は scripts/prShotsTake.ts が作る。
 */
import { appendFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { escapeHtml } from '../src/request/escapeHtml';
import { REPORT_BASE_CSS } from '../src/request/reportStyle';
import type { Shot } from './prShotsRecipe';

/** コメントの先頭に置く印。CI はこれで自分のコメントを見つけて書き換える */
export const MARKER = '<!-- soroe-review-shots -->';
/** 撮った結果。`before`・`after` は置き場からのファイルの名前（撮れなかったら無い） */
export type ShotResult = Shot & {
  before?: string;
  after?: string;
  videoBefore?: string;
  videoAfter?: string;
  note?: string;
};
export type Taken = { title: string; url: string; results: ShotResult[] };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const PAGE_CSS = `${REPORT_BASE_CSS}
.lead{margin:0 0 24px;color:var(--soroe-text-muted)}
.card{margin:0 0 16px;padding:16px;border:1px solid var(--soroe-border);border-radius:var(--soroe-radius-m);background:var(--soroe-surface)}
.card h2{margin:0;font-size:14px}
.card small{font-weight:normal;color:var(--soroe-text-muted);font-family:var(--soroe-font-mono);font-size:12px}
.note{margin:8px 0 0;color:var(--soroe-warning)}
.pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(20rem,1fr));gap:16px;margin-top:12px}
figure{margin:0;min-width:0}
figcaption{margin:0 0 4px;font-size:12px;color:var(--soroe-text-muted)}
img,video{display:block;max-width:100%;border:1px solid var(--soroe-border);border-radius:var(--soroe-radius-s)}
video{margin-top:8px}
.none{padding:24px;border:1px dashed var(--soroe-border);border-radius:var(--soroe-radius-s);color:var(--soroe-text-muted)}
`;

const base64 = async (path: string): Promise<string> =>
  Buffer.from(await Bun.file(path).arrayBuffer()).toString('base64');

async function figure(
  dir: string,
  caption: string,
  file: string | undefined,
  video: string | undefined,
): Promise<string> {
  if (file === undefined)
    return `<figure><figcaption>${caption}</figcaption><div class="none">撮れませんでした</div></figure>`;
  const moving =
    video === undefined
      ? ''
      : `<video controls muted src="data:video/webm;base64,${await base64(join(dir, video))}" aria-label="${caption}（動画）"></video>`;
  return `<figure><figcaption>${caption}</figcaption><img src="data:image/png;base64,${await base64(join(dir, file))}" alt="${caption}">${moving}</figure>`;
}

/** 写真を埋めた 1 枚の HTML。外の CSS・JS・画像を読まない（成果物としてブラウザーで開けるのは、そういう HTML だけ） */
export async function pageHtml(dir: string, { title, url, results }: Taken): Promise<string> {
  const cards = await Promise.all(
    results.map(async (r) => {
      const where = `${r.catalog}${r.path} · ${String(r.width)}×${String(r.height)}${r.dark ? ' · dark' : ''}`;
      const note = r.note === undefined ? '' : `<p class="note">${escapeHtml(r.note)}</p>`;
      const [before, after] = await Promise.all([
        figure(dir, '変更前（base）', r.before, r.videoBefore),
        figure(dir, '変更後（この PR）', r.after, r.videoAfter),
      ]);
      return `<section class="card"><h2>${escapeHtml(r.name)} <small>${escapeHtml(where)}</small></h2>
${note}<div class="pair">${before}${after}</div></section>`;
    }),
  );
  return `<!doctype html>
<html lang="ja">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title><style>${PAGE_CSS}</style></head>
<body><h1>${escapeHtml(title)}</h1>
<p class="lead">CI が、base とこの PR の両方でカタログをビルドして撮った画面です。<a href="${escapeHtml(url)}">PR を開く</a></p>
${cards.join('\n')}
</body>
</html>
`;
}

/** Markdown の表のセル: 縦線・改行・HTML・メンションを効かせない */
const cell = (s: string): string =>
  s
    .replaceAll('|', String.raw`\|`)
    .replaceAll('\n', ' ')
    .replaceAll('<', '&lt;')
    .replaceAll('@', '@\u200B');

function state(r: ShotResult): string {
  if (r.after === undefined) return r.before === undefined ? '撮れなかった' : '変更前だけ';
  return r.before === undefined ? '変更後だけ' : '前後とも';
}

const where = (r: ShotResult): string =>
  `\`${cell(r.catalog + r.path)}\`${r.steps.length > 0 ? `（操作 ${String(r.steps.length)} つのあと）` : ''}`;

const HEAD = [MARKER, '### 📸 画面写真（変更前と変更後）', ''];
const FOOT =
  'CI が base とこの PR の両方をビルドして撮りました。撮る画面は、PR の本文の `soroe-shots` で決めます。';

/** PR のコメントの文（リンクだけ）。`url` はブラウザーで開けるページ（上げられなかったときは無い） */
export function commentBody({ results }: Pick<Taken, 'results'>, url?: string): string {
  const link =
    url === undefined || url === ''
      ? 'ページは上げられませんでした。ジョブのログを見てください。'
      : `**[画面写真を開く](${url})**（zip を落とさずにブラウザーで開けます。GitHub へのログインが要り、30 日で消えます）`;
  return [
    ...HEAD,
    link,
    '',
    '| 画面 | 場所 | 撮れたもの |',
    '| --- | --- | --- |',
    ...results.map(
      (r) =>
        `| ${cell(r.name)} | ${where(r)} | ${state(r)}${r.note === undefined ? '' : `（${cell(r.note)}）`} |`,
    ),
    '',
    FOOT,
    '',
  ].join('\n');
}

/** 撮ったファイルの名前。`gh pr comment --attach` に、この順で渡す（写真が先、動画が後） */
export function attachments({ results }: Pick<Taken, 'results'>): string[] {
  const names = (pick: (r: ShotResult) => (string | undefined)[]): string[] =>
    results.flatMap((r) => pick(r).filter((name) => name !== undefined));
  return [...names((r) => [r.before, r.after]), ...names((r) => [r.videoBefore, r.videoAfter])];
}

const picture = (file: string | undefined, word: string, r: ShotResult): string =>
  file === undefined ? '撮れなかった' : `![${cell(r.name)}（${word}）](./${file})`;

/**
 * 写真を中に並べるコメントの文。`./before-1.png` の形の参照は、`gh pr comment --attach` が上げた先の URL に書き換える。
 * 動画は文の中から参照しない（参照の無い添付は、gh が文の最後に足す。順は `attachments` のとおり）。
 */
export function inlineBody({ results }: Pick<Taken, 'results'>, url?: string): string {
  const videos = results.flatMap((r) => [
    ...(r.videoBefore === undefined ? [] : [`${r.name}（変更前）`]),
    ...(r.videoAfter === undefined ? [] : [`${r.name}（変更後）`]),
  ]);
  return [
    ...HEAD,
    ...results.flatMap((r) => [
      `**${cell(r.name)}** ${where(r)}${r.note === undefined ? '' : `（${cell(r.note)}）`}`,
      '',
      '| 変更前（base） | 変更後（この PR） |',
      '| --- | --- |',
      `| ${picture(r.before, '変更前', r)} | ${picture(r.after, '変更後', r)} |`,
      '',
    ]),
    FOOT,
    ...(url === undefined || url === ''
      ? []
      : ['', `同じものを [1 枚のページ](${url})でも開けます。`]),
    ...(videos.length === 0
      ? []
      : ['', `**動画**（下に、この順で並びます）: ${videos.map((v) => cell(v)).join('、')}`]),
    '',
  ].join('\n');
}

function isTaken(v: unknown): v is Taken {
  return isRecord(v) && typeof v['title'] === 'string' && Array.isArray(v['results']);
}

/** コマンドの中身。終了コードを返す（`output` は GITHUB_OUTPUT のファイル。無ければ標準出力に出す） */
export async function main(
  [command, dirArg, extra]: readonly string[],
  output = process.env['GITHUB_OUTPUT'],
): Promise<number> {
  if (
    (command !== 'page' && command !== 'comment') ||
    dirArg === undefined ||
    (command === 'page' && extra === undefined)
  ) {
    console.error(
      '使い方: bun scripts/prShots.ts page <写真の置き場> <出す .html> | comment <写真の置き場> [URL]',
    );
    return 2;
  }
  const dir = resolve(dirArg);
  const taken: unknown = await Bun.file(join(dir, 'shots.json')).json();
  if (!isTaken(taken)) {
    console.error(`${join(dir, 'shots.json')} の形が違う`);
    return 1;
  }
  if (command === 'page') {
    await Bun.write(resolve(extra ?? ''), await pageHtml(dir, taken));
    return 0;
  }
  const body = commentBody(taken, extra);
  if (output === undefined || output === '') {
    console.log(body);
    return 0;
  }
  // 文の中に出てこない区切りにする（出てくると、そこで値が切れる）
  const end = `END_${crypto.randomUUID()}`;
  const files = attachments(taken).join(' ');
  await appendFile(
    output,
    `body<<${end}\n${body}\n${end}\ninline<<${end}\n${inlineBody(taken, extra)}\n${end}\nfiles=${files}\n`,
  );
  return 0;
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
