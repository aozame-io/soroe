# 快速开始

Soroe 是一个工作台，用于在你的应用之外单独构建和审查 UI 组件。你把组件的每个值得关注的状态描述为一个**故事**，Soroe 就会为你生成可以浏览的目录：列出所有组件的侧边栏、渲染所选故事的画布，以及用来
更改输入、观察事件、运行交互测试和检查无障碍的面板。

![任务应用组件的目录，显示仪表盘页面及其控件](../../images/zh/overview-light.webp)

想看实际操作，请观看[视频导览](./video-tour.md)。

它在 [Bun](https://bun.sh) 上运行。打包、转译和提供服务都由 Bun 完成，因此小型目录的静态构建不到一秒，开发服务器也几乎能立即反映保存的文件。故事使用 Component Story Format（CSF），与 Storybook 的
格式相同，因此大多数现有故事无需改动即可使用（参见[从 Storybook 迁移](../migration.md)）。

## 接下来 {#where-to-go-next}

| 页面                               | 你将了解                                                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| [安装](./install.md)               | 把 Soroe 添加到项目并启动开发服务器                                                                                                        |
| [什么是故事？](./whats-a-story.md) | 编写最初的故事，了解 args 如何变成渲染结果                                                                                                 |
| [浏览故事](./browse-stories.md)    | 熟悉目录：侧边栏、画布、工具栏和面板                                                                                                       |
| [框架](./frameworks/index.md)      | 设置 React、Preact、Vue、Svelte、Lit、Angular、hono/jsx 或纯 HTML，以及 Next.js、Nuxt、SvelteKit、Astro、React Router、TanStack Start 项目 |

之后，[编写故事](../writing-stories/index.md)深入介绍故事格式，[编写文档](../writing-docs/index.md)把故事变成文档，[编写测试](../writing-tests/index.md)说明如何把同样的故事变成测试。

## 所需环境 {#what-you-need}

- Bun 1.5.0 或更高版本。也可以用 npm、pnpm 或 Yarn 安装 Soroe：如果找不到合适的 Bun，`soroe` 命令会在首次运行时下载一个（参见[安装](./install.md#without-bun)）。
- 某个受支持的 UI 库，或者完全不使用库（也可以使用纯 HTML 字符串、DOM 节点和 Web Components）。
- Chrome 或 Chromium，仅 `soroe test`（以无头方式渲染所有故事）需要。

<!-- translated from: 084e7daef8f2 -->
