# フレームワーク

**レンダラー**は、ストーリーが返したものをキャンバスの DOM にします。Soroe には次のライブラリのレンダラーがあります。args が
変わると、マウントし直さずに描画し直すので、コントロールを変えてもコンポーネントの状態は残ります。

| レンダラー         | `renderer` | ストーリーファイルが返すもの                                     | ページ                              |
| ------------------ | ---------- | ---------------------------------------------------------------- | ----------------------------------- |
| React 18 / 19      | `react`    | React の要素                                                     | [React](./react.md)                 |
| Preact 10 以降     | `preact`   | Preact の要素                                                    | [Preact](./preact.md)               |
| Vue 3              | `vue`      | コンポーネント、VNode、`{ components, template }` のオブジェクト | [Vue](./vue.md)                     |
| Svelte 5           | `svelte`   | コンポーネントか `{ Component, props }`                          | [Svelte](./svelte.md)               |
| Lit 3              | `lit`      | `html` テンプレート、または `component` にタグ名                 | [Lit](./lit.md)                     |
| Angular 20 以降    | `angular`  | `{ props, template }` のオブジェクト。args だけでも描画できます  | [Angular](./angular.md)             |
| hono/jsx           | `hono`     | `hono/jsx/dom` の要素                                            | [hono/jsx](./hono.md)               |
| フレームワーク無し | `vanilla`  | HTML の文字列、DOM ノード、Web Components、マウントする関数      | [HTML と Web Components](./html.md) |

`init` と開発サーバーは `package.json` からレンダラーを選びます（React、Preact、Vue、Svelte、Lit、Angular、hono の順）。
プロジェクトに複数のライブラリがあるときは、`soroe.config.ts` で明示してください。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'react' });
```

## メタフレームワーク {#meta-frameworks}

アプリケーションフレームワーク向けに書いたコンポーネントにはプリセットを使います。レンダラー、モジュールのモック（ルーター、
ヘッダー、画像など）、そのフレームワークのパスのエイリアスをプリセットが用意します。フレームワーク自体は起動しません。

| フレームワーク                       | プリセット                    | ページ                                                   |
| ------------------------------------ | ----------------------------- | -------------------------------------------------------- |
| Next.js                              | `@soroe/soroe/nextjs`         | [Next.js](./nextjs.md)                                   |
| Nuxt                                 | `@soroe/soroe/nuxt`           | [Nuxt](./nuxt.md)                                        |
| SvelteKit                            | `@soroe/soroe/sveltekit`      | [SvelteKit](./sveltekit.md)                              |
| Astro                                | `@soroe/soroe/astro`          | [Astro](./astro.md)                                      |
| React Router（フレームワークモード） | なし。Vite の設定から見つける | [React Router](./react-router.md)                        |
| TanStack Router / Start              | `@soroe/soroe/tanstack-react` | [TanStack Router と TanStack Start](./tanstack-react.md) |

## 独自のレンダラー {#your-own-renderer}

`renderer` にはレンダラーのインターフェースを実装したモジュールのパスも渡せます。
[レンダラー API](../../api/renderer.md) を見てください。

## まだ対応していないもの {#not-supported-yet}

Solid と Ember には対応していません。Solid 2 の JSX には、Bun プラグインとして動くコンパイラーが
まだありません。React Native に対応する予定はありません。

<!-- translated from: 676637f826c3 -->
