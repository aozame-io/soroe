# Soroe 文档

这些页面也可以在网站上阅读：<https://aozame-io.github.io/soroe/zh/>。另有[英文](../README.md)和[日文](../ja/README.md)版本。

Soroe 是一个 Bun 原生的工作台，用于独立地构建、记录和测试 UI 组件。它读取 Component Story Format 文件，因此为 Storybook 编写的故事几乎不用改动
就能使用。

## 快速开始

- [介绍](./get-started/index.md)
- [安装](./get-started/install.md)
- [更新内容](./whats-new.md)：0.1.0-alpha.9 相对于 0.1.0-alpha.8 新增的功能，以及安装方法
- [什么是故事？](./get-started/whats-a-story.md)
- [浏览故事](./get-started/browse-stories.md)
- [在线示例](./examples.md)
- [目录展示](./gallery.md)
- [框架](./get-started/frameworks/index.md)：[React](./get-started/frameworks/react.md)、
  [Preact](./get-started/frameworks/preact.md)、[Vue](./get-started/frameworks/vue.md)、
  [Svelte](./get-started/frameworks/svelte.md)、[Lit](./get-started/frameworks/lit.md)、
  [Angular](./get-started/frameworks/angular.md)、
  [hono/jsx](./get-started/frameworks/hono.md)、[HTML 与 Web Components](./get-started/frameworks/html.md)、
  [Next.js](./get-started/frameworks/nextjs.md)、[Nuxt](./get-started/frameworks/nuxt.md)、
  [SvelteKit](./get-started/frameworks/sveltekit.md)、[Astro](./get-started/frameworks/astro.md)、
  [React Router](./get-started/frameworks/react-router.md)、
  [TanStack Router 和 TanStack Start](./get-started/frameworks/tanstack-react.md)

## 编写故事

- [如何编写故事](./writing-stories/index.md)
- [Args](./writing-stories/args.md)
- [Parameters](./writing-stories/parameters.md)
- [装饰器](./writing-stories/decorators.md)
- [play 函数](./writing-stories/play-function.md)
- [加载器](./writing-stories/loaders.md)
- [标签](./writing-stories/tags.md)
- [组件命名与层级](./writing-stories/naming-components-and-hierarchy.md)
- [多个组件的故事](./writing-stories/stories-for-multiple-components.md)
- [模拟数据和模块](./writing-stories/mocking-data-and-modules/index.md)：
  [网络请求](./writing-stories/mocking-data-and-modules/mocking-network-requests.md)、
  [模块](./writing-stories/mocking-data-and-modules/mocking-modules.md)、
  [provider](./writing-stories/mocking-data-and-modules/mocking-providers.md)
- [搭建页面（Compose screens）](./writing-stories/compose-screens.md)
- [CSF Factories](./writing-stories/csf-factories.md)
- [TypeScript](./writing-stories/typescript.md)

## 编写文档

- [概述](./writing-docs/index.md)
- [Autodocs](./writing-docs/autodocs.md)
- [MDX](./writing-docs/mdx.md)
- [Markdown 页面](./writing-docs/markdown.md)
- [文档块](./writing-docs/doc-blocks.md)
- [“代码”面板](./writing-docs/code-panel.md)
- [页面流程图](./writing-docs/screen-flows.md)
- [幻灯片](./writing-docs/slides.md)

## 测试

- [如何测试 UI](./writing-tests/index.md)
- [交互测试](./writing-tests/interaction-testing.md)
- [无障碍测试](./writing-tests/accessibility-testing.md)
- [视觉测试](./writing-tests/visual-testing.md)
- [Baseline 检查](./writing-tests/baseline.md)
- [测试覆盖率](./writing-tests/test-coverage.md)
- [在 CI 中测试](./writing-tests/in-ci.md)
- [Vitest 和 bun test](./writing-tests/integrations/vitest.md)
- [在单元测试中使用故事](./writing-tests/integrations/stories-in-unit-tests.md)
- [在端到端测试中使用故事](./writing-tests/integrations/stories-in-end-to-end-tests.md)

## 分享

- [概述](./sharing/index.md)
- [发布](./sharing/publish.md)
- [嵌入](./sharing/embed.md)
- [粘贴到其他地方的链接](./sharing/links.md)
- [组合](./sharing/composition.md)
- [比较更改前后](./sharing/compare.md)

## AI

- [清单](./ai/manifests.md)
- [代理工具](./ai/tools.md)
- [代理技能](./ai/skills.md)
- [MCP 服务器](./ai/mcp.md)

