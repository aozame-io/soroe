/**
 * CSS の検査（`mise run lint:css`）。Bun の lint は CSS を読まないので Stylelint で見る。
 *
 * - standard: 書き間違い・使われなくなった書き方・表記の揺れ
 * - recess-order: プロパティの並び（位置 → 箱 → 文字 → 見た目）を揃え、差分を読みやすくする
 */
import type { Config } from 'stylelint';

export default {
  extends: ['stylelint-config-standard', 'stylelint-config-recess-order'],
  // ビルドしたもの（.gitignore と同じ）は見ない
  ignoreFiles: ['**/node_modules/**', '**/catalog-static/**', 'coverage/**'],
  reportNeedlessDisables: true,
  reportInvalidScopeDisables: true,
  reportDescriptionlessDisables: true,
  rules: {
    // 画面の部品は `wc-` 始まりのケバブケース（BEM 風の `--` / `__` も許す）。例の部品は `acme-` 始まり
    'selector-class-pattern': [
      '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:(?:__|--)[a-z0-9]+(?:-[a-z0-9]+)*)*$',
      { message: (selector: string) => `クラス名はケバブケースにする: ${selector}` },
    ],
  },
} satisfies Config;
