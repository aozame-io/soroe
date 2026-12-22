# Nuxt

Nuxt プロジェクトの Vue コンポーネントを、Nuxt の自動インポートと、モックしたアプリのコンテキスト付きで描画します。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { nuxt } from '@soroe/soroe/nuxt';

export default defineConfig({ ...nuxt(), title: 'Acme Shop' });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/nuxt/plugin"]
```

プラグインは `.vue` ファイルをコンパイルし、自動インポートを再現します。対象は、Vue の API、`useRoute`、`useRouter`、
`navigateTo`、`useFetch`、`useAsyncData`、`$fetch`、`useState`、`useCookie`、`useRuntimeConfig`、`useHead` など、
`composables/` と `utils/` の関数、`components/` のコンポーネント（`product/ProductCard.vue` は `<ProductCard>`）です。
`#imports`、`#app`、`#components`、`~/`、`@/`、`~~/`、`@@/` を解決し、`app/` があればソースのフォルダとして使います
（Nuxt 4）。`<NuxtLink>`、`<ClientOnly>`、`<NuxtImg>`、`<NuxtPage>`、`<NuxtLayout>` も使えます。

ストーリーは `<Suspense>` の中で描画されるので、`<script setup>` のトップレベルで `await useFetch()` をするコンポーネントも
動きます。応答は parameters から返し、本物の API には決して接続しません。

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

| parameter            | 値                                                                 |
| -------------------- | ------------------------------------------------------------------ |
| `nuxt.route`         | `useRoute()`: `{ path, query, params, hash, name }`                |
| `nuxt.fetch`         | URL → 応答。`useFetch` と `$fetch` が使う。ほかの URL は例外になる |
| `nuxt.state`         | `useState(key)` の初期値                                           |
| `nuxt.cookies`       | `useCookie(name)` の初期値                                         |
| `nuxt.runtimeConfig` | `useRuntimeConfig()`                                               |
| `nuxt.appConfig`     | `useAppConfig()`                                                   |

`navigateTo` とルーターのメソッドはスパイで、アクションパネルに出ます。play 関数からは、`@soroe/soroe/nuxt/app` の
`getRouter()` で使えます。

完全なプロジェクトが [`examples/nuxt`](../../../../examples/nuxt) にあります。

## 制限 {#limitations}

- 自動インポートは構文解析ではなく名前で判断します。同じ名前のローカル変数があれば、そちらが使われます。
- `nuxt.config` は読みません。`runtimeConfig` などの値は parameters に書いてください。
- レイヤーと Nuxt モジュールには対応していません。

<!-- translated from: 785593edb562 -->
