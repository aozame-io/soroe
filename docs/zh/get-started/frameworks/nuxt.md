# Nuxt

Nuxt 项目的 Vue 组件会在带有 Nuxt 自动导入和模拟应用上下文的环境中渲染。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { nuxt } from '@soroe/soroe/nuxt';

export default defineConfig({ ...nuxt(), title: 'Acme Shop' });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/nuxt/plugin"]
```

该插件编译 `.vue` 文件，并重现自动导入的内容：Vue 的 API；`useRoute`、`useRouter`、`navigateTo`、`useFetch`、`useAsyncData`、`$fetch`、`useState`、`useCookie`、`useRuntimeConfig`、`useHead` 等；
`composables/` 和 `utils/` 中的函数；以及 `components/` 中的组件（`product/ProductCard.vue` 对应 `<ProductCard>`）。它会解析 `#imports`、`#app`、`#components`、`~/`、`@/`、`~~/` 和 `@@/`，并在存在
`app/` 时将其作为源代码文件夹（Nuxt 4）。可以使用 `<NuxtLink>`、`<ClientOnly>`、`<NuxtImg>`、`<NuxtPage>` 和 `<NuxtLayout>`。

在 `<script setup>` 顶层使用 `await useFetch()` 的组件也能运行：故事在 `<Suspense>` 中渲染。响应来自 parameters，不会来自真实的 API：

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

| 参数                 | 值                                                              |
| -------------------- | --------------------------------------------------------------- |
| `nuxt.route`         | `useRoute()`：`{ path, query, params, hash, name }`             |
| `nuxt.fetch`         | URL → 响应，供 `useFetch` 和 `$fetch` 使用。其他 URL 会抛出异常 |
| `nuxt.state`         | `useState(key)` 的初始值                                        |
| `nuxt.cookies`       | `useCookie(name)` 的初始值                                      |
| `nuxt.runtimeConfig` | `useRuntimeConfig()`                                            |
| `nuxt.appConfig`     | `useAppConfig()`                                                |

`navigateTo` 和路由器的方法是间谍函数，会显示在“操作”面板中；play 函数可以通过 `@soroe/soroe/nuxt/app` 的 `getRouter()` 访问它们。

完整的项目位于 [`examples/nuxt`](../../../../examples/nuxt)。

## 限制 {#limitations}

- 自动导入按名称匹配，而不进行语法解析，因此同名的局部变量优先。
- 不读取 `nuxt.config`：请把 `runtimeConfig` 等值写在 parameters 中。
- 不支持 layer 和 Nuxt 模块。

<!-- translated from: 785593edb562 -->
