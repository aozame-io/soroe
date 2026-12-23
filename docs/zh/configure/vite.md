# 使用 Vite 的项目

_0.1.0-alpha.5 之后新增（[更新内容](../whats-new.md)）。_

用 Vite 构建或用 Vitest 测试的应用不需要再写一份配置。如果 `soroe.config.ts` 旁边有 `vite.config.*`，`soroe dev`、`soroe build` 和 `soroe test`
会读取它，故事看到的内容与应用相同：

| Vite 配置或代码中的内容                                                  | 在目录中                                                                                          |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `resolve.alias`、`resolve.tsconfigPaths`                                 | 脚本和样式表中都使用相同的别名                                                                    |
| `define`、`.env` 文件、`envDir`、`envPrefix`、`import.meta.env`          | 值相同。模式在 `soroe dev` 中为 `development`，在 `soroe build` 和 `soroe test` 中为 `production` |
| `plugins`                                                                | 按 Vite 的顺序运行其 `resolveId`、`load` 和 `transform` 钩子                                      |
| `css.preprocessorOptions`、`css.postcss`、`css.modules.localsConvention` | 相同                                                                                              |
| `publicDir`                                                              | 提供并复制，除非设置了 `staticDirs`                                                               |
| `server.proxy`                                                           | `soroe dev` 会转发相同的请求，包括 WebSocket                                                      |
| `server.headers`                                                         | 随 `soroe dev` 的页面和静态文件一起发送                                                           |
| `build.sourcemap`、`build.minify: false`                                 | 对 `soroe build` 生效                                                                             |
| JSX 的导入来源（`oxc.jsx.importSource`、`esbuild.jsxImportSource`）      | 相同                                                                                              |
| `import.meta.glob()`、带变量的动态导入、`new URL('…', import.meta.url)`  | 与 Vite 中一样工作                                                                                |
| `?raw`、`?url`、`?inline`、`?no-inline`、`?worker`、`?sharedworker`      | 与 Vite 中一样工作                                                                                |

配置中有 `@vitejs/plugin-vue` 或 `@sveltejs/vite-plugin-svelte` 时，`.vue` 和 `.svelte` 文件不需要 `bunfig.toml`。Tailwind CSS 可以直接通过
`@tailwindcss/vite` 使用。

配置中有 React Router 的插件（`reactRouter()`）时，路由模块可以在故事中使用：参见
[React Router](../get-started/frameworks/react-router.md)。TanStack Router 和 TanStack Start 参见
[TanStack](../get-started/frameworks/tanstack-react.md)。

Vite 本身并不运行：Soroe 用项目中安装的 Vite（已用 5、6 和 8 测试）读取配置，打包由 Bun 完成。在小型项目中，读取配置会让启动多花 0.1 到 0.2 秒。

## 仅用于目录的配置 {#for-the-catalog-only}

与 Storybook 一样，`viteFinal` 接收项目的 Vite 配置，并返回目录使用的配置。只要安装了 Vite，没有 `vite.config.*` 时也可以使用：

```ts nocheck
import { fileURLToPath } from 'node:url';

import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  viteFinal: (config, { configType }) => ({
    ...config,
    define: { ...config.define, __IN_CATALOG__: 'true' },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  }),
});
```

`viteConfigPath` 指定其他位置的配置文件，`viteConfigPath: false` 则不读取任何配置：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ viteConfigPath: false });
```

`soroe.config.ts` 自身的设置（`define`、`staticDirs`）优先于 Vite 配置。

## Vitest {#vitest}

`@soroe/soroe/vitest` 把故事作为你的 Vitest 测试运行，参见 [Vitest 和 bun test](../writing-tests/integrations/vitest.md)。此时所有工作都由 Vite 完成，因此每个插件都有效。

## 不支持的内容 {#what-does-not-work}

- **处理 Vite 最终打包结果的插件**（`renderChunk`、`generateBundle`、`emitFile`、`transformIndexHtml`），以及需要 Vite 开发服务器的插件（`configureServer`、
  `handleHotUpdate`）。UnoCSS 和 StyleX 请使用各自的 PostCSS 插件。
- **`server` 和 `build` 的其他设置，以及 `optimizeDeps`、`ssr` 和 `worker`** 不起作用。与 Storybook 一样，目录是一个独立的站点：端口、主机和
  HTTPS 来自 [CLI](../api/cli.md)（`--port`、`--host`、`--https`），输出文件夹来自 `--out`，所以不会读取 `server.port`、`server.host`、
  `server.https`、`server.open`、`server.cors`、`build.outDir`、`build.target` 和 `build.rollupOptions`。
- **作为 Vite 自身代理的函数的代理选项**（`configure`、`bypass`、`selfHandleResponse`）会被忽略，并给出警告。`target`、`changeOrigin`、
  `rewrite`、`headers`、`secure` 和 `ws` 可以使用。如果故事不能依赖正在运行的后端，请
  [模拟请求](../writing-stories/mocking-data-and-modules/mocking-network-requests.md)。
- **`node_modules` 中的包**不会交给插件处理，但别名和插件生成的模块除外。
- **框架的插件**（React Router、TanStack Start、Remix、Astro）会被排除，因为它们会构建包含服务器在内的整个应用。React Router、TanStack、
  SvelteKit、Next.js、Nuxt 和 Astro 有[各自的支持](../get-started/frameworks/index.md)；Remix 没有。
- **生成库的类型声明的插件**（`vite-plugin-dts`、`unplugin-dts`）会被排除。类型声明随 Vite 的打包产物一起写出，而 Soroe 不生成该产物；
  若运行它们，每次构建都会对整个项目做类型检查。
- **`bun test`** 不读取 Vite 配置；Vitest 和 `soroe test` 会读取。
- `css.modules` 中除 `localsConvention` 以外的设置、WebAssembly 的 `?init`，以及用只有 Vite 知道的别名指定的
  [模块模拟](../writing-stories/mocking-data-and-modules/mocking-modules.md)。

修改 Vite 配置后，请重新启动开发服务器。新增与 `import.meta.glob()` 匹配的文件后，保存写有该 glob 的文件即可显示。

<!-- translated from: 9532ac5c6770 -->
