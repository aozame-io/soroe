# API 参考

| 参考                                    | 内容                                                      |
| --------------------------------------- | --------------------------------------------------------- |
| [主配置](./main-config.md)              | `soroe.config.ts` 的所有选项                              |
| [预览](./preview.md)                    | `.soroe/preview.ts` 可以导出的内容                        |
| [CSF](./csf.md)                         | meta 和故事的字段                                         |
| [Parameters](./parameters.md)           | Soroe 及其自带插件读取的所有 parameters                   |
| [ArgTypes](./arg-types.md)              | `argTypes` 的所有字段                                     |
| [文档块](../writing-docs/doc-blocks.md) | `@soroe/soroe/blocks` 的块                                |
| [CLI](./cli.md)                         | `soroe` 的命令和选项                                      |
| [可移植故事](./portable-stories.md)     | `composeStories`、`composeStory`、`setProjectAnnotations` |
| [渲染器](./renderer.md)                 | 为其他 UI 库编写渲染器                                    |
| [插件 API](../addons/addons-api.md)     | `@soroe/soroe/manager`、`@soroe/soroe/preview-api`、事件  |

## 包的入口 {#package-entry-points}

| 导入                                                   | 内容                                                                                              | Storybook 中的对应项                  |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `@soroe/soroe`                                         | `defineConfig`、`definePreview`、类型（`Meta`、`StoryObj`、`Preview` 等）、`composeStories`、`sb` | `storybook`、`@storybook/<framework>` |
| `@soroe/soroe/test`                                    | `expect`、`fn`、`spyOn`、`userEvent`、`within`、`screen`、`waitFor`、查询方法、`mocked`           | `storybook/test`                      |
| `@soroe/soroe/preview-api`                             | 预览 hook、`addons.getChannel()`                                                                  | `storybook/preview-api`               |
| `@soroe/soroe/manager`                                 | 管理器 API、hook、UI 辅助函数                                                                     | `storybook/manager-api`               |
| `@soroe/soroe/theming`                                 | `create`、`themes`                                                                                | `storybook/theming`                   |
| `@soroe/soroe/core-events`                             | 事件名称                                                                                          | `storybook/internal/core-events`      |
| `@soroe/soroe/viewport`                                | `INITIAL_VIEWPORTS`、`MINIMAL_VIEWPORTS`                                                          | `storybook/viewport`                  |
| `@soroe/soroe/highlight`                               | 高亮事件                                                                                          | `storybook/highlight`                 |
| `@soroe/soroe/blocks`                                  | 用于 MDX 的文档块                                                                                 | `@storybook/addon-docs/blocks`        |
| `@soroe/soroe/vitest`                                  | Vitest 插件                                                                                       | `@storybook/addon-vitest`             |
| `@soroe/soroe/bun-test`                                | `testAllStories`、`testStories`                                                                   | —                                     |
| `@soroe/soroe/playwright`                              | `gotoStory`（用于 Playwright 测试）                                                               | —                                     |
| `@soroe/soroe/<renderer>`                              | `react`、`preact`、`vue`、`svelte`、`lit`、`hono`、`vanilla` 渲染器                               | `@storybook/<renderer>`               |
| `@soroe/soroe/plugins/vue`、`/plugins/svelte`          | 处理 `.vue` 和 `.svelte` 的 Bun 插件                                                              | —                                     |
| `@soroe/soroe/nextjs`、`/nuxt`、`/sveltekit`、`/astro` | 框架预设、插件和模拟                                                                              | `@storybook/nextjs` 等                |
| `@soroe/soroe/addons/*`                                | 自带插件                                                                                          | 各插件包                              |
| `@soroe/soroe/storybook-compat`                        | 用于 Storybook 插件预览代码的 Bun 插件                                                            | —                                     |

`@soroe/soroe` 本身导出的 `fn`、`find`、`type`、`waitFor`、`assert` 和 `sleep` 是为兼容而保留的旧辅助函数。在新代码中，请像使用 `storybook/test` 一样，使用
`@soroe/soroe/test` 中的函数。

<!-- translated from: f1e4182851c6 -->
