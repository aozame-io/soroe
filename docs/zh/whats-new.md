# 更新内容

这些页面描述的是当前源代码，可能比 npm 上的版本更新。页面中标有“0.0.2 之后新增”“0.0.3 之后新增”“0.0.4 之后新增”，以及“0.1.0-alpha.1 之后新增”到“0.1.0-alpha.5 之后新增”的章节，其功能都已包含在 0.0.5 中。普通安装得到的是 0.0.5：

```sh
bun add -d @soroe/soroe
```

要查看你使用的版本以及 npm 上的版本：

```sh
bunx soroe --version
npm view @soroe/soroe dist-tags
```

要阅读某个已发布版本的文档，请打开对应的标签：[0.0.5 的文档](https://github.com/aozame-io/soroe/tree/v0.0.5/docs)。各版本的发布说明见
[GitHub Releases](https://github.com/aozame-io/soroe/releases)。

## 0.0.5 {#005}

预发布版本 [0.1.0-alpha.7](#010-alpha7) 中的全部新增内容（见下文列表），现已包含在默认版本中。它可以在 Windows 上运行，并包含 [Angular](./get-started/frameworks/angular.md) 和 Soroe UI 的新组件。

如果你的应用在使用 Soroe UI 0.0.4，有些 props 改了名称：见 [0.1.0-alpha.7](#010-alpha7) 的“变更”。

自 0.1.0-alpha.7 以来的新增内容：

- [并排显示所有组件的页面](./get-started/browse-stories.md#see-components-side-by-side)现在也跟随 Rendering 菜单中的[浏览器缩放](./addons/bundled/devtools.md#text-size-and-browser-zoom)，此前它已跟随文字大小
- 指南中可以看到各项功能的画面：新增 42 张英文、日文和中文的截图，以及 6 段短视频

变更：

- 工具栏的[渲染时间](./configure/features-and-behavior.md#render-time)仅在目录的设置中开启后显示

修复：

- 文件名中带有 `#`、`?` 或 `%` 的故事文件现在可以在构建好的目录中加载
- `argTypes` 中一个格式错误的条目不再使其他条目消失；`options` 不是列表时不再破坏控件面板
- 没有默认导出的故事文件会报告为错误，与 Storybook 一致。索引中的语法错误会给出行号和列号
- 错误的 CLI 选项只用一行报告，不再输出堆栈跟踪
- 对屏幕阅读器来说，插件面板现在是所选标签页的标签面板
- 开发服务器重启后，一直开着的页面会自行重新加载，并收到之后的保存
- 点击故事时，侧边栏的菜单会关闭
- 目录打开的瞬间，侧边栏不再短暂显示“未找到故事”

有三个插件已在源代码中，但尚未发布到 npm：[Baseline 检查](./writing-tests/baseline.md)、[页面流程图](./writing-docs/screen-flows.md)和[搭建页面](./writing-stories/compose-screens.md)。

## 0.1.0-alpha.7 {#010-alpha7}

自 0.0.4 以来的新增内容：

- 支持 [Angular](./get-started/frameworks/angular.md)：可以为 Angular 组件编写故事，包括参数表、装饰器和工作区的设置
- Windows：`soroe build`、`dev` 和 `test` 可以在 Windows 上运行，`soroe test --changed` 也能在 Windows 上找到有变更的故事
- [控件中的对象和数组](./essentials/controls.md)与 Storybook 一样以树形显示：可以就地编辑值、添加和删除条目，或切换为 JSON 文本
- 动作面板可以[以树形展开调用的参数](./essentials/actions.md#opening-the-arguments)，展开的层数由 `parameters.actions.expandLevel` 决定
- 侧边栏的搜索框为空时，会列出[最近打开的条目](./get-started/browse-stories.md)
- 无法加载的 [`refs` 目录](./sharing/composition.md)会显示在侧边栏的树下方，并带有 **Try again** 按钮
- [`<Canvas withToolbar>`](./writing-docs/doc-blocks.md) 新增了从头重新渲染故事的按钮
- Soroe UI 新增 17 个组件：[`ButtonGroup`](./ui/components/buttons.md#buttons-that-belong-together)、[`ChoiceCard`](./ui/components/choosing.md#choices-as-cards)、[`TreeSelect`](./ui/components/choosing.md#one-out-of-a-tree)、[`Rating`](./ui/components/choosing.md#a-rating)、[`TimeSelect` 和 `MonthSelect`](./ui/components/dates.md#a-time-or-a-month-from-a-list)、[`AvatarGroup`](./ui/components/data.md#several-people)、[`Stat`](./ui/components/data.md#numbers-that-matter)、[`Timeline` 和 `RelativeTime`](./ui/components/data.md#what-happened-and-when)、[`Highlight`](./ui/components/data.md#words-that-were-searched-for)、[`ProgressCircle`](./ui/components/feedback.md#progress-as-a-ring)、[`Splitter`](./ui/components/layout.md#two-parts-with-a-line-to-drag)、[`AspectRatio`](./ui/components/layout.md#a-box-that-keeps-its-shape)、[`ContextMenu`](./ui/components/overlays.md#the-same-actions-on-a-right-click)、[`HoverCard`](./ui/components/overlays.md#a-card-below-a-link)和 [`InlineEdit`](./ui/components/text-fields.md#text-that-is-changed-where-it-stands)
- Soroe UI 新增三个较大的组件：在列之间移动卡片的 [`Board`](./ui/components/data.md#cards-in-columns)、像电子表格一样编辑的表格 [`DataGrid`](./ui/components/data.md#a-table-to-edit)、按月、周、日显示日程的 [`Schedule`](./ui/components/dates.md#a-schedule)
- `Schedule` 的日程可以[移动](./ui/components/dates.md#moving-an-event)了：用鼠标拖动，或用手指停留片刻后拖动，或按 Shift 和方向键。传入 `onResize` 后，可以拖动日程的下边缘或按 Alt、Shift 和方向键来[改变长度](./ui/components/dates.md#changing-how-long-an-event-is)
- Soroe UI 新增了一些 props：[`TextField` 中的图标或单位](./ui/components/text-fields.md#an-icon-or-a-unit-in-the-field)、[`Card` 的各个部分](./ui/components/layout.md#the-parts-of-a-card)、`Notice` 的标题和关闭按钮、`Avatar` 的尺寸、`Breadcrumbs` 的 `max`、`Progress` 的 `text`、`Skeleton` 的 `shape`，以及 `Tabs` 条目的 `disabled`

变更：

- Soroe UI 对相同的东西使用相同的名称：`ListBox` 用 `onSelect` 代替 `onChange`，`ToolSelect` 用 `labelled` 代替 `showLabel`，`ToolButton` 用 `pressed` 代替 `active`。不再导出 `MenuCheckbox`：请使用带 `checked` 的 `MenuItem`
- [Lit](./get-started/frameworks/lit.md)：模板与 Storybook 一样渲染在 `<div id="root-inner">` 中
- 包中的文件减少了约 320 个：不再包含使用方代码不会读取的类型声明
- Vite 配置中有 `vite-plugin-dts` 时，构建不再对整个项目做类型检查

修复：

- Vue 和 Svelte 组件在更改控件时会保留自身的状态
- 在构建好的目录中，故事的代码现在显示组件的名称
- 现在可以使用 Vue 的 `<style module>`，以及 Nuxt 的 `.client.vue` 和 `.server.vue` 文件
- Next.js：未设置的 `process.env.X` 现在是 `undefined`；目录部署在子文件夹下时，[`<Image src="/logo.svg" />`](./get-started/frameworks/nextjs.md) 也能加载
- Next.js、TanStack、Nuxt 和 SvelteKit 的渲染器不再遗漏其基础渲染器的部分功能
- 读取时会抛出异常的参数不再在记录动作时破坏组件
- hono/jsx：错误旁边不再残留上一个故事。Astro：某个故事失败后构建会继续
- Soroe UI：日期字段和日历会跟随从外部更改的值；在 hono/jsx 中可以重新输入日期；`TimeField` 不再出现水合错误；内层的 `UiProvider` 使用自己语言的文字；打开的 `Dialog` 后面的页面不再滚动
- [图钉备注](./addons/bundled/pin-notes.md)：同一元素上的第二个图钉不再盖住第一个
- 文件夹名称中带有空格或引号的项目现在可以构建
- 像进程管理器那样只向 `soroe` 启动器发送信号时，开发服务器现在会停止
- 打开指向长侧边栏下方故事的链接时，该行会保持可见
- 抛出 `null` 或 `undefined` 的故事会立即失败，而不是超时
- MDX 页面中的代码示例通过 Vite 别名导入时，不再导致构建失败

## 0.0.4 {#004}

预发布版本 [0.1.0-alpha.4](#010-alpha4)、[0.1.0-alpha.5](#010-alpha5) 和 [0.1.0-alpha.6](#010-alpha6) 中的全部新增内容（见下文列表），现已包含在默认版本中。[Soroe UI](./ui/index.md) 及其[图标](./ui/icons.md)也在其中：安装 `@soroe/ui` 和 `@soroe/icons` 时不需要加 `@alpha`。

如果你在使用 0.0.3，请更新：0.0.3 的开发服务器会响应任意主机名，其他网站的页面可以读取它的 `index.json` 和清单。具体变化见 [0.1.0-alpha.6](#010-alpha6) 的“变更”。

自 0.1.0-alpha.6 以来的新增内容：

- [`soroe test --shard 2/4`](./writing-tests/in-ci.md#several-machines) 可以把故事分到多台 CI 机器上同时测试
- 设置 [`core.crossOriginIsolated`](./api/main-config.md) 后，开发服务器会发送 COOP 和 COEP 响应头，供需要 `SharedArrayBuffer` 的故事使用

变更：

- 构建会[保留来自包的组件的 docgen](./writing-tests/in-ci.md#speed)，例如设计系统的组件。这类组件较多的目录，从第二次构建起大约缩短三分之一的时间
- 控件标签页上的数字现在统计带有控件的行数，与 Storybook 一致

修复：

- 取消 play 函数后会立即停止，它按下的按键不再触发目录的快捷键
- 浏览器的后退和前进不再把 args 带到另一个故事
- range 控件现在把带小数的初始值显示在正确的位置
- `refs` 中的目录没有响应时，你自己的故事也会立即显示
- `soroe init` 生成的示例现在在 Vue、Svelte、Astro、Lit、Preact 和 hono 中也能渲染，并把所需的插件和预设写入配置

## 0.1.0-alpha.6 {#010-alpha6}

自 0.1.0-alpha.5 以来的新增内容：

- 支持[使用 Vite 的项目](./configure/vite.md)：`soroe dev`、`build` 和 `test` 会读取项目的 `vite.config.*`，包括别名、`define`、`.env` 文件、CSS 设置和插件。`viteFinal` 的用法与 Storybook 相同
- 框架模式的 [React Router](./get-started/frameworks/react-router.md)，以及 [TanStack Router 和 TanStack Start](./get-started/frameworks/tanstack-react.md)：路由模块可以在故事中运行，每个故事都有自己的路由器
- [在 Node 上运行 Vitest](./configure/vite.md#vitest)：`@soroe/soroe/vitest` 可以直接用 `npx vitest` 运行
- [并排查看组件](./get-started/browse-stories.md#see-components-side-by-side)：一个实时绘制所有组件的页面，跟随工具栏的主题、语言、背景和视口
- [绘制](./addons/bundled/draw.md)：在共享屏幕的评审中，可在故事和文档页面上使用激光笔、画笔、图形、文字、橡皮擦以及撤销和重做
- [图钉备注](./addons/bundled/pin-notes.md)：指向元素，写下需要更改的内容，并将备注复制为 Markdown，交给 pull request 或 AI 代理
- [将设计稿叠加到故事上](./addons/bundled/design.md#laying-the-design-over-the-story)：以半透明或差异的方式，将图片或 Figma 画框叠加到组件上
- 渲染菜单中的[放大文字和浏览器缩放](./addons/bundled/devtools.md#text-size-and-browser-zoom)，按浏览器和手机提供的档位模拟
- `soroe test` 会在故事的[每个模式](./writing-tests/accessibility-testing.md#dark-mode-themes-and-languages)（例如深色或其他语言）下运行 play 函数和无障碍检查
- 即使故事没有 play 函数，`soroe test` 也会因[未处理的错误](./writing-tests/interaction-testing.md#unhandled-errors)判定它失败
- [视觉测试](./writing-tests/visual-testing.md#what-is-captured)会在可见元素带有 `aria-busy="true"` 时等待，并能发现大面积的细微颜色变化
- [多语言的文档页面](./writing-docs/autodocs.md#in-more-than-one-language)：说明、标题和 MDX 页面会跟随工具栏的语言
- 面向 AI 代理：[构建好的目录可以作为 MCP 服务器](./ai/mcp.md#a-built-catalog)，`docs show` 会列出子组件，[测试结果](./ai/tools.md#testing-stories)带有失败所在的文件和行，以及故事的控制台输出
- Soroe UI 新增[应用外层的页面](./ui/components/layout.md#the-page-around-an-app)、[可在任何地方发出的提示消息](./ui/components/feedback.md#a-message-that-goes-away)、[经过你的路由器的链接](./ui/components/navigation.md)、`busy` 按钮，以及表单中每个控件的 `name`
- 插件可以用 [`loadStory()` 和 `createElement()`](./addons/addons-api.md) 在一个故事中绘制另一个故事
- 侧边栏的搜索框新增清除按钮
- [`soroe test --changed`](./writing-tests/in-ci.md#only-what-changed) 只测试与你的更改有关的故事
- [视觉测试报告](./writing-tests/visual-testing.md#reading-the-results)会放大显示细小的变化，并提供把基准图和新截图叠在一起比较的滑块
- 包内附带[类型声明](./writing-stories/typescript.md#type-checking)，`tsconfig.json` 不再需要为 Soroe 做任何设置
- [控件](./essentials/controls.md)更接近 Storybook 11.1：`control: 'file'`、为没有值的 arg 提供“Set boolean”一类的按钮、带时间的日期，以及 `table.subcategory` 和 `table.readonly`
- [文档块](./writing-docs/doc-blocks.md)：`<Canvas withToolbar>` 和 `<Source>` 的更多选项
- [Vue](./get-started/frameworks/vue.md)：用于安装 Pinia 等插件的 `setup()`、通过 args 传入的具名插槽，参数表中还会列出 `defineModel`、插槽和 `defineExpose`

变更：

- 开发服务器只响应 `localhost`、IP 地址和通过 `--host` 指定的名称。其他名称会得到 403：请把反向代理的名称写入 [`core.allowedHosts`](./api/main-config.md#security)。其他网站的页面无法读取它的 `index.json` 和清单
- 输出文件夹包含项目或其中有故事文件时（例如 `-o .` 或 `-o src`），`soroe build` 会停止
- `soroe test` 会[在故事之间还原页面](./writing-tests/interaction-testing.md#the-page-between-stories)：上一个故事留在 `<body>`、存储和滚动位置中的内容不会再影响下一个故事
- `soroe test <文字>` 没有匹配的故事时以 1 退出；`soroe index` 在有故事文件无法索引时也以 1 退出
- 标签、条件 args（`if`）、loader 的顺序和 `mapping` 的行为更接近 Storybook
- 自动文档页面中，第一个故事上方不再有“Primary”标题，与 Storybook 一致

修复：

- 在构建好的目录中，参数表和代码面板现在显示组件的真实名称
- 控件面板较窄时，参数名不再从中间断开
- 以 `definePreview({ tags: ['autodocs'] })` 编写的预览，现在会为每个组件生成文档页面
- 给 `soroe test --maxWorkers` 传入非数字的值时，不再出现一个故事都没运行却报告成功的情况。它接受数字或 `50%` 这样的比例
- 名称类似 `ライト`、`ダーク` 的视觉测试模式不再共用同一个基准图文件。这些模式的基准图会使用新的文件名
- 故事文件中的注释、字符串和 JSX 文字不再被当作代码读取（例如注释里的 `export const`）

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

<!-- translated from: 684d1d3903cd -->
