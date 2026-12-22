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

如果[项目中安装了 `nuxt`](#your-projects-nuxt)，你的 `nuxt.config`、模块、layer 和自动导入也会应用于目录。如果没有安装，则由插件[代替 Nuxt](#without-nuxt-installed)。

## 使用项目中的 Nuxt {#your-projects-nuxt}

_0.1.0-alpha.1 之后新增（[更新内容](../../whats-new.md)）。_

Soroe 像 `nuxi prepare` 一样从 `node_modules` 加载 Nuxt 3 或 4，并根据得到的内容构建目录。Vite 不会运行。每个故事都有自己的 Nuxt 应用，并带有项目的插件。

```ts nocheck
export default defineNuxtConfig({
  extends: ['./layers/shared'],
  modules: ['@pinia/nuxt', '@nuxt/ui'],
  css: ['~/assets/main.css'],
  imports: { dirs: ['stores'] },
  runtimeConfig: { public: { apiBase: 'https://api.example.com' } },
});
```

以下内容来自你的项目：

- 自动导入和组件：`imports`、`components`，以及模块和 layer 添加的内容
- `modules`、layer（`extends` 和 `layers/`）、`plugins/`、`app.config.ts` 和 `srcDir`
- `alias`、`css`、`public/`，以及 `app.head` 的 `link`、`style`、`htmlAttrs` 和 `bodyAttrs`
- `runtimeConfig`：仅 `public` 和 `app`，并应用 `NUXT_PUBLIC_*` 和 `.env`。私有值绝不会进入目录
- `postcss.plugins`；`vite` 中则仅有 `define` 和 `css.preprocessorOptions.scss`（普通值）
- `@tailwindcss/vite`（包括由 Nuxt UI 添加的情况）会作为 `@tailwindcss/postcss` 运行：如果项目中没有该包，请安装它

以下内容会被替换，使故事停留在自己的页面上，并且不需要服务器：

- `$fetch` 和 `useFetch` 从 `parameters.nuxt.fetch` 返回响应
- `navigateTo`、路由器的方法以及指向其他网站的链接显示在“操作”面板中
- `useCookie` 的初始值来自 `parameters.nuxt.cookies`
- 页面保留其路由，但不包含内容，路由中间件也不会运行
- 除非配置了托管的 provider，否则 `@nuxt/image` 使用原始文件；`@nuxt/icon` 会打包在代码中找到的图标

`soroe dev` 运行期间，会自动识别 `components/`、`composables/` 等文件夹中的新文件。更改 `nuxt.config` 后请重新启动。加载 Nuxt 会使每个 `soroe` 命令最多增加约一秒，
模块较多时会更久。

### 排除某个模块 {#leave-a-module-out}

可以按 `modules` 中的名称跳过在目录中无法工作的模块：

```ts file=soroe.config.ts project=disabled
import { defineConfig } from '@soroe/soroe';
import { nuxt } from '@soroe/soroe/nuxt';

export default defineConfig({ ...nuxt({ disabledModules: ['@nuxtjs/seo'] }) });
```

带有 `meta.storybook: false` 的模块、带有 `env: { storybook: false }` 的插件以及 `@nuxt/test-utils` 也会被跳过。

## 没有安装 Nuxt 时 {#without-nuxt-installed}

该插件编译 `.vue` 文件，并重现常用的自动导入：Vue 的 API；`useRoute`、`useRouter`、`navigateTo`、`useFetch`、`useAsyncData`、`$fetch`、`useState`、`useCookie`、`useRuntimeConfig`、`useHead` 等；
`composables/` 和 `utils/` 中的函数；以及 `components/` 中的组件（`product/ProductCard.vue` 对应 `<ProductCard>`）。它会解析 `#imports`、`#app`、`#components`、`~/`、`@/`、`~~/` 和 `@@/`，并在存在
`app/` 时将其作为源代码文件夹（Nuxt 4）。可以使用 `<NuxtLink>`、`<ClientOnly>`、`<NuxtImg>`、`<NuxtPage>` 和 `<NuxtLayout>`。

不会读取 `nuxt.config`、模块和 layer。自动导入按名称匹配，而不进行语法解析，因此同名的局部变量优先。

## 数据与 parameters {#data-and-parameters}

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

play 函数可能会在组件拿到数据之前开始运行。检查之前，请先用 `findBy...` 或
[`waitFor`](../../writing-tests/interaction-testing.md) 等待内容显示出来。

| 参数                 | 值                                                              |
| -------------------- | --------------------------------------------------------------- |
| `nuxt.route`         | `useRoute()`：`{ path, query, params, hash, name }`             |
| `nuxt.fetch`         | URL → 响应，供 `useFetch` 和 `$fetch` 使用。其他 URL 会抛出异常 |
| `nuxt.state`         | `useState(key)` 的初始值                                        |
| `nuxt.cookies`       | `useCookie(name)` 的初始值                                      |
| `nuxt.runtimeConfig` | `useRuntimeConfig()`，叠加在 `nuxt.config` 之上                 |
| `nuxt.appConfig`     | `useAppConfig()`，叠加在 `app.config` 之上                      |

`navigateTo` 和路由器的方法是间谍函数，会显示在“操作”面板中；play 函数可以通过 `@soroe/soroe/nuxt/app` 的 `getRouter()` 访问它们。

完整的项目位于 [`examples/nuxt`](../../../../examples/nuxt)。

## 限制 {#limitations}

- **尚未支持**：转换代码的 Vite 插件、`vite` 和 `webpack` 的其他选项，以及配置中的函数，例如 `vue.compilerOptions.isCustomElement`，或作为 Sass 的
  `additionalData` 的函数。只会读取 Vite 插件为 Nuxt 自身文件生成的模块。
- **尚未支持**：`server/`（Nitro）。请用 `parameters.nuxt.fetch` 模拟其路由。服务器组件在浏览器中渲染。
- **尚未支持**：`hydrate-on-*`。`<Lazy...>` 组件会立即加载。
- 忽略 `app.head` 的 `title`、`meta` 和 `script`。
- `import.meta.dev` 为 `false`，在 `soroe dev` 中也是如此。

<!-- translated from: 477949973ac8 -->
