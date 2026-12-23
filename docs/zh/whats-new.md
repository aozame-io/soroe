# 更新内容

这些页面描述的是当前源代码，可能比 npm 上的版本更新。标有“0.0.2 之后新增”的章节需要 0.0.3，或 0.1.0-alpha.1 及更高版本；标有“0.1.0-alpha.1 之后新增”的章节需要 0.0.3，或 0.1.0-alpha.2 及更高版本；标有“0.0.3 之后新增”或“0.1.0-alpha.3 之后新增”的章节需要 0.1.0-alpha.4 或更高版本；标有“0.1.0-alpha.4 之后新增”的章节需要 0.1.0-alpha.5 或更高版本。这些都是用 `@alpha` 安装的预发布版本。普通安装得到的是 0.0.3：

```sh
bun add -d @soroe/soroe         # 0.0.3
bun add -d @soroe/soroe@alpha   # 0.1.0-alpha.5
```

要查看你使用的版本以及 npm 上的版本：

```sh
bunx soroe --version
npm view @soroe/soroe dist-tags
```

要阅读某个已发布版本的文档，请打开对应的标签：[0.0.3 的文档](https://github.com/aozame-io/soroe/tree/v0.0.3/docs)。各版本的发布说明见
[GitHub Releases](https://github.com/aozame-io/soroe/releases)。

## 0.1.0-alpha.5 {#010-alpha5}

自 0.1.0-alpha.4 以来的新增内容：

- [列出 pull request 更改的故事的页面](./sharing/compare.md#the-stories-that-changed)：用 `soroe build --review <ref>` 加到构建好的目录中
- 在视口菜单中选择设备后，其尺寸固定不变。选择**自定义尺寸**即可[更改](./essentials/viewport.md#any-size)
- 通过 `componentLocale: 'browser'`，在首次访问时[以访问者的语言显示组件](./configure/features-and-behavior.md#language)
- 不再横向滚动的[工具栏](./get-started/browse-stories.md#toolbar)：放不下的工具收进一个按钮，浅色和深色主题按一下即可切换，文档页也有与故事相同的工具栏
- 插件可以用 `experimental_manifests` [向构建中添加自己的数据](./addons/writing-presets.md#adding-manifests)，也可以用 `stories` 添加[自己的故事文件](./addons/writing-presets.md)
- 插件可以用 `storyFrame()` 和 `walkPlay()` [在单独的框架中显示故事](./addons/addons-api.md)，并停在任意一步交互
- 搜索出几千个故事，或侧边栏全部展开时，也能立即显示
- Soroe UI 的 [`Tree`](./ui/components/data.md) 可以自行绘制行的内容，也能显示几千个项目
- 即使故事中途重新渲染（例如用 `useArgs` 更改自己的 args），`soroe test` 也会把 [play 函数](./writing-stories/play-function.md)执行到底。以前其余部分会被跳过，而测试仍算通过
- [视觉测试](./writing-tests/visual-testing.md#what-is-captured)也会截取 `<body>` 中的对话框、菜单和提示消息
- [文档页面](./writing-docs/autodocs.md)会跟随目录界面的浅色或深色主题，跟随界面的故事背后的页面也是如此。深色主题下加载目录时不再闪白
- 背景工具中的灰色改名为“浅灰色”和“深灰色”，不再容易与[深色模式](./addons/bundled/dark-mode.md)混淆
- [自定义 Soroe UI 的外观](./ui/theming.md#your-own-colors)：用 `UiProvider` 的 `tokens` 设置颜色、圆角、大小和字体，
  用 `size` 和 `accent` 修改[单个组件](./ui/theming.md#change-one-component)
- [让故事等待](./writing-tests/interaction-testing.md#choose-when-interactions-run)你来运行交互：用交互面板中的开关设置
- 切换故事更快；在双核 CPU 的机器上，`soroe test` 用时更短

修复：

- 标题为日文的组件，其 props 和故事不再从[清单](./ai/manifests.md)和 [MCP 服务器](./ai/mcp.md)中缺失
- [属性表](./writing-docs/autodocs.md)现在能读取类型参数带默认值的 props
- 重新加载目录后，[MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md) 的模拟始终生效。以前部分请求会发到真实网络
- 文档页上也有[主题](./essentials/themes.md)菜单；在[伪类状态](./addons/bundled/pseudo-states.md)菜单中选择时，菜单不再关闭

有两个插件已在源代码中，但尚未发布到 npm：[Baseline 检查](./writing-tests/baseline.md)和[页面流程图](./writing-docs/screen-flows.md)。

## 0.1.0-alpha.4 {#010-alpha4}

自 0.0.3 以来的新增内容：

- [在文档和说明中搜索](./get-started/browse-stories.md#search-in-docs-and-descriptions)：侧边栏的搜索还能找到 MDX 和 Markdown 页面的文字、组件、属性和标签，点击即可打开对应位置
- [Soroe UI](./ui/index.md)：Soroe 自己的界面所使用的组件，可用于 React、Preact 和 hono/jsx 应用，包名为 `@soroe/ui`
- 同样可用于这三个框架的[图标](./ui/icons.md)，每个图标是一个组件，包名为 `@soroe/icons`
- [比较每个故事更改前后的样子](./sharing/compare.md)：滑块、并排或差异视图
- [任意视口尺寸](./essentials/viewport.md#any-size)：拖动预览的边缘，输入宽度和高度，并可锁定宽高比
- 视口菜单中新增从手机到显示器的[真实设备](./essentials/viewport.md#device-lists)
- [设备边框](./essentials/viewport.md#device-frame)：把故事放进手机、平板、笔记本电脑或显示器中查看
- [设备角度](./essentials/viewport.md#angle)：拖动带边框的设备来改变角度
- Measure 中的[标尺](./essentials/measure-and-outline.md#rulers)：拖动测量、两个元素的间距、参考线
- [颜色拾取器](./essentials/color-picker.md)：同时显示匹配的 CSS 变量和对比度
- [手机和平板电脑](./get-started/browse-stories.md#phones-and-tablets)：可从底部栏打开侧边栏和插件面板，触摸屏上的按钮更大
- 目录中的所有操作都可以只用[键盘](./get-started/browse-stories.md)完成：从侧边栏的方向键，到[高亮元素](./essentials/highlight.md)的菜单
- MDX 中[指向其他页面的链接](./writing-docs/mdx.md#links-to-other-pages)：写作 `?path=/docs/…`
- 目录界面采用新字体，并可[换成自己的字体](./configure/theming.md#fonts)
- [`soroe build --check`](./api/cli.md#check-the-build)：不写出文件，只检查目录能否构建
- 在设置页面中，可以与目录界面分开选择[组件的语言和浅色 / 深色](./configure/features-and-behavior.md#theme)
- 目录的打开和构建更快，有数千个故事时搜索也更流畅

修复：

- 遇到不会结束的故事后，`soroe test` 仍会运行其余故事

## 0.0.3 {#003}

预发布版本 [0.1.0-alpha.1](#010-alpha1)、[0.1.0-alpha.2](#010-alpha2) 和 [0.1.0-alpha.3](#010-alpha3) 中的全部新增内容（见下文列表），现已包含在默认版本中。

自 0.1.0-alpha.3 以来的修复：

- 在 `tsconfig.json` 中将 `jsx` 设为 `react` 或使用 `jsxFactory` 的项目里，故事现在可以正常渲染

## 0.1.0-alpha.3 {#010-alpha3}

自 0.1.0-alpha.2 以来的变更：

### 目录的界面 {#the-catalogs-ui}

- 文字和图标更大，侧边栏更宽
- 工具栏中的背景、视口等列表各自成为一个按钮，并支持键盘操作
- 在较窄的窗口中，[侧边栏初始为关闭状态](./get-started/browse-stories.md#sidebar)，并且始终有按钮可以重新打开它
- 在大型目录中，侧边栏的展开和选择更快，并保持键盘焦点
- [没有分组的标题](./configure/sidebar-and-urls.md#roots)排在侧边栏最前面
- 搜索只匹配标题和故事名称，不再匹配标签；直接输入 `Forms/Button` 也能找到

### 修复 {#fixed}

- [URL 中的 args](./writing-stories/args.md#args-in-the-url) 保持原有类型，链接中未提及的 globals 也保留原值
- 已移除的 args 不会在重新挂载或保存文件后恢复
- 区域设置菜单和 [`parameters.pseudo`](./addons/bundled/pseudo-states.md) 在文档页上也能生效
- 导出名不是 ASCII 的故事（如 `export const 通常`），其 `name`、`tags` 和 `play` 现在有效
- 通过 index 文件导入的组件，其说明现在会显示在 args 表中

## 0.1.0-alpha.2 {#010-alpha2}

自 0.1.0-alpha.1 以来新增：

- 侧边栏中的[测试小组件](./writing-tests/index.md#the-testing-widget)：运行所有故事或某一行的测试，支持监听模式和覆盖率
- 开发服务器运行时新增的故事文件无需重启即可打开
- [Less 和 Stylus](./configure/styling-and-css.md#less-and-stylus)
- [Vue 和 Svelte 组件中](./configure/styling-and-css.md#styles-in-vue-and-svelte-components)的 `<style lang="scss">` 及其他样式语言
- 在开发服务器上，对故事组件内部的组件以及 Svelte 组件 `<style>` 的编辑会立即显示
- Nuxt：[项目自己的 `nuxt.config`](./get-started/frameworks/nuxt.md#your-projects-nuxt)，包括其模块、层和自动导入
- [DevTools 插件](./addons/bundled/devtools.md)：所指元素的样式和对比度、深色模式、减少动态效果、打印样式、放慢动画，以及“控制台”面板
- [文档页上的控件](./writing-docs/autodocs.md#args-table)：在阅读说明的地方直接更改第一个故事的 args，MDX 中的 `<Controls>` 块也支持
- “无障碍”面板中的[通过和无法判定列表](./writing-tests/accessibility-testing.md#seeing-the-problem)
- 视口工具的[设备列表](./essentials/viewport.md#device-lists)
- 单元测试中的 [`Story.run()`](./api/portable-stories.md#running-a-story)，支持加载器和完整的 play 上下文
- [私有目录](./sharing/composition.md#private-catalogs)，侧边栏中有登录按钮
- [RTL 插件](./addons/bundled/rtl.md)，对应 `storybook-addon-rtl`

## 0.1.0-alpha.1 {#010-alpha1}

自 0.0.2 以来新增：

### 目录 {#in-the-catalog}

- [保存“控件”面板中的值](./essentials/controls.md#saving-changes-to-the-story-file)：写入故事文件，或据此新建故事
- 根据 git diff 在[你改动过的故事上显示标记](./get-started/browse-stories.md#sidebar)，以及
  [侧边栏每一行的菜单](./get-started/browse-stories.md#the-row-menu)
- 用 [`docs.story`](./writing-docs/autodocs.md#customizing-the-page) 在文档页中以独立的 iframe 显示故事，用
  [`docs.codePanel`](./writing-docs/code-panel.md#hiding-the-tab) 隐藏“代码”标签页
- [插件面板上的按钮](./get-started/browse-stories.md#addon-panel)，可将面板移到右侧或隐藏
- [日文和简体中文](./configure/features-and-behavior.md#language)的界面
- `storySort` 按照与 Storybook 11 [相同的规则](./configure/sidebar-and-urls.md)排列侧边栏

### 框架与样式 {#frameworks-and-styles}

- [用 Svelte 编写的故事](./get-started/frameworks/svelte.md#writing-stories-in-svelte)（`*.stories.svelte`）
- [Svelte 组件和自定义元素](./writing-docs/autodocs.md#docgen)的 args 表，以及对应元素的
  [插槽、part 和 CSS 属性的 arg 名称](./get-started/frameworks/lit.md#args)
- [Sass](./configure/styling-and-css.md#sass) 和 [PostCSS](./configure/styling-and-css.md#postcss)
- Next.js：[`next.config`](./get-started/frameworks/nextjs.md#nextconfig)、Styled JSX，以及在构建时获取的
  [Google Fonts](./get-started/frameworks/nextjs.md#fonts)
- SvelteKit 3 的 `$app/env`、`$app/manifest` 和 `static/` 中的文件（[SvelteKit](./get-started/frameworks/sveltekit.md)）
- React 的[严格模式](./get-started/frameworks/react.md#strict-mode)

### 测试 {#testing}

- [按主题、区域设置或视口分别运行 Vitest](./writing-tests/integrations/vitest.md#once-per-theme-locale-or-viewport)
- [未处理的错误](./writing-tests/interaction-testing.md#unhandled-errors)会使故事失败

### AI 代理 {#ai-agents}

- [`soroe tools`](./ai/tools.md)、[代理技能](./ai/skills.md)和 [MCP 服务器](./ai/mcp.md)

### 配置与插件 {#configuration-and-addons}

- [`--config-dir`](./api/cli.md#a-config-folder) 和 [`--preview-only`](./api/cli.md#preview-only)
- [故事索引器](./api/main-config.md#story-indexers)和 [`security`](./api/main-config.md#security) 选项
- 自动组合[依赖包的目录](./sharing/composition.md#catalogs-of-your-dependencies)
- 自带的 [MSW 插件](./writing-stories/mocking-data-and-modules/mocking-network-requests.md)。使用 0.0.2 时，请按照
  [该版本的文档](https://github.com/aozame-io/soroe/blob/v0.0.2/docs/writing-stories/mocking-data-and-modules/mocking-network-requests.md)
  安装 `msw-storybook-addon`
- 标签徽章的[工具提示和 MDX 块](./addons/bundled/tag-badges.md#tooltips)
- [在开发服务器中运行的插件代码](./addons/writing-presets.md#running-in-the-dev-server)

<!-- translated from: df14e17df1cf -->
