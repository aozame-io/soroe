# 実際に動く例

[`examples/`](../../examples) フォルダのソースが変わるたびに、`soroe build` でビルドしているカタログです。コントロールパネルで args を
変え、インタラクションパネルで play 関数を実行し、生成されたドキュメントページを見てみてください。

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

## アドオン {#addons}

[この React のカタログ](https://aozame-io.github.io/soroe/demo/addons/)では、複数の[アドオン](./addons/index.md)を有効にして
います。アクセシビリティ検査、疑似状態、DevTools 風のツール、リンク、デザイン、MSW、ロケール、MDX のページです。ソースは
[`examples/react`](../../examples/react) にあります。

<!-- translated from: b5b07d4696ea -->
