# Soroe ドキュメント

このドキュメントは Web サイトでも読めます: <https://aozame-io.github.io/soroe/ja/>。
[英語](../README.md)と[簡体字中国語](../zh/README.md)でも読めます。

Soroe は、UI コンポーネントを単体で作り、ドキュメントにし、テストするための、Bun ネイティブのワークショップです。
Component Story Format のファイルを読むので、Storybook 向けに書いたストーリーがほぼそのまま動きます。

## はじめに

- [Soroe とは](./get-started/index.md)
- [インストール](./get-started/install.md)
- [新着情報](./whats-new.md): 0.1.0-alpha.9 で 0.1.0-alpha.8 から増えた機能と、その入れ方
- [ストーリーとは](./get-started/whats-a-story.md)
- [ストーリーを見る](./get-started/browse-stories.md)
- [実際に動く例](./examples.md)
- [ギャラリー](./gallery.md)
- [フレームワーク](./get-started/frameworks/index.md): [React](./get-started/frameworks/react.md)、
  [Preact](./get-started/frameworks/preact.md)、[Vue](./get-started/frameworks/vue.md)、
  [Svelte](./get-started/frameworks/svelte.md)、[Lit](./get-started/frameworks/lit.md)、
  [Angular](./get-started/frameworks/angular.md)、
  [hono/jsx](./get-started/frameworks/hono.md)、[HTML と Web Components](./get-started/frameworks/html.md)、
  [Next.js](./get-started/frameworks/nextjs.md)、[Nuxt](./get-started/frameworks/nuxt.md)、
  [SvelteKit](./get-started/frameworks/sveltekit.md)、[Astro](./get-started/frameworks/astro.md)、
  [React Router](./get-started/frameworks/react-router.md)、
  [TanStack Router と TanStack Start](./get-started/frameworks/tanstack-react.md)

## ストーリーを書く

- [ストーリーの書き方](./writing-stories/index.md)
- [Args](./writing-stories/args.md)
- [Parameters](./writing-stories/parameters.md)
- [デコレーター](./writing-stories/decorators.md)
- [play 関数](./writing-stories/play-function.md)
- [ローダー](./writing-stories/loaders.md)
- [タグ](./writing-stories/tags.md)
- [コンポーネントの名前と階層](./writing-stories/naming-components-and-hierarchy.md)
- [複数のコンポーネントのストーリー](./writing-stories/stories-for-multiple-components.md)
- [データとモジュールのモック](./writing-stories/mocking-data-and-modules/index.md):
  [ネットワークリクエスト](./writing-stories/mocking-data-and-modules/mocking-network-requests.md)、
  [モジュール](./writing-stories/mocking-data-and-modules/mocking-modules.md)、
  [プロバイダー](./writing-stories/mocking-data-and-modules/mocking-providers.md)
- [画面を組み立てる（Compose screens）](./writing-stories/compose-screens.md)
- [CSF Factories](./writing-stories/csf-factories.md)
- [TypeScript](./writing-stories/typescript.md)

## ドキュメントを書く

- [概要](./writing-docs/index.md)
- [Autodocs](./writing-docs/autodocs.md)
- [MDX](./writing-docs/mdx.md)
- [Markdown のページ](./writing-docs/markdown.md)
- [Doc blocks](./writing-docs/doc-blocks.md)
- [コードパネル](./writing-docs/code-panel.md)
- [画面遷移図](./writing-docs/screen-flows.md)
- [スライド](./writing-docs/slides.md)

## テスト

- [UI のテスト方法](./writing-tests/index.md)
- [インタラクションテスト](./writing-tests/interaction-testing.md)
- [アクセシビリティテスト](./writing-tests/accessibility-testing.md)
- [ビジュアルテスト](./writing-tests/visual-testing.md)
- [Baseline の確認](./writing-tests/baseline.md)
- [テストカバレッジ](./writing-tests/test-coverage.md)
- [CI でのテスト](./writing-tests/in-ci.md)
- [Vitest と bun test](./writing-tests/integrations/vitest.md)
- [単体テストでストーリーを使う](./writing-tests/integrations/stories-in-unit-tests.md)
- [E2E テストでストーリーを使う](./writing-tests/integrations/stories-in-end-to-end-tests.md)

## 共有

- [概要](./sharing/index.md)
- [公開](./sharing/publish.md)
- [埋め込み](./sharing/embed.md)
- [ほかの場所に貼ったリンク](./sharing/links.md)
- [コンポジション](./sharing/composition.md)
- [変更前後の比較](./sharing/compare.md)

## AI

- [マニフェスト](./ai/manifests.md)
- [エージェント向けツール](./ai/tools.md)
- [エージェントスキル](./ai/skills.md)
- [MCP サーバー](./ai/mcp.md)

