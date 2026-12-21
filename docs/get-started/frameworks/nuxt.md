# Nuxt

Vue components from a Nuxt project render with Nuxt's auto-imports and a mocked app context.

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';
import { nuxt } from 'web-catalog/nuxt';

export default defineConfig({ ...nuxt(), title: 'Acme Shop' });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["web-catalog/nuxt/plugin"]
```

The plugin compiles `.vue` files and recreates the auto-imports: Vue's API; `useRoute`, `useRouter`,
`navigateTo`, `useFetch`, `useAsyncData`, `$fetch`, `useState`, `useCookie`, `useRuntimeConfig`,
`useHead` and friends; the functions in `composables/` and `utils/`; and the components in
`components/` (`product/ProductCard.vue` is `<ProductCard>`). It resolves `#imports`, `#app`,
`#components`, `~/`, `@/`, `~~/` and `@@/`, and uses `app/` as the source folder when it exists
(Nuxt 4). `<NuxtLink>`, `<ClientOnly>`, `<NuxtImg>`, `<NuxtPage>` and `<NuxtLayout>` are available.

Components that `await useFetch()` at the top of `<script setup>` work: stories render inside
`<Suspense>`. Responses come from parameters, never from a real API:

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
import type { Meta, StoryObj } from 'web-catalog';

import ProductList from './ProductList.vue';

const meta = { component: ProductList } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: { nuxt: { fetch: { '/api/products': [{ id: 1, name: 'Mug' }] } } },
};
export const Empty: Story = { parameters: { nuxt: { fetch: { '/api/products': [] } } } };
```

| Parameter            | Value                                                             |
| -------------------- | ----------------------------------------------------------------- |
| `nuxt.route`         | `useRoute()`: `{ path, query, params, hash, name }`               |
| `nuxt.fetch`         | URL → response, used by `useFetch` and `$fetch`. Other URLs throw |
| `nuxt.state`         | Initial values of `useState(key)`                                 |
| `nuxt.cookies`       | Initial values of `useCookie(name)`                               |
| `nuxt.runtimeConfig` | `useRuntimeConfig()`                                              |
| `nuxt.appConfig`     | `useAppConfig()`                                                  |

`navigateTo` and the router methods are spies shown in the Actions panel;
`getRouter()` from `web-catalog/nuxt/app` gives play functions access to them.

A complete project lives in [`examples/nuxt`](../../../examples/nuxt).

## Limitations

- Auto-imports are matched by name, not by parsing, so a local variable with the same name wins.
- `nuxt.config` is not read: put `runtimeConfig` and similar values in parameters.
- Layers and Nuxt modules are not supported.
