/** 数え方の決まり。説明は scripts/devReport/README.md の「数え方」。 */
import { CATEGORIES, GENERATED, OTHER, PRODUCT, TESTS, WEIGHT } from './config';

export type Kind = '機能' | '直し' | 'その他';
export type Weight = '小' | '中' | '大';

/** ファイルの置き場所から、種類を決める */
export function categoryOf(path: string): string {
  const found = CATEGORIES.find(({ patterns }) => patterns.some((pattern) => pattern.test(path)));
  return found?.name ?? OTHER;
}

/** 表に並べる順。製品コード・テスト・ドキュメント、足した種類、その他、生成物 */
export function categoryNames(): string[] {
  const names = CATEGORIES.map(({ name }) => name);
  const first = [PRODUCT, TESTS, 'ドキュメント'].filter((name) => names.includes(name));
  const rest = names.filter((name) => name !== GENERATED);
  return [...new Set([...first, ...rest, OTHER, GENERATED])];
}

/** PR の重さに数える種類か */
export function counted(category: string): boolean {
  return CATEGORIES.find(({ name }) => name === category)?.counted ?? true;
}

export function weightOf(files: number, lines: number): Weight {
  if (lines >= WEIGHT.largeLines || files >= WEIGHT.largeFiles) return '大';
  return lines < WEIGHT.smallLines && files <= WEIGHT.smallFiles ? '小' : '中';
}

/** 題名の先頭の絵文字（gitmoji）か、Conventional Commits の接頭辞（feat: や fix(ui): ） */
const VIEWPOINTS: readonly (readonly [emoji: string, prefix: string, name: string])[] = [
  ['✨', 'feat', '機能'],
  ['🐛', 'fix', '不具合の直し'],
  ['📝📚', 'docs', 'ドキュメント'],
  ['💄', 'style', '見た目・UI'],
  ['⚡', 'perf', '速さ'],
  ['✅', 'test', 'テスト'],
  ['🔧👷', 'ci|build|chore', '設定・CI'],
  ['♻🚚🔥', 'refactor', '整理'],
  ['🔖🚀', 'release', 'リリース'],
  ['🔒', 'security', 'セキュリティ'],
  ['♿', 'a11y', 'アクセシビリティ'],
  ['🌐', 'i18n', '多言語'],
  ['📊', 'metrics', '計測'],
  ['📦⬆', 'deps', '依存関係'],
];
const VIEWPOINT_TESTS = VIEWPOINTS.map(
  ([emoji, prefix, name]) =>
    [new RegExp(String.raw`^(?:[${emoji}]|(?:${prefix})(?:\([^)]*\))?!?:)`, 'iu'), name] as const,
);

/** 題名の先頭から、観点を決める */
export function viewpointOf(title: string): string {
  const head = title.trim();
  return VIEWPOINT_TESTS.find(([pattern]) => pattern.test(head))?.[1] ?? OTHER;
}

/** 機能・直し・その他。題名で決まらなければラベルを見る */
export function kindOf(title: string, labels: readonly string[]): Kind {
  const viewpoint = viewpointOf(title);
  if (viewpoint === '機能') return '機能';
  if (viewpoint === '不具合の直し') return '直し';
  if (viewpoint !== OTHER) return 'その他';
  if (labels.some((label) => /bug|fix/iu.test(label))) return '直し';
  return labels.some((label) => /feature|enhancement/iu.test(label)) ? '機能' : 'その他';
}

/** PR 本文の「変更内容 / Changes / What」の節にある、いちばん外側の箇条書きの数。無ければ 1 */
export function itemsOf(body: string): number {
  const lines = body.split(/\r?\n/u);
  const start = lines.findIndex((line) => /^#{1,6} .*(?:変更内容|Changes|What)/iu.test(line));
  if (start === -1) return 1;
  const level = /^#+/u.exec(lines[start] ?? '')?.[0].length ?? 1;
  const rest = lines.slice(start + 1);
  // 同じ深さか、もっと上の見出しで節が終わる
  const end = rest.findIndex((line) => {
    const heading = /^#+(?= )/u.exec(line)?.[0];
    return heading !== undefined && heading.length <= level;
  });
  const section = end === -1 ? rest : rest.slice(0, end);
  return Math.max(1, section.filter((line) => /^[-*] /u.test(line)).length);
}

/** p 分位（0〜1）。間は直線でつなぐ。空なら null */
export function quantile(values: readonly number[], p: number): number | null {
  const sorted = values.toSorted((a, b) => a - b);
  const index = (sorted.length - 1) * p;
  const low = sorted[Math.floor(index)];
  const high = sorted[Math.ceil(index)];
  if (low === undefined || high === undefined) return null;
  return low + (high - low) * (index - Math.floor(index));
}

export const median = (values: readonly number[]): number | null => quantile(values, 0.5);
export const sum = (values: readonly number[]): number => values.reduce((s, x) => s + x, 0);
export const round1 = (value: number | null): number | null =>
  value === null ? null : Math.round(value * 10) / 10;
/** 割合（%、小数 1 桁）。分母が 0 なら null */
export const percent = (part: number, whole: number): number | null =>
  whole === 0 ? null : round1((part / whole) * 100);
