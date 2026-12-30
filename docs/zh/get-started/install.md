# 安装

将 Soroe 添加为开发依赖，并让它生成一个起点：

```sh
bun add -d @soroe/soroe
bunx soroe init
```

`init` 写入以下文件，已经存在的文件不会改动：

| 文件                              | 用途                                                                                              |
| --------------------------------- | ------------------------------------------------------------------------------------------------- |
| `soroe.config.ts`                 | 故事的位置、使用的渲染器、目录标题、侧边栏的顺序（[参考](../api/main-config.md)）                 |
| `.soroe/preview.ts`               | 所有故事共用的设置：parameters、装饰器、全局 CSS（[参考](../api/preview.md)）                     |
| `src/stories/Example.stories.tsx` | 带有两个故事的示例按钮，按你的渲染器编写（Vue、Svelte、Lit、Angular、Astro 和纯 HTML 时为 `.ts`） |
| `src/stories/Button.vue`          | 示例的组件，仅用于组件单独成文件的渲染器（`Button.svelte`、`Button.astro`）                       |
| `bunfig.toml`                     | 编译组件文件的插件。仅用于 Vue、Svelte、Angular 和下面的框架                                      |

渲染器根据 `package.json` 选择：使用依赖中按 React（`react` 和 `react-dom`）、Preact、Vue、Svelte、Lit、Angular、hono 的顺序最先找到的一个，都没有时使用纯 HTML。要使用其他渲染器，请在配置文件中设置 `renderer`（参见
[框架](./frameworks/index.md)）。

Next.js、Nuxt、SvelteKit 或 Astro 项目（依赖中有 `next`、`nuxt`、`@sveltejs/kit` 或 `astro`）的配置中写入的是该框架的预设，而不是
`renderer`（[框架](./frameworks/index.md#meta-frameworks)）。

`init` 不会改动项目已有的 `bunfig.toml`，而是显示需要添加的行。Vue 或 Svelte 项目的 `vite.config.*` 中已有用于组件的 Vite 插件时，不会写入
`bunfig.toml`，因为 Soroe 会从那里读取插件（[使用 Vite 的项目](../configure/vite.md)）。

单独使用 `tsc` 时，它不认识 `.vue`、`.svelte` 或 `.astro` 的导入，会在示例故事中报错。需要添加的声明见各框架的页面
（[Vue](./frameworks/vue.md)、[Svelte](./frameworks/svelte.md)、[Astro](./frameworks/astro.md)）。使用 `vue-tsc` 和
`svelte-check` 则无需添加。

## 包 {#packages}

| npm 上的包                                                                   | 用途                                                                    |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [`@soroe/soroe`](https://www.npmjs.com/package/@soroe/soroe)                 | 目录和 `soroe` 命令                                                     |
| [`@soroe/addon-a11y`](https://www.npmjs.com/package/@soroe/addon-a11y)       | 使用 axe-core 的[无障碍检查](../writing-tests/accessibility-testing.md) |
| [`@soroe/addon-mdx`](https://www.npmjs.com/package/@soroe/addon-mdx)         | [MDX 页面](../writing-docs/mdx.md)                                      |
| [`@soroe/eslint-plugin`](https://www.npmjs.com/package/@soroe/eslint-plugin) | 针对故事文件的 [lint 规则](../configure/integration/eslint-plugin.md)   |

只有第一个是必需的。每次发布都会以相同的版本发布所有这些包，因此请让它们保持同一版本。在 1.0 之前，像 0.2.0 这样的次版本可能改变某些行为；[更新内容](../whats-new.md)列出了每个版本新增和变更的内容。

### 预发布版本 {#pre-releases}

尚未正式发布的版本以各自的标签发布，绝不会取代默认版本。预发布版本并不总是存在：`bun info @soroe/soroe dist-tags` 会列出现有的标签。要提前试用即将推出的更改，可以安装其中一个：

```sh
bun add -d @soroe/soroe@rc      # release candidate: expected to become the next release unchanged
bun add -d @soroe/soroe@beta    # feature complete, still being tested
bun add -d @soroe/soroe@alpha   # work in progress: APIs may still change
```

请让插件和 lint 插件使用相同的标签（`@soroe/soroe@beta` 搭配 `@soroe/addon-mdx@beta`）。

## 启动目录 {#start-the-catalog}

```sh
bunx soroe dev
```

开发服务器监听 <http://localhost:6006>。添加、更改或删除故事文件时，目录无需重新加载即可更新。用 `-p` 选择其他端口，用 `--open` 打开浏览器。

要生成可以托管在任何地方的静态网站：

```sh
bunx soroe build     # writes catalog-static/
bunx soroe preview   # serves catalog-static/ to check it
```

托管方法参见[发布](../sharing/publish.md)，所有命令和选项参见 [CLI 参考](../api/cli.md)。

## 没有 Bun 时 {#without-bun}

可以用任何包管理器安装 Soroe。`soroe` 命令是一个小型 Node.js 脚本，它会查找 Bun 并用它运行目录：

```sh
npm i -D @soroe/soroe    && npx soroe dev
pnpm add -D @soroe/soroe && pnpm exec soroe dev
yarn add -D @soroe/soroe && yarn soroe dev
```

它依次使用：`SOROE_BUN` 中的路径；启动它的 Bun；`PATH` 中 1.5.0 或更高版本的 Bun；你自己安装的 `@oven/bun-<os>-<cpu>` 包或 `bun` 包；最后是通过 npm（`npm pack`）下载一次并保存在 `~/.cache/soroe` 中的副本（可以用
`SOROE_CACHE_DIR` 更改位置）。下载内容固定为特定版本，并用 sha512 哈希值校验。设置 `SOROE_DEBUG=1` 可以输出选用了哪个 Bun。

Bun 的二进制文件是可选的 peer dependency，因此包管理器不会自行安装它们：已有 Bun 的项目不会下载用不到的 80 MB。由于没有安装脚本，pnpm 也不会要求你批准。

- 离线的机器：请把 Bun 放在 `PATH` 中，或把 `@oven/bun-<os>-<cpu>` 添加到开发依赖。
- 不支持 Yarn Plug'n'Play（Bun 无法从 zip 文件中读取包）。请在 `.yarnrc.yml` 中设置 `nodeLinker: node-modules`。

## 添加到现有的 Storybook 项目 {#add-it-to-an-existing-storybook-project}

Soroe 读取同样的故事文件。让 `stories` 指向它们，把 `.storybook/preview.ts` 的内容移到 `.soroe/preview.ts`，并更改导入即可。完整步骤见[迁移指南](../migration.md)。

<!-- translated from: 6d96f4d60c03 -->
