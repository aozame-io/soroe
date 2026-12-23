/** 開発レポートが見るリポジトリと、数え方の決まり。数え方の説明は scripts/devReport/README.md。 */

export const REPO = 'aozame-io/soroe';
/** 時刻を書くときの UTC からのずれ（時間）。日本時間 */
export const TZ = 9;
/** 検査のワークフロー */
export const CI = 'ci.yml';
/** ダウンロード数を足す npm のパッケージ */
export const NPM = '@soroe/soroe';
/** 人がマージすると決めている PR のラベル（docs/RELEASE.md） */
export const HUMAN_MERGE_LABEL = 'release';
/** 読む PR の上限（新しい方から） */
export const MAX_PRS = 5000;

export const PRODUCT = '製品コード';
export const TESTS = 'テスト・計測';
export const GENERATED = '生成物・取り込み';
export const OTHER = 'その他';

/** ファイルの分け方。上から順に当てて、最初に当たった種類にする。counted が false の種類は、PR の重さに数えない */
export const CATEGORIES: readonly {
  name: string;
  counted: boolean;
  patterns: readonly RegExp[];
}[] = [
  {
    name: GENERATED,
    counted: false,
    patterns: [
      /(?:^|\/)[^/]+\.(?:lock|lockb|snap)$/u,
      /(?:^|\/)package-lock\.json$/u,
      /\.min\.js$/u,
      /__snapshots__\//u,
      /(?:^|\/)vendor\//u,
      /^\.claude\/skills\//u,
    ],
  },
  { name: '訳', counted: false, patterns: [/^docs\/(?:ja|zh)\//u] },
  { name: 'ドキュメント', counted: true, patterns: [/^(?:docs|site)\//u, /^[^/]+\.mdx?$/u] },
  {
    name: TESTS,
    counted: true,
    patterns: [/^(?:tests|e2e|bench)\//u, /(?:^|\/)__tests__\//u, /\.(?:test|spec)\.[a-z]+$/u],
  },
  { name: PRODUCT, counted: true, patterns: [/^(?:src|packages|bin)\//u] },
];

/** PR の重さの境目。大は行かファイルのどちらかが越えたとき、小は両方が下のとき */
export const WEIGHT = { largeLines: 1000, largeFiles: 30, smallLines: 200, smallFiles: 5 };

/** コミットの Co-authored-by で、AI と見る名前 */
export const AI_AUTHOR = /claude|copilot|cursor|codex|devin|gemini|aider|chatgpt|openhands|jules/iu;