## 基本功能

- [概述](./essentials/index.md)
- [操作](./essentials/actions.md)
- [Backgrounds](./essentials/backgrounds.md)
- [颜色拾取器](./essentials/color-picker.md)
- [控件](./essentials/controls.md)
- [Highlight](./essentials/highlight.md)
- [Measure 与 Outline](./essentials/measure-and-outline.md)
- [主题](./essentials/themes.md)
- [工具栏与 globals](./essentials/toolbars-and-globals.md)
- [视口](./essentials/viewport.md)

## 配置

- [概述](./configure/index.md)
- [样式与 CSS](./configure/styling-and-css.md)
- [图片、字体和资源](./configure/images-and-assets.md)
- [环境变量](./configure/environment-variables.md)
- [使用 Vite 的项目](./configure/vite.md)
- [故事布局与渲染](./configure/story-layout.md)
- [侧边栏与 URL](./configure/sidebar-and-urls.md)
- [功能与行为](./configure/features-and-behavior.md)
- [界面主题](./configure/theming.md)
- [ESLint 插件](./configure/integration/eslint-plugin.md)

## 插件

- [使用插件](./addons/index.md)
- 自带插件：[区域设置](./addons/bundled/i18n.md)、[伪类状态](./addons/bundled/pseudo-states.md)、
  [DevTools](./addons/bundled/devtools.md)、[绘制](./addons/bundled/draw.md)、
  [图钉备注](./addons/bundled/pin-notes.md)、[导出](./addons/bundled/export.md)、
  [链接](./addons/bundled/links.md)、[设计稿](./addons/bundled/design.md)、
  [标签徽章](./addons/bundled/tag-badges.md)、[深色模式](./addons/bundled/dark-mode.md)、
  [React Router](./addons/bundled/react-router.md)、
  [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md)、[react-i18next](./addons/bundled/react-i18next.md)、
  [RTL](./addons/bundled/rtl.md)
- [编写插件](./addons/writing-addons.md)
- [插件类型](./addons/addon-types.md)
- [插件 API](./addons/addons-api.md)
- [编写预设](./addons/writing-presets.md)
- [Storybook 插件（兼容模式）](./addons/storybook-addons.md)

## API 参考

- [概述与入口](./api/index.md)
- [主配置](./api/main-config.md)
- [预览](./api/preview.md)
- [CSF](./api/csf.md)
- [Parameters](./api/parameters.md)
- [ArgTypes](./api/arg-types.md)
- [CLI](./api/cli.md)
- [可移植故事](./api/portable-stories.md)
- [渲染器](./api/renderer.md)

## 绘图

- [绘图编辑器](./diagram.md)
- [绘图应用](./diagram-app.md)

## Najimu（原 Soroe UI）

源自 Soroe 自身界面的组件，也是可用于你自己应用的组件库。它原名 Soroe UI，现在叫 [Najimu](https://aozame-io.github.io/najimu/zh/)，有自己的仓库、指南和包。

## 更多

- [从 Storybook 迁移](./migration.md)
- [常见问题](./faq.md)

## 面向贡献者

以下页面用日文编写：

- [PLAN.md](../PLAN.md)：设计决策
- [STORYBOOK-PARITY.md](../STORYBOOK-PARITY.md)：与 Storybook 的逐项功能对比
- [ACCESSIBILITY.md](../ACCESSIBILITY.md)：Soroe 自身界面满足 WCAG 2.2 AA 的情况，逐条记录
- [RELEASE.md](../RELEASE.md)：向 npm 发布版本的步骤
- [MERGE.md](../MERGE.md)：拉取请求合并到 main 之前必须满足的条件
- [TEST-QUALITY.md](../TEST-QUALITY.md)：通过故意改坏代码来检查测试能否发现错误的记录
- [AI-AGENTS.md](../AI-AGENTS.md)：对 Storybook 及类似工具为 AI 代理提供的功能的调查
- [_translations.md](../_translations.md)：如何让日文和中文页面保持最新

这些页面中的所有代码示例都经过类型检查、构建和运行（`mise run docs:check`，以及在 Chrome 中运行的 `mise run test:docs`）。示例基于
[`_fixture/`](../_fixture/README.md) 中的小项目编写，约定见 `scripts/docsSnippets.ts`。`images/` 中的截图用 `mise run docs:screenshots` 从示例目录
生成。

<!-- translated from: 139f5df8d861 -->