## 基本機能

- [概要](./essentials/index.md)
- [アクション](./essentials/actions.md)
- [Backgrounds](./essentials/backgrounds.md)
- [カラーピッカー](./essentials/color-picker.md)
- [コントロール](./essentials/controls.md)
- [Highlight](./essentials/highlight.md)
- [Measure と Outline](./essentials/measure-and-outline.md)
- [Themes](./essentials/themes.md)
- [ツールバーと globals](./essentials/toolbars-and-globals.md)
- [ビューポート](./essentials/viewport.md)

## 設定

- [概要](./configure/index.md)
- [スタイルと CSS](./configure/styling-and-css.md)
- [画像・フォント・アセット](./configure/images-and-assets.md)
- [環境変数](./configure/environment-variables.md)
- [Vite を使うプロジェクト](./configure/vite.md)
- [ストーリーのレイアウトと描画](./configure/story-layout.md)
- [サイドバーと URL](./configure/sidebar-and-urls.md)
- [機能と動作](./configure/features-and-behavior.md)
- [テーマ](./configure/theming.md)
- [ESLint プラグイン](./configure/integration/eslint-plugin.md)

## アドオン

- [アドオンを使う](./addons/index.md)
- 同梱のアドオン: [ロケール](./addons/bundled/i18n.md)、[疑似状態](./addons/bundled/pseudo-states.md)、
  [DevTools](./addons/bundled/devtools.md)、[書き込み](./addons/bundled/draw.md)、
  [ピン留めメモ](./addons/bundled/pin-notes.md)、[書き出し](./addons/bundled/export.md)、
  [リンク](./addons/bundled/links.md)、[デザイン](./addons/bundled/design.md)、
  [タグバッジ](./addons/bundled/tag-badges.md)、[ダークモード](./addons/bundled/dark-mode.md)、
  [React Router](./addons/bundled/react-router.md)、
  [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md)、[react-i18next](./addons/bundled/react-i18next.md)、
  [RTL](./addons/bundled/rtl.md)
- [アドオンを書く](./addons/writing-addons.md)
- [アドオンの種類](./addons/addon-types.md)
- [アドオン API](./addons/addons-api.md)
- [プリセットを書く](./addons/writing-presets.md)
- [Storybook のアドオン（互換モード）](./addons/storybook-addons.md)

## API リファレンス

- [概要とエントリーポイント](./api/index.md)
- [メイン設定](./api/main-config.md)
- [プレビュー](./api/preview.md)
- [CSF](./api/csf.md)
- [Parameters](./api/parameters.md)
- [ArgTypes](./api/arg-types.md)
- [CLI](./api/cli.md)
- [ポータブルストーリー](./api/portable-stories.md)
- [レンダラー](./api/renderer.md)

## 図

- [図のエディター](./diagram.md)
- [図のアプリ](./diagram-app.md)

## Najimu（旧 Soroe UI）

Soroe の画面から生まれたコンポーネントは、自分のアプリでも使えるライブラリになっています。Soroe UI という名前でしたが、今は [Najimu](https://aozame-io.github.io/najimu/ja/) という名前で、リポジトリもガイドもパッケージも独立しています。

## その他

- [Storybook から移行する](./migration.md)
- [よくある質問](./faq.md)

## コントリビューター向け

次のページは日本語で書かれています。

- [PLAN.md](../PLAN.md): 設計の判断
- [STORYBOOK-PARITY.md](../STORYBOOK-PARITY.md): Storybook との機能ごとの比較
- [ACCESSIBILITY.md](../ACCESSIBILITY.md): Soroe 自身の画面が WCAG 2.2 AA をどう満たしているかを、達成基準ごとにまとめた記録
- [RELEASE.md](../RELEASE.md): npm にバージョンを公開する手順
- [MERGE.md](../MERGE.md): PR を main に入れてよい条件
- [TEST-QUALITY.md](../TEST-QUALITY.md): テストがバグを見つけられるかを、わざとコードを壊して確かめた記録
- [AI-AGENTS.md](../AI-AGENTS.md): Storybook や似たツールが AI エージェント向けに用意している機能の調査
- [_translations.md](../_translations.md): 日本語と中国語のページを最新に保つ方法

ページのコードサンプルはすべて、型チェック・ビルド・実行をしています（`mise run docs:check` と、Chrome で動かす
`mise run test:docs`）。サンプルは [`_fixture/`](../_fixture/README.md) の小さなプロジェクトを土台にしています。
書き方の決まりは `scripts/docsSnippets.ts` を見てください。`images/` の画面写真は、`mise run docs:screenshots` で
例のカタログから撮っています。

<!-- translated from: 139f5df8d861 -->
