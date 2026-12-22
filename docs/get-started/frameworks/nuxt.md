# Nuxt

Vue components from a Nuxt project render with Nuxt's auto-imports and a mocked app context.

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { nuxt } from '@soroe/soroe/nuxt';

export default defineConfig({ ...nuxt(), title: 'Acme Shop' });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/nuxt/plugin"]
```

With [`nuxt` installed in the project](#your-projects-nuxt), your `nuxt.config`, modules, layers and
auto-imports apply to the catalog. Without it, the plugin [stands in for Nuxt](#without-nuxt-installed).

## Your project's Nuxt

_Added after 0.1.0-alpha.1 ([what's new](../../whats-new.md))._

Soroe loads Nuxt 3 or 4 from your `node_modules`, as `nuxi prepare` does, and builds the catalog from
what it finds. Vite does not run. Each story gets a Nuxt app of its own, with the project's plugins.

```ts nocheck
export default defineNuxtConfig({
  extends: ['./layers/shared'],
  modules: ['@pinia/nuxt', '@nuxt/ui'],
  css: ['~/assets/main.css'],
  imports: { dirs: ['stores'] },
  runtimeConfig: { public: { apiBase: 'https://api.example.com' } },
});
```

These come from your project:

- Auto-imports and components: `imports`, `components`, and what modules and layers add
- `modules`, layers (`extends` and `layers/`), `plugins/`, `app.config.ts` and `srcDir`
- `alias`, `css`, `public/`, and the `link`, `style`, `htmlAttrs` and `bodyAttrs` of `app.head`
- `runtimeConfig`: `public` and `app` only, with `NUXT_PUBLIC_*` and `.env` applied. Private values
  never reach the catalog
- `postcss.plugins`, and from `vite` only `define` and `css.preprocessorOptions.scss` (plain values)
- `@tailwindcss/vite`, also when Nuxt UI adds it, runs as `@tailwindcss/postcss`: install that package
  if your project does not have it

These are replaced, so that a story stays on its page and does not need a server:

- `$fetch` and `useFetch` answer from `parameters.nuxt.fetch`
- `navigateTo`, the router's methods and links to other sites are shown in the Actions panel
- `useCookie` starts from `parameters.nuxt.cookies`
- Pages keep their routes, but not their contents, and route middleware does not run
- `@nuxt/image` uses the original files unless a hosted provider is configured, and `@nuxt/icon`
  bundles the icons it finds in your code

New files in `components/`, `composables/` and the like are picked up while `soroe dev` runs. Restart it
after changing `nuxt.config`. Loading Nuxt adds up to about a second to each `soroe` command, more with
many modules.

### Leave a module out

A module that does not work in a catalog can be skipped, by its name in `modules`:

```ts file=soroe.config.ts project=disabled
import { defineConfig } from '@soroe/soroe';
import { nuxt } from '@soroe/soroe/nuxt';

export default defineConfig({ ...nuxt({ disabledModules: ['@nuxtjs/seo'] }) });
```

Modules with `meta.storybook: false` and plugins with `env: { storybook: false }` are skipped too, and
so is `@nuxt/test-utils`.

## Without Nuxt installed

The plugin compiles `.vue` files and recreates the common auto-imports: Vue's API; `useRoute`,
`useRouter`, `navigateTo`, `useFetch`, `useAsyncData`, `$fetch`, `useState`, `useCookie`,
`useRuntimeConfig`, `useHead` and friends; the functions in `composables/` and `utils/`; and the
components in `components/` (`product/ProductCard.vue` is `<ProductCard>`). It resolves `#imports`,
`#app`, `#components`, `~/`, `@/`, `~~/` and `@@/`, and uses `app/` as the source folder when it exists
(Nuxt 4). `<NuxtLink>`, `<ClientOnly>`, `<NuxtImg>`, `<NuxtPage>` and `<NuxtLayout>` are available.

`nuxt.config`, modules and layers are not read. Auto-imports are matched by name, not by parsing, so a
local variable with the same name wins.

## Data and parameters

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

A play function can start before the component has its data. Wait for what it draws, with `findBy...` or
[`waitFor`](../../writing-tests/interaction-testing.md), before checking it.

| Parameter            | Value                                                             |
| -------------------- | ----------------------------------------------------------------- |
| `nuxt.route`         | `useRoute()`: `{ path, query, params, hash, name }`               |
| `nuxt.fetch`         | URL → response, used by `useFetch` and `$fetch`. Other URLs throw |
| `nuxt.state`         | Initial values of `useState(key)`                                 |
| `nuxt.cookies`       | Initial values of `useCookie(name)`                               |
| `nuxt.runtimeConfig` | `useRuntimeConfig()`, on top of `nuxt.config`                     |
| `nuxt.appConfig`     | `useAppConfig()`, on top of `app.config`                          |

`navigateTo` and the router methods are spies shown in the Actions panel;
`getRouter()` from `@soroe/soroe/nuxt/app` gives play functions access to them.

A complete project lives in [`examples/nuxt`](../../../examples/nuxt).

## Limitations

- **Not yet supported:** Vite plugins that transform code, other `vite` and `webpack` options, and
  functions in the config, such as `vue.compilerOptions.isCustomElement` or a function as Sass's
  `additionalData`. Only modules that a Vite plugin generates for Nuxt's own files are read.
- **Not yet supported:** `server/` (Nitro). Mock its routes with `parameters.nuxt.fetch`. Server
  components are drawn in the browser.
- **Not yet supported:** `hydrate-on-*`. `<Lazy...>` components load at once.
- `title`, `meta` and `script` of `app.head` are left out.
- `import.meta.dev` is `false`, also in `soroe dev`.
