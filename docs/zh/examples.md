# 在线示例

以下目录在每次源代码更改时，用 `soroe build` 从 [`examples/`](../../examples) 文件夹构建。你可以在“控件”面板中更改 args，在“交互”面板中运行 play 函数，并查看生成的
文档页。

## 同一个应用，七种渲染器 {#one-app-seven-renderers}

同一个商店管理后台：10 个组件和 45 个故事，包括用 play 函数编写的表单测试，以及用 [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md) 模拟请求的
页面。

| 目录                                                     | 源代码                                               | 指南                                         |
| -------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------- |
| [React](https://aozame-io.github.io/soroe/demo/react/)   | [`examples/apps/react`](../../examples/apps/react)   | [React](./get-started/frameworks/react.md)   |
| [Preact](https://aozame-io.github.io/soroe/demo/preact/) | [`examples/apps/preact`](../../examples/apps/preact) | [Preact](./get-started/frameworks/preact.md) |
| [Vue](https://aozame-io.github.io/soroe/demo/vue/)       | [`examples/apps/vue`](../../examples/apps/vue)       | [Vue](./get-started/frameworks/vue.md)       |
| [Svelte](https://aozame-io.github.io/soroe/demo/svelte/) | [`examples/apps/svelte`](../../examples/apps/svelte) | [Svelte](./get-started/frameworks/svelte.md) |
| [Lit](https://aozame-io.github.io/soroe/demo/lit/)       | [`examples/apps/lit`](../../examples/apps/lit)       | [Lit](./get-started/frameworks/lit.md)       |
| [hono/jsx](https://aozame-io.github.io/soroe/demo/hono/) | [`examples/apps/hono`](../../examples/apps/hono)     | [hono/jsx](./get-started/frameworks/hono.md) |
| [纯 HTML](https://aozame-io.github.io/soroe/demo/html/)  | [`examples/apps/html`](../../examples/apps/html)     | [HTML](./get-started/frameworks/html.md)     |

## 框架与样式 {#frameworks-and-styling}

| 目录                                                             | 源代码                                           | 指南                                               |
| ---------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------- |
| [Next.js](https://aozame-io.github.io/soroe/demo/nextjs/)        | [`examples/nextjs`](../../examples/nextjs)       | [Next.js](./get-started/frameworks/nextjs.md)      |
| [Nuxt](https://aozame-io.github.io/soroe/demo/nuxt/)             | [`examples/nuxt`](../../examples/nuxt)           | [Nuxt](./get-started/frameworks/nuxt.md)           |
| [SvelteKit](https://aozame-io.github.io/soroe/demo/sveltekit/)   | [`examples/sveltekit`](../../examples/sveltekit) | [SvelteKit](./get-started/frameworks/sveltekit.md) |
| [Astro](https://aozame-io.github.io/soroe/demo/astro/)           | [`examples/astro`](../../examples/astro)         | [Astro](./get-started/frameworks/astro.md)         |
| [Tailwind CSS](https://aozame-io.github.io/soroe/demo/tailwind/) | [`examples/tailwind`](../../examples/tailwind)   | [样式与 CSS](./configure/styling-and-css.md)       |

## 插件 {#addons}

[这个 React 目录](https://aozame-io.github.io/soroe/demo/addons/)启用了多个[插件](./addons/index.md)：无障碍检查、伪类状态、类似 DevTools 的工具、链接、设计稿、MSW、区域设置和 MDX 页面。其源代码位于
[`examples/react`](../../examples/react)。

<!-- translated from: b5b07d4696ea -->
