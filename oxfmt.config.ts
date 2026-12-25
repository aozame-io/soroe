/**
 * 整形の設定（`mise run fmt`）。決まりは npm の @aozame/dev-tools（ほかのリポジトリと共通）。ここにはこのリポジトリだけのことを書く。
 */
import shared from '@aozame/dev-tools/oxfmt';

export default {
  ...shared,
  ignorePatterns: [
    // bun lint が書き直す一覧（形が oxfmt と少し違う）
    'oxlint-suppressions.json',
    '**/node_modules',
    '**/catalog-static',
    '**/coverage',
    'e2e/.hmr',
    'e2e/.compose',
    'e2e/.out',
    'test-results',
    'playwright-report',
    // msw の生成物（npx msw init）。手で直さない
    '**/mockServiceWorker.js',
    // 外から写したスキル（yomiyasu）。上流のまま置く
    '.claude/skills',
    // docgen の試験が読むパッケージの型定義（外のパッケージが出す .d.ts の書き方のまま置く）
    'tests/fixtures/docgen-package',
    // Storybook の出力と突き合わせる部品（いろいろな書き方のまま置く）
    'tests/fixtures/storybook-docgen/svelte',
    'tests/fixtures/storybook-docgen/lit',
  ],
};
