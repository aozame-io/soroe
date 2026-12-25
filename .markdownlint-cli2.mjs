/**
 * Markdown と MDX の検査（`mise run lint:md`）。Bun の lint は Markdown を読まないので markdownlint で見る。
 *
 * 見るのは書き間違いと壊れ（切れたリンク・見出しの段飛ばし・言語の無いコードブロック・行き先の無い参照など）。
 * 共通の決まりは npm の @aozame/dev-tools（ほかのリポジトリと共通）。ここにはこのリポジトリだけのことを書く。
 */
import shared from '@aozame/dev-tools/markdownlint';

export default {
  globs: ['**/*.{md,mdx}'],
  // node_modules・ビルドの出力など
  gitignore: true,
  // 外から写したスキル（yomiyasu）。上流のまま置く
  ignores: ['.claude/skills/**'],
  customRules: ['@aozame/dev-tools/markdown-links'],
  config: {
    ...shared,
    // MDX からのフォルダーへのリンクは、配信先の URL なので見ない
    'relative-links': { folder_urls_in: ['.mdx'] },
    // PR のひな形は `##` から、MDX のページは import から始まる
    'first-line-heading': false,
    // front matter の title はサイドバーに出す名前。本文の `#` と両方書いてよい
    'single-title': { front_matter_title: '' },
    // 見出しでない太字だけの行（「**0.0.2 より後に追加**」のような注記）を使う
    'no-emphasis-as-heading': false,
  },
  overrides: [
    {
      filter: ['**/*.mdx'],
      combine: 'merge',
      // MDX のコメント `{/* … */}` の `*` を強調の書き間違いと取り違える
      config: { 'no-space-in-emphasis': false },
    },
  ],
};
