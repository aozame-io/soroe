# 常见问题

## 必须安装 Bun 吗？ {#do-i-need-bun}

目录在 Bun 1.5.0 或更高版本上运行，但你不必自己安装：使用 npm、pnpm 或 Yarn 时，`soroe` 命令会使用它找到的 Bun，或只下载一次
（[安装](./get-started/install.md#without-bun)）。

## 为什么 `npx soroe` 或文档中的某个功能不起作用？ {#why-does-npx-soroe-or-a-documented-feature-not-work}

包名是 `@soroe/soroe`，`soroe` 只是命令的名称。请先安装该包，然后在该项目中运行 `bunx soroe` 或 `npx soroe`。

如果命令可以运行，但提示某个选项未知，那么该页面描述的可能是比你的版本更新的功能，参见[更新内容](./whats-new.md)。

## 为什么这么快？ {#why-is-it-fast}

解析、打包和提供服务都由 Bun 原生完成；为故事文件建立索引时不会运行它们；开发服务器只重新构建你更改的文件；目录界面体积很小。小型目录的静态构建不到一秒
（[测量结果](../../README.md#speed)）。

## 可以使用我的 Storybook 故事吗？ {#can-i-use-my-storybook-stories}

可以。支持 CSF 3、CSF 2 的函数故事和 CSF Factories，id 和 URL 也相同。参见[从 Storybook 迁移](./migration.md)。

## 支持哪些 UI 库？ {#which-ui-libraries-are-supported}

支持 React、Preact、Vue 3、Svelte 5、Lit、Angular、hono/jsx 和纯 HTML / Web Components，以及 Next.js、Nuxt、SvelteKit、Astro、React Router 和 TanStack Start 项目（[框架](./get-started/frameworks/index.md)）。其他库可以
通过[自定义渲染器](./api/renderer.md)添加。

## 为什么某个 prop 没有控件？ {#why-does-a-prop-have-no-control}

控件由 arg 的值、`argTypes` 以及 meta 的 `component` 的类型决定。如果无法读取 props（[读取的内容](./writing-docs/autodocs.md#docgen)），请在 `args` 中为该 arg 赋值，或在 `argTypes` 中
描述它（[控件](./essentials/controls.md)）。函数没有可选的值，它的行里有一个可以[编写 JavaScript](./essentials/controls.md#writing-javascript-for-a-function) 的输入框。

## 我的故事没有出现在侧边栏中 {#my-story-does-not-appear-in-the-sidebar}

请检查：文件是否与配置中的 `stories` 匹配；该导出是否被 `excludeStories` 排除；是否带有 `!dev`，或配置了 `hideFromSidebar` 的标签。`title` 必须是普通字符串，而不能是计算得出的
值。

## Vue 或 Svelte 文件无法编译 {#a-vue-or-svelte-file-does-not-compile}

如果构建因 `no plugin compiles .vue files`（或 `.svelte`）而停止，说明没有设置编译这些文件的插件。请在项目文件夹的 `bunfig.toml` 中添加插件：`@soroe/soroe/plugins/vue` 或 `@soroe/soroe/plugins/svelte`（[Vue](./get-started/frameworks/vue.md)、
[Svelte](./get-started/frameworks/svelte.md)）。新项目中，`soroe init` 会写入这个文件。

## Soroe 会收集遥测数据吗？ {#does-soroe-collect-telemetry}

不会。不会向任何地方发送任何数据。

## 目录界面可以翻译吗？ {#can-the-catalog-ui-be-translated}

界面提供英文、日文和简体中文，并跟随浏览器的语言。参见[语言](./configure/features-and-behavior.md#language)。故事本身可以用 [i18n 插件](./addons/bundled/i18n.md)切换区域设置。

## 如何报告 bug？ {#how-do-i-report-a-bug}

请在 GitHub 上[提交 issue](https://github.com/aozame-io/soroe/issues/new/choose)，使用英文或日文均可。也欢迎在那里提出功能需求，
或反馈与 Storybook 的差异。Soroe 目前由一个人开发，暂不接受 pull request。

安全问题请不要提交 issue，而是按照 [SECURITY.md](../../SECURITY.md) 中的说明私下报告。

<!-- translated from: 369d86abf216 -->
