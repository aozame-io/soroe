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

<!-- translated from: 01a8f5bee052 -->
