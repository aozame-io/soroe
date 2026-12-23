# 框架

**渲染器**把故事返回的内容变成画布上的 DOM。Soroe 为以下每个库都提供了渲染器，并且用新的 args 重新渲染时不会重新挂载，因此更改控件后组件仍保留其状态。

| 渲染器        | `renderer` | 故事文件返回的内容                              | 页面                                |
| ------------- | ---------- | ----------------------------------------------- | ----------------------------------- |
| React 18 / 19 | `react`    | React 元素                                      | [React](./react.md)                 |
| Preact 10+    | `preact`   | Preact 元素                                     | [Preact](./preact.md)               |
| Vue 3         | `vue`      | 组件、VNode 或 `{ components, template }` 对象  | [Vue](./vue.md)                     |
| Svelte 5      | `svelte`   | 组件或 `{ Component, props }`                   | [Svelte](./svelte.md)               |
| Lit 3         | `lit`      | `html` 模板，或以标签名作为 `component`         | [Lit](./lit.md)                     |
| Angular 20+   | `angular`  | `{ props, template }` 对象，或者只写 args       | [Angular](./angular.md)             |
| hono/jsx      | `hono`     | `hono/jsx/dom` 元素                             | [hono/jsx](./hono.md)               |
| 无框架        | `vanilla`  | HTML 字符串、DOM 节点、Web Components、挂载函数 | [HTML 与 Web Components](./html.md) |

`init` 和开发服务器根据 `package.json` 选择渲染器（依次为 React、Preact、Vue、Svelte、Lit、Angular 和 hono）。如果项目中有多个，请在 `soroe.config.ts` 中明确设置：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'react' });
```

## 元框架 {#meta-frameworks}

对于为应用框架编写的组件，预设会添加该框架所用的渲染器、模块模拟（路由器、请求头、图片等）和路径别名。框架本身不会启动。

| 框架                     | 预设                          | 页面                                                     |
| ------------------------ | ----------------------------- | -------------------------------------------------------- |
| Next.js                  | `@soroe/soroe/nextjs`         | [Next.js](./nextjs.md)                                   |
| Nuxt                     | `@soroe/soroe/nuxt`           | [Nuxt](./nuxt.md)                                        |
| SvelteKit                | `@soroe/soroe/sveltekit`      | [SvelteKit](./sveltekit.md)                              |
| Astro                    | `@soroe/soroe/astro`          | [Astro](./astro.md)                                      |
| React Router（框架模式） | 无：从 Vite 配置中识别        | [React Router](./react-router.md)                        |
| TanStack Router / Start  | `@soroe/soroe/tanstack-react` | [TanStack Router 和 TanStack Start](./tanstack-react.md) |

## 自己的渲染器 {#your-own-renderer}

`renderer` 也接受实现了渲染器接口的模块的路径。参见[渲染器 API](../../api/renderer.md)。

## 尚未支持 {#not-supported-yet}

不支持 Solid 和 Ember。对于 Solid 2 的 JSX，目前还没有能作为 Bun 插件运行的编译器。没有支持 React Native 的计划。

<!-- translated from: 676637f826c3 -->
