/**
 * CSS の検査（`mise run lint:css`）。Bun の lint は CSS を読まないので Stylelint で見る。
 * どの CSS にも効く決まりは npm の @aozame/dev-tools（ほかのリポジトリと共通）。ここにはこのリポジトリだけのことを書く。
 */
import { join } from 'node:path';

import shared from '@aozame/dev-tools/stylelint';
import tokenRules from '@aozame/dev-tools/token-rules';
import type { Config } from 'stylelint';

export default {
  ...shared,
  // Soroe の画面のデザインシステムの決まり（下の overrides で効かせる）
  plugins: tokenRules({
    namespace: 'soroe',
    prefix: '--soroe-',
    source: '--soroe-base-',
    tokens: join(import.meta.dir, 'packages/ui/src/tokens/purpose.css'),
    decidedIn: 'packages/ui/src/tokens/',
    // 利用者が「ここは Docs の見た目を当てない」と書くクラス。Storybook と同じ名前で、ハッシュを付けられない
    globals: [':global(.sb-unstyled *)'],
    // 画面の部品の決まり
    url: 'packages/ui-catalog/dom/docs/Rules.mdx',
    use: {
      color: '--soroe-* の色のトークン',
      fontSize: '--soroe-text-*',
      font: '--soroe-text-*・--soroe-weight-*・--soroe-font',
      fontWeight: '--soroe-weight-*',
      fontFamily: '--soroe-font・--soroe-font-mono',
      space: '--soroe-space-*',
      radius: '--soroe-radius-*',
      shadow: '--soroe-shadow-*',
      layer: '--soroe-layer-*',
      motion: '--soroe-motion-*',
    },
  }),
  // ビルドしたもの（.gitignore と同じ）は見ない
  ignoreFiles: [
    '**/node_modules/**',
    '**/catalog-static/**',
    'coverage/**',
    'site/.vitepress/{cache,dist}/**',
    // mise run docs:check と pack:ui の出力（git にも入れない）
    'docs/.snippets/**',
    'dist/**',
  ],
  overrides: [
    {
      // Soroe 自身の画面。値はトークンで、スタイルは CSS Modules で書く（決まりは packages/ui-catalog/dom/docs/Rules.mdx）。
      // 例（examples/）と利用者のプロジェクトには効かせない
      files: [
        'packages/{ui,ui-catalog,charts,maps,markdown,pdf,model,office,street-map,diagram,addon-baseline,addon-compose,addon-flow,addon-slides}/**/*.css',
        'src/**/*.css',
      ],
      rules: {
        'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['global'] }],
        'soroe/token-values': true,
        'soroe/known-tokens': true,
        'soroe/modules-only': true,
      },
    },
    {
      // UI ライブラリは、右から左に書く言葉（アラビア語など）のアプリでも使われる。Soroe の画面には、その言葉が無い
      files: [
        'packages/{ui,ui-catalog,charts,maps,markdown,pdf,model,office,street-map,diagram}/**/*.css',
      ],
      rules: { 'soroe/both-directions': true },
    },
    {
      // ページの土台だけの、ふつうの CSS。トークンの読み込み・リセットと、Storybook と同じ名前（sb-*・id）だけを書く
      files: ['src/client/manager/styles.css', 'src/client/preview/styles.css'],
      rules: { 'soroe/modules-only': null },
    },
    {
      // トークンそのもの。値を書いてよいのはここだけ
      files: ['packages/ui/src/tokens.css', 'packages/ui/src/tokens/*.css'],
      rules: {
        'soroe/token-values': null,
        'soroe/known-tokens': null,
        'soroe/modules-only': null,
      },
    },
    {
      // provider: 端末の設定に合わせるときの、ダークのトークン。purpose.css と同じ行（試験で比べる）。
      // look: 部品 1 つの大きさと色。中で使うトークンを置き換えて効かせる
      files: ['packages/ui/jsx/lib/provider.module.css', 'packages/ui/src/look.module.css'],
      rules: { 'soroe/token-values': null, 'soroe/known-tokens': null },
    },
    {
      // Tailwind CSS v4 の入口。Tailwind の書き方（`@import 'tailwindcss'`・`@theme` など）を通す
      files: ['examples/tailwind/**/*.css', 'tests/fixtures/vite-project/**/*.css'],
      rules: {
        'import-notation': 'string',
        'at-rule-no-unknown': [
          true,
          {
            ignoreAtRules: [
              'theme',
              'source',
              'utility',
              'variant',
              'custom-variant',
              'apply',
              'reference',
              'plugin',
              'config',
            ],
          },
        ],
      },
    },
  ],
} satisfies Config;
