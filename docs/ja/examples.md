# 実際に動く例

[`examples/`](../../examples) フォルダから `soroe build` でビルドしたカタログです。コントロールパネルで args を
変え、インタラクションパネルで play 関数を実行し、生成されたドキュメントページも見てみてください。

## まずはショーケースから {#start-here-the-showcase}

**[ショーケースを開く](https://aozame-io.github.io/soroe/demo/showcase/)**。React で使える[アドオン](./addons/index.md)を有効にした、小さなコーヒー店のカタログです。
ストーリーごとに、何を試すとよいかが **Try this** パネルに出ます。

- いろいろな種類の[コントロール](./essentials/controls.md)、[アクション](./essentials/actions.md)、[ビューポート](./essentials/viewport.md)
- [ブランドのテーマ](./essentials/themes.md)、[ダークモード](./addons/bundled/dark-mode.md)、右から左に書く言語を含む [3 つの言語](./addons/bundled/react-i18next.md)
- 1 ステップずつ進められる[フォームのテスト](./writing-tests/interaction-testing.md)と、違反のあるストーリーも入れた[アクセシビリティ検査](./writing-tests/accessibility-testing.md)
- モックした[リクエスト](./writing-stories/mocking-data-and-modules/mocking-network-requests.md)、[モジュール](./writing-stories/mocking-data-and-modules/mocking-modules.md)、[ルート](./addons/bundled/react-router.md)
- [疑似状態](./addons/bundled/pseudo-states.md)、[デザイン](./addons/bundled/design.md)、[タグのバッジ](./addons/bundled/tag-badges.md)、[リンク](./addons/bundled/links.md)
- [DevTools 風のツール](./addons/bundled/devtools.md)。ポインターを重ねた要素のスタイル、動きを減らす設定、コンソール
- [MDX のページ](./writing-docs/mdx.md)と、[同じサイドバーに並ぶ](./sharing/composition.md) Vue と Svelte のカタログ
- [Baseline の確認](./writing-tests/baseline.md)、[画面フロー](./writing-docs/screen-flows.md)、定規と[カラーピッカー](./essentials/color-picker.md)、端末の枠、失敗するテスト
- [変更されたストーリーの一覧と、1 つずつの変更前後の比較](./sharing/compare.md)。ショーケースは、プルリクエストの確認用カタログと同じ形でビルドしています

**Guide / Everything to try** のページには、すべての機能と、それを試せるストーリーが並びます。開発サーバーでしか使えない機能も、このページにまとめています。

ソースは [`examples/showcase`](../../examples/showcase) にあります。ほぼコンポーネントとストーリーだけのカタログは、[シンプルな React 版](https://aozame-io.github.io/soroe/demo/react/)をご覧ください。

## Soroe UI {#soroe-ui}

**[Soroe UI を開く](https://aozame-io.github.io/soroe/demo/ui/)**: Soroe 自身の画面を作っているコンポーネントと、
Web アプリでよく使うコンポーネントを集めたカタログです。Preact・React・hono/jsx で使えます。トークン、
コンポーネントの一覧、キー操作のテスト、アクセシビリティの検査まで、1 つのデザインシステム全体を Soroe のカタログにした例で、
ライトとダークの両方で見られます。ソースは [`packages/ui`](../../packages/ui) にあります。

## 1 つのアプリを 7 つのレンダラーで {#one-app-seven-renderers}

どれも同じショップの管理画面で、10 個のコンポーネントと 45 個のストーリーがあります。フォームのテストは play 関数で書き、
リクエストを [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md) でモックしたページもあります。

| カタログ                                                        | ソース                                               | ガイド                                       |
| --------------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------- |
| [React](https://aozame-io.github.io/soroe/demo/react/)          | [`examples/apps/react`](../../examples/apps/react)   | [React](./get-started/frameworks/react.md)   |
| [Preact](https://aozame-io.github.io/soroe/demo/preact/)        | [`examples/apps/preact`](../../examples/apps/preact) | [Preact](./get-started/frameworks/preact.md) |
| [Vue](https://aozame-io.github.io/soroe/demo/vue/)              | [`examples/apps/vue`](../../examples/apps/vue)       | [Vue](./get-started/frameworks/vue.md)       |
| [Svelte](https://aozame-io.github.io/soroe/demo/svelte/)        | [`examples/apps/svelte`](../../examples/apps/svelte) | [Svelte](./get-started/frameworks/svelte.md) |
| [Lit](https://aozame-io.github.io/soroe/demo/lit/)              | [`examples/apps/lit`](../../examples/apps/lit)       | [Lit](./get-started/frameworks/lit.md)       |
| [hono/jsx](https://aozame-io.github.io/soroe/demo/hono/)        | [`examples/apps/hono`](../../examples/apps/hono)     | [hono/jsx](./get-started/frameworks/hono.md) |
| [プレーンな HTML](https://aozame-io.github.io/soroe/demo/html/) | [`examples/apps/html`](../../examples/apps/html)     | [HTML](./get-started/frameworks/html.md)     |

## フレームワークとスタイル {#frameworks-and-styling}

| カタログ                                                         | ソース                                           | ガイド                                             |
| ---------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------- |
| [Next.js](https://aozame-io.github.io/soroe/demo/nextjs/)        | [`examples/nextjs`](../../examples/nextjs)       | [Next.js](./get-started/frameworks/nextjs.md)      |
| [Nuxt](https://aozame-io.github.io/soroe/demo/nuxt/)             | [`examples/nuxt`](../../examples/nuxt)           | [Nuxt](./get-started/frameworks/nuxt.md)           |
| [SvelteKit](https://aozame-io.github.io/soroe/demo/sveltekit/)   | [`examples/sveltekit`](../../examples/sveltekit) | [SvelteKit](./get-started/frameworks/sveltekit.md) |
| [Astro](https://aozame-io.github.io/soroe/demo/astro/)           | [`examples/astro`](../../examples/astro)         | [Astro](./get-started/frameworks/astro.md)         |
| [Tailwind CSS](https://aozame-io.github.io/soroe/demo/tailwind/) | [`examples/tailwind`](../../examples/tailwind)   | [スタイルと CSS](./configure/styling-and-css.md)   |

## カタログの画面のテーマ {#themes-for-the-catalog-ui}

React の店の管理画面を 10 通りの見た目で用意しました。どのカタログも Soroe 自身の画面を[テーマ](./configure/theming.md)で変えています。
テーマの変数をすべて指定し、ロゴかタイトル、ファビコン、ドキュメントページの色も変えて、コンポーネントも同じ色で描いています。
変えているファイルは各カタログの Welcome ページに並んでいます。

| カタログ                                                                | ソース                                                         | 変えているところ                                                       |
| ----------------------------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [Terminal](https://aozame-io.github.io/soroe/demo/theme-terminal/)      | [`examples/themes/terminal`](../../examples/themes/terminal)   | 黒地に緑、等幅のウェブフォント 1 つ、角は四角、項目名はファイル名ふう  |
| [Newsprint](https://aozame-io.github.io/soroe/demo/theme-newsprint/)    | [`examples/themes/newsprint`](../../examples/themes/newsprint) | セリフ体のウェブフォント、黒い罫線、赤 1 色、パネルは右                |
| [Neon](https://aozame-io.github.io/soroe/demo/theme-neon/)              | [`examples/themes/neon`](../../examples/themes/neon)           | 紫の面にマゼンタのアクセント、タブとスイッチはシアン、ロゴ画像         |
| [Blueprint](https://aozame-io.github.io/soroe/demo/theme-blueprint/)    | [`examples/themes/blueprint`](../../examples/themes/blueprint) | 青地に白い線、選んだ項目は白、項目名は大文字                           |
| [Matcha](https://aozame-io.github.io/soroe/demo/theme-matcha/)          | [`examples/themes/matcha`](../../examples/themes/matcha)       | 抹茶色、丸みのあるウェブフォント、大きな角丸、高さのあるコントロール   |
| [High contrast](https://aozame-io.github.io/soroe/demo/theme-contrast/) | [`examples/themes/contrast`](../../examples/themes/contrast)   | 白と黒と 1 色、ライトとダーク、大きめの文字                            |
| [Sumi](https://aozame-io.github.io/soroe/demo/theme-sumi/)              | [`examples/themes/sumi`](../../examples/themes/sumi)           | 明朝体、和紙の色、画面とサイドバーの項目は日本語                       |
| [Harbor](https://aozame-io.github.io/soroe/demo/theme-harbor/)          | [`examples/themes/harbor`](../../examples/themes/harbor)       | 会社のデザインシステムを想定。ロゴと、独自のライトテーマとダークテーマ |
| [Ember](https://aozame-io.github.io/soroe/demo/theme-ember/)            | [`examples/themes/ember`](../../examples/themes/ember)         | 暖かい焦げ茶、オレンジのアクセント、ロゴ画像                           |
| [Arcade](https://aozame-io.github.io/soroe/demo/theme-arcade/)          | [`examples/themes/arcade`](../../examples/themes/arcade)       | ドットのウェブフォント、紺と黄色、大きめの文字、角丸なし               |

<!-- translated from: 097fd95ce719 -->
