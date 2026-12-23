# Nuxt

Nuxt プロジェクトの Vue コンポーネントを、Nuxt の自動インポートと、モックしたアプリのコンテキストを使って描画します。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { nuxt } from '@soroe/soroe/nuxt';

export default defineConfig({ ...nuxt(), title: 'Acme Shop' });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/nuxt/plugin"]
```

[プロジェクトに `nuxt` が入っていれば](#your-projects-nuxt)、`nuxt.config`、モジュール、レイヤー、自動インポートがカタログにも
適用されます。入っていなければ、プラグインが [Nuxt の代わりに自動インポートなどを用意します](#without-nuxt-installed)。

## プロジェクトの Nuxt を使う {#your-projects-nuxt}

_0.1.0-alpha.1 より後に追加（[新着情報](../../whats-new.md)）。_

Soroe は `nuxi prepare` と同じように `node_modules` の Nuxt 3 か 4 を読み込み、そこから得た内容でカタログをビルドします。
Vite は動きません。ストーリーごとに、プロジェクトのプラグインが入った専用の Nuxt アプリを作ります。

```ts nocheck
export default defineNuxtConfig({
  extends: ['./layers/shared'],
  modules: ['@pinia/nuxt', '@nuxt/ui'],
  css: ['~/assets/main.css'],
  imports: { dirs: ['stores'] },
  runtimeConfig: { public: { apiBase: 'https://api.example.com' } },
});
```

次のものはプロジェクトのものを使います。

- 自動インポートとコンポーネント: `imports`、`components` と、モジュールやレイヤーが追加するもの
- `modules`、レイヤー（`extends` と `layers/`）、`plugins/`、`app.config.ts`、`srcDir`
- `alias`、`css`、`public/` と、`app.head` の `link`、`style`、`htmlAttrs`、`bodyAttrs`
- `runtimeConfig`: `public` と `app` だけで、`NUXT_PUBLIC_*` と `.env` を反映します。非公開の値がカタログに入ることは
  ありません
- `postcss.plugins` と、`vite` のうち `define` と `css.preprocessorOptions.scss`（単純な値）だけ
- `@tailwindcss/vite` は、Nuxt UI が追加した場合も、`@tailwindcss/postcss` として動きます。プロジェクトに無ければ、
  このパッケージを入れてください

次のものは、ストーリーがページを離れず、サーバーも要らないように置き換えます。

- `$fetch` と `useFetch` は `parameters.nuxt.fetch` から応答を返します
- `navigateTo`、ルーターのメソッド、ほかのサイトへのリンクはアクションパネルに出ます
- `useCookie` は、`parameters.nuxt.cookies` の値から始まります
- ページのルートは残りますが、中身は表示されません。ルートミドルウェアは動きません
- `@nuxt/image` は、外部のプロバイダーを設定していなければ元のファイルを使います。`@nuxt/icon` は、コードの中で
  見つけたアイコンをバンドルします

`components/` や `composables/` などに追加したファイルは `soroe dev` の実行中に反映されます。`nuxt.config` を変えたら
再起動してください。Nuxt を読み込むため、`soroe` のコマンドは毎回最大 1 秒ほど長くかかります。モジュールが多いと、さらに時間が
かかります。

### モジュールを外す {#leave-a-module-out}

カタログで動かないモジュールは `modules` に書いた名前で外せます。

```ts file=soroe.config.ts project=disabled
import { defineConfig } from '@soroe/soroe';
import { nuxt } from '@soroe/soroe/nuxt';

export default defineConfig({ ...nuxt({ disabledModules: ['@nuxtjs/seo'] }) });
```

`meta.storybook: false` のモジュール、`env: { storybook: false }` のプラグイン、`@nuxt/test-utils` も外します。

## Nuxt が入っていない場合 {#without-nuxt-installed}

プラグインは `.vue` ファイルをコンパイルし、よく使う自動インポートを再現します。対象は Vue の API、`useRoute`、`useRouter`、
`navigateTo`、`useFetch`、`useAsyncData`、`$fetch`、`useState`、`useCookie`、`useRuntimeConfig`、`useHead` など、
`composables/` と `utils/` の関数、`components/` のコンポーネント（`product/ProductCard.vue` は `<ProductCard>`）です。
`#imports`、`#app`、`#components`、`~/`、`@/`、`~~/`、`@@/` を解決し、`app/` があればソースのフォルダとして使います
（Nuxt 4）。`<NuxtLink>`、`<ClientOnly>`、`<NuxtImg>`、`<NuxtPage>`、`<NuxtLayout>` も使えます。

`nuxt.config`、モジュール、レイヤーは読みません。自動インポートの対象は構文解析ではなく名前で判断するので、同じ名前のローカル変数が
あれば、そちらが使われます。

## データと parameters {#data-and-parameters}

ストーリーは `<Suspense>` の中で描画されるので、`<script setup>` のトップレベルで `await useFetch()` をするコンポーネントも
動きます。応答は parameters の値を返し、本物の API には決して接続しません。

```vue file=app/components/ProductList.vue
<script setup lang="ts">
const { data: products } = await useFetch<{ id: number; name: string }[]>('/api/products');
</script>

<template>
  <ul>
    <li v-for="p in products" :key="p.id">{{ p.name }}</li>
  </ul>
</template>
```

```ts file=app/components/ProductList.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';

import ProductList from './ProductList.vue';

const meta = { component: ProductList } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: { nuxt: { fetch: { '/api/products': [{ id: 1, name: 'Mug' }] } } },
};
export const Empty: Story = { parameters: { nuxt: { fetch: { '/api/products': [] } } } };
```

play 関数は、コンポーネントのデータが届く前に始まることがあります。結果を確かめる前に、データを使った表示が出るのを `findBy...` か
[`waitFor`](../../writing-tests/interaction-testing.md) で待ってください。

| parameter            | 値                                                                 |
| -------------------- | ------------------------------------------------------------------ |
| `nuxt.route`         | `useRoute()`: `{ path, query, params, hash, name }`                |
| `nuxt.fetch`         | URL → 応答。`useFetch` と `$fetch` が使う。ほかの URL は例外になる |
| `nuxt.state`         | `useState(key)` の初期値                                           |
| `nuxt.cookies`       | `useCookie(name)` の初期値                                         |
| `nuxt.runtimeConfig` | `useRuntimeConfig()`。`nuxt.config` の値に重ねる                   |
| `nuxt.appConfig`     | `useAppConfig()`。`app.config` の値に重ねる                        |

`navigateTo` とルーターのメソッドはスパイで、アクションパネルに出ます。play 関数からは `@soroe/soroe/nuxt/app` の
`getRouter()` で使えます。

完全なプロジェクトが [`examples/nuxt`](../../../../examples/nuxt) にあります。

## 制限 {#limitations}

- **未対応**: コードを変換する Vite プラグイン、`vite` と `webpack` のほかのオプション、設定の中の関数
  （`vue.compilerOptions.isCustomElement` や、Sass の `additionalData` に書いた関数など）。Vite プラグインについては Nuxt 自身の
  ファイル向けに生成するモジュールだけを読みます。
- **未対応**: `server/`（Nitro）。ルートは `parameters.nuxt.fetch` でモックしてください。サーバーコンポーネントはブラウザーで
  描画します。
- **未対応**: `hydrate-on-*`。`<Lazy...>` コンポーネントはすぐに読み込みます。
- `app.head` の `title`、`meta`、`script` は使いません。
- `import.meta.dev` は、`soroe dev` でも `false` です。

<!-- translated from: 477949973ac8 -->
