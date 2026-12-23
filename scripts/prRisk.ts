/**
 * PR の変更ごとに「どれだけ念入りに見るか」の点（0〜1。1 が高い）を出す。付け方は .claude/skills/pr-review-notes。
 *
 *   bun scripts/prRisk.ts <項目を書いた .json> [比べる相手。既定は origin/main] [--json]
 *
 * `--json` を付けると、表の代わりに、レビューのページ（スキルの page.html）に入れる形で出す。
 *
 * 点 = 影響 ×（起きやすさ + 確かめの穴）÷ 2
 *   - 影響: 変えたファイルの場所で決まる（下の IMPACT。人は選ばない）
 *   - 起きやすさ・確かめの穴: 書く人が、決まった段から選ぶ（LIKELIHOOD・CHECKED）
 * 同じ変更に同じ段を選べば、だれが出しても同じ点になる。PR 全体の点は、項目の中で一番高い点。
 * どの項目にも入っていない変更ファイルは、「読んだだけ」の項目として最後に足す（書き忘れた変更を低く見せない）。
 */
import { isRecord } from '../src/guards';

/** 影響。上から順に見て、最初に合った行の点。壊れたときに困る人の広さで並べてある */
export const IMPACT: readonly (readonly [pattern: RegExp, score: number, who: string])[] = [
  [/^(?:tests|e2e|bench)\/|^packages\/[^/]+\/tests\/|\.test\.tsx?$/u, 0.1, '試験だけ'],
  [
    /^\.github\/workflows\/release|^scripts\/(?:release|publishManifest|vendor|declarations)|^(?:packages\/[^/]+\/)?package\.json$/u,
    1,
    'npm に出るもの・公開の手順',
  ],
  [/^src\/(?:dev|request)\//u, 1, 'dev サーバー（外から届く所）'],
  [
    /^src\/(?:frameworks|addons|angular|vite|compat|svelteCsf)\/|^src\/plugins\/|^packages\/addon-/u,
    0.4,
    '選んだ人だけが通る所（フレームワーク・アドオン）',
  ],
  [/^(?:src|bin|vendor)\/|^packages\/[^/]+\/(?:src|jsx|dom)\//u, 0.7, '使う人のだれもが通る所'],
  [/^bun\.lock$|^mise\.toml$|^\.github\//u, 0.4, '開発と CI の土台'],
  [/^(?:docs|site|examples)\/|^packages\/ui-catalog\//u, 0.2, '文書・サイト・例'],
  [/^scripts\//u, 0.2, '開発用のスクリプト'],
];

/** 表のどの行にも合わないファイルの影響 */
const OTHER_IMPACT = [0.2, 'そのほか'] as const;

/** 起きやすさ: 変更の大きさと性質 */
export const LIKELIHOOD = {
  trivial: [0.2, '数行。分岐が増えない'],
  local: [0.5, '1 つのモジュールの中のロジック'],
  wide: [0.8, '複数のモジュール、またはパス・OS・時間・解析・キャッシュ'],
} as const;

/** 確かめの穴: どこまで確かめたか */
export const CHECKED = {
  both: [0.1, '変更前と変更後を動かして比べた。試験もある'],
  test: [0.3, '自動の試験が通っている'],
  seen: [0.4, '手で 1 回動かした。試験は無い'],
  read: [0.7, '差分を読んだだけ'],
  none: [1, '確かめていない'],
} as const;

export type Item = {
  title: string;
  files: string[];
  likelihood: keyof typeof LIKELIHOOD;
  checked: keyof typeof CHECKED;
  /** レビューで見てほしいこと（1 文） */
  look?: string;
};

export type Scored = Item & { impact: number; who: string; score: number; band: string };

export function impactOf(file: string): readonly [score: number, who: string] {
  const hit = IMPACT.find(([pattern]) => pattern.test(file));
  return hit === undefined ? OTHER_IMPACT : [hit[1], hit[2]];
}

/** 0.5 以上は「高」、0.25 以上は「中」 */
export function band(score: number): string {
  return score >= 0.5 ? '🔴 高' : score >= 0.25 ? '🟡 中' : '🟢 低';
}

export function scoreItem(item: Item): Scored {
  let impact = 0;
  let who = 'ファイルなし';
  for (const file of item.files) {
    const [score, where] = impactOf(file);
    if (score > impact) [impact, who] = [score, where];
  }
  const raw = (impact * (LIKELIHOOD[item.likelihood][0] + CHECKED[item.checked][0])) / 2;
  const score = Math.round(raw * 100) / 100;
  return { ...item, impact, who, score, band: band(score) };
}

/** 項目に入っていない変更ファイルを 1 つの項目にまとめる（無ければ足さない） */
export function withLeftovers(items: readonly Item[], changed: readonly string[]): Item[] {
  const named = new Set(items.flatMap((item) => item.files));
  const left = changed.filter((file) => !named.has(file));
  if (left.length === 0) return [...items];
  return [
    ...items,
    {
      title: `どの項目にも入っていないファイル（${String(left.length)} 件）`,
      files: left,
      likelihood: 'local',
      checked: 'read',
      look: left.slice(0, 5).join('、') + (left.length > 5 ? ' ほか' : ''),
    },
  ];
}

const isItem = (value: unknown): value is Item =>
  isRecord(value) &&
  typeof value['title'] === 'string' &&
  Array.isArray(value['files']) &&
  value['files'].every((file) => typeof file === 'string') &&
  typeof value['likelihood'] === 'string' &&
  value['likelihood'] in LIKELIHOOD &&
  typeof value['checked'] === 'string' &&
  value['checked'] in CHECKED &&
  (value['look'] === undefined || typeof value['look'] === 'string');

/** .json の中身を確かめる。形が違えば、何が違うかを投げる */
export function parseItems(json: unknown): Item[] {
  if (!Array.isArray(json)) throw new Error('項目の配列を書く');
  return json.map((value, i) => {
    if (!isItem(value))
      throw new Error(
        `${String(i + 1)} 番目の項目: title・files と、likelihood（${Object.keys(LIKELIHOOD).join('・')}）、checked（${Object.keys(CHECKED).join('・')}）を書く`,
      );
    return value;
  });
}

const cell = (s: string): string => s.replaceAll('|', String.raw`\|`).replaceAll('\n', ' ');

/** PR に貼る Markdown。点の高い順 */
export function riskMarkdown(items: readonly Item[]): string {
  const scored = items.map(scoreItem).toSorted((a, b) => b.score - a.score);
  const top = scored[0];
  if (top === undefined) return '### 🎯 見る重さ\n\n項目がありません。\n';
  const rows = scored.map(
    (r) =>
      `| ${r.band} **${r.score.toFixed(2)}** | ${cell(r.title)} | ${r.impact.toFixed(1)} ${r.who} | ${LIKELIHOOD[r.likelihood][0].toFixed(1)} ${LIKELIHOOD[r.likelihood][1]} | ${CHECKED[r.checked][0].toFixed(1)} ${CHECKED[r.checked][1]} | ${cell(r.look ?? '')} |`,
  );
  return [
    `### 🎯 見る重さ: ${top.band} ${top.score.toFixed(2)}`,
    '',
    '0〜1 で、1 に近いほど念入りに見る所です。PR 全体の点は、一番高い項目の点です。',
    '',
    '| 点 | 変更 | 影響 | 起きやすさ | 確かめの穴 | 見てほしいこと |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
    '点 = 影響 ×（起きやすさ + 確かめの穴）÷ 2。影響はファイルの場所で決まります（付け方は .claude/skills/pr-review-notes）。',
    '',
  ].join('\n');
}

/** レビューのページに入れる形: 点の高い順。段は、点と目安の組にする */
export function riskJson(items: readonly Item[]): string {
  const rows = items
    .map(scoreItem)
    .toSorted((a, b) => b.score - a.score)
    .map((r) => ({
      title: r.title,
      score: r.score,
      impact: [r.impact, r.who],
      likelihood: LIKELIHOOD[r.likelihood],
      checked: CHECKED[r.checked],
      look: r.look ?? '',
    }));
  return JSON.stringify(rows, null, 2);
}

export async function main(args: readonly string[], cwd = process.cwd()): Promise<number> {
  const [file, base = 'origin/main'] = args.filter((arg) => arg !== '--json');
  if (file === undefined) {
    console.error(
      '使い方: bun scripts/prRisk.ts <項目を書いた .json> [比べる相手。既定は origin/main]',
    );
    return 2;
  }
  let items: Item[];
  try {
    items = parseItems(await Bun.file(file).json());
  } catch (error) {
    console.error(`${file}: ${error instanceof Error ? error.message : String(error)}`);
    return 2;
  }
  // base と分かれた所からの変更（PR に出る差分と同じ）
  const diff = await Bun.$`git diff --name-only ${`${base}...HEAD`}`.cwd(cwd).nothrow().quiet();
  if (diff.exitCode !== 0) {
    console.error(`${base} との差を取れない: ${diff.stderr.toString().trim()}`);
    return 2;
  }
  const changed = diff.stdout.toString().split('\n').filter(Boolean);
  const all = withLeftovers(items, changed);
  console.log(args.includes('--json') ? riskJson(all) : riskMarkdown(all));
  return 0;
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
