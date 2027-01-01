# 更新内容

这些页面描述的是当前源代码，可能比 npm 上的版本更新。标有“0.1.1 之后新增”等、以 0.2.0 之前的版本标注的功能，都已包含在 0.2.0 中。普通安装得到的是 0.2.0：

```sh
bun add -d @soroe/soroe
```

要查看你使用的版本以及 npm 上的版本：

```sh
bunx soroe --version
bun info @soroe/soroe dist-tags
```

要阅读某个已发布版本的文档，请打开对应的标签：[0.2.0 的文档](https://github.com/aozame-io/soroe/tree/v0.2.0/docs)。各版本的发布说明见
[GitHub Releases](https://github.com/aozame-io/soroe/releases)。

## 0.2.0 {#020}

从 0.1.1 更新时，请先确认以下三项，你的项目可能需要修改：

- **如果你的故事直接从 `@soroe/soroe` 导入测试辅助函数，就需要修改。** 这些旧的辅助函数已被移除。请改为从
  [`@soroe/soroe/test`](./writing-tests/interaction-testing.md) 导入：

  | 之前            | 现在                                       |
  | --------------- | ------------------------------------------ |
  | `fn`、`waitFor` | 名称相同                                   |
  | `mocked`        | 名称相同。传入未被模拟的函数时不再抛出错误 |
  | `isMock`        | `isMockFunction`                           |
  | `find`          | `within(canvasElement).getByRole()` 等查询 |
  | `type`          | `userEvent.type()`                         |
  | `assert`        | `expect`                                   |
  | `sleep`         | `waitFor`（只等待所需的时间）              |

- **目录中没有任何故事时，`soroe test` 现在会失败**，以代码 1 退出。以前即使是因为 [`stories`](./writing-stories/index.md) 写错，也会成功。
  如果更新后 CI 失败，请检查配置中的 `stories`。如果这个包确实还没有故事，请运行 `soroe test --passWithNoTests`
- **遗漏必填 prop 的故事现在会出现类型错误**，与 Storybook 的类型一致。涉及用 `satisfies Meta<…>` 编写的 meta 的 `StoryObj<typeof meta>`，
  以及 `meta.story()`。故事的运行方式不变。如果更新后 `tsc` 失败，请在故事的 `args` 中提供该 prop；所有故事都需要时，写在 meta 的 `args` 中。
  `render` 不读取 args 的故事，可以使用 `StoryObj<typeof Button>`（[TypeScript](./writing-stories/typescript.md#typing-csf-3-stories)）。在 Vue 项目中，
  `Meta<typeof Component>` 的 args 以前不与 props 核对，现在会核对

新增：

- [配置](./api/main-config.md)中有 Soroe 没有的选项时会发出警告，例如 ``titel is not an option: did you mean `title`?``
- `stories` 中的某个 glob 没有匹配到文件时，`soroe dev`、`build` 和 `test` 会发出警告
- `@soroe/soroe/vue` 现在也提供 [`definePreview`](./writing-stories/csf-factories.md)，与 Svelte 和 Angular 的入口相同

变更：

- 已发布的目录在显示故事之前加载的内容更少。如果故事文件只从 `@soroe/soroe/test` 导入 `fn` 等 spy，就不再一并加载 Testing Library 和
  `expect`，gzip 后约减少 120 KB。使用其他功能的故事文件约减少 10 KB
- 在既没有 Vite 也没有 MSW 3 的项目中，`npm install` 更快了。无缓存时实测，只有 React 的项目从约 10 秒减少到约 6 秒，使用 MSW 2 的项目从约 12 秒减少到约
  8 秒。npm 不再为此查询 TanStack Start 和 MSW 的各个包
- 对于早于 1.167.16 的 [TanStack Start](./get-started/frameworks/tanstack-react.md#tanstack-start) 和早于 2.8 的
  [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md)，npm 不再拒绝安装。如果目录中用到了它们，改由 `soroe dev`、`soroe build` 和
  `soroe test` 发出警告

修复：

- 只要有一个故事文件存在语法错误，`soroe dev` 就无法启动，也不说明是哪个文件。现在会照常显示其他故事，并在侧边栏和终端中指出
  文件、行和列
- 正确的故事有时会出现类型错误：使用组件 props 之外的 args（`Meta<ButtonProps & { note: string }>`）时、使用类组件时，以及在 Svelte 中
  使用 `Meta<typeof Component>` 时
- 由 Storybook 11 新建的项目无法[并行使用两个工具](./migration.md#6-run-both-side-by-side)：构建会在预览文件中框架包的 `definePreview`、
  `addonA11y()` 和 `addonDocs()` 处停止
- `stories` 中也列出 MDX 页面时，[Vitest 和 `bun test`](./writing-tests/integrations/vitest.md) 会失败。现在会跳过这些页面
- `soroe init` 为 Next.js 和 Astro 项目写入的配置无法通过类型检查，导致 `next build` 停止

## 0.1.1 {#011}

自 0.1.0 以来新增：

- 在 `sandbox` 不含 `allow-same-origin` 的[沙盒 iframe](./sharing/embed.md#in-a-sandboxed-iframe) 中，浏览器不提供存储，故事现在也能显示。
  以前，使用 MSW 插件的目录在这里的所有故事都会出错

变更：

- 大型目录的侧边栏响应更快：约有 3,000 个故事时，筛选所需时间从约 300 毫秒减少到约 60 毫秒。展开的行超过 2,000 时，页面中只保留可见部分附近的行，因此浏览器自带的页内查找（`Ctrl F`）找不到其他行。侧边栏的筛选和搜索（`⌘ K` / `Ctrl K`）仍能找到所有行
- 首次加载的脚本减少了。文档页面、检查、测量和高亮所用的部分会在首次使用时加载
- `soroe dev --https` 只通过你用 `--ssl-cert` 提供的证书加载预览。如果该证书已过期，预览将不再打开，并会显示错误，提示你重新生成证书
- 打印深色的目录时，会使用浅色的颜色
- [审查](./ai/tools.md#reviewing-a-change)的卡片分两行显示组件和故事的名称，点击名称也能打开故事

修复：

- 在[代码标签页](./writing-docs/code-panel.md#editing-the-code)中，未写完的代码报错时指出的位置不在你所写的代码中；清空代码后也会报错。现在清空代码后什么也不显示
- 在[元素面板](./addons/bundled/devtools.md#change-styles-and-html)中，添加属性时按 <kbd>Esc</kbd> 仍会添加该属性；在 HTML 的所选行上按 <kbd>Enter</kbd> 无法开始输入
- 按下工具栏菜单的按钮时，如果工具栏恰好更新，菜单会在打开后立即关闭

## 0.1.0 {#010}

从 0.1.0-alpha.8 到 [0.1.0-rc.1](#010-rc1) 的预发布版本中的全部新增内容（见下文列表），现已包含在默认版本中。自 0.0.5 以来的主要新增内容：

- [比较模式](./sharing/compare.md)可以对照查看故事和文档页面更改前后的样子，列表中只有更改过的内容
- [元素面板](./addons/bundled/devtools.md#change-styles-and-html)显示故事的 HTML 和 CSS，两者都可以当场修改
- [“代码”标签页](./writing-docs/code-panel.md#editing-the-code)中的故事代码，以及控件中的 [`onClick` 等函数](./essentials/controls.md#writing-javascript-for-a-function)，都可以在浏览器中编辑
- [搜索](./get-started/browse-stories.md#search-in-docs-and-descriptions)在单独的窗口中打开，并在旁边预览所选的结果
- [列出所有组件的页面](./get-started/browse-stories.md#see-components-side-by-side)可以按名称筛选，也可以显示为列表
- [导出](./addons/bundled/export.md)插件可以把故事或文档页面保存为 PNG、WebP、SVG 或 PDF，把目录保存为一个 ZIP 文件
- 将[故事的链接](./sharing/links.md)粘贴到 Slack、Discord 或 X 时，会显示标题和图片
- [`gotoStory`](./writing-tests/integrations/stories-in-end-to-end-tests.md) 可以在你自己的 Playwright 测试中打开故事
- [主题](./configure/theming.md#sizes)可以设置尺寸、图标，以及浅色和深色两个版本
- 大型项目的 [Angular](./get-started/frameworks/angular.md) 目录现在可以构建，[Astro](./get-started/frameworks/astro.md#what-is-read-from-the-site) 会读取更多的网站设置

从 0.0.5 更新时，以下行为会有变化：

- [深色模式插件](./addons/bundled/dark-mode.md)的按钮只切换组件和文档页面。目录界面的浅色或深色在设置的[主题页面](./configure/features-and-behavior.md#theme)中选择。既没有使用 `stylePreview` 也没有使用 `useDarkMode()` 时，按钮仍像以前一样切换目录界面
- 无论操作系统如何设置，`soroe test` 都以 `prefers-color-scheme: light` 截图，并等待动画结束。如果更新后视觉测试出现差异，请设置 [`prefersColorScheme`](./writing-tests/visual-testing.md)，或批准新的图片
- `soroe test --coverage` 写入 `lcov.info` 的路径改为相对于项目的路径
- `soroe preview` 只响应 `localhost`、地址、`--host` 指定的名称和[允许的主机](./api/main-config.md#security)。如果你用其他名称（例如 Docker Compose 的服务名）打开它，请把该名称加入 `core.allowedHosts`
- 控件下方的“更新故事”和“创建新故事”，以及设计面板中将设计稿叠加到故事上的功能，已被移除
- 目录中的文字、图标和按钮变大了，浅色背景改为偏冷的浅灰色。尺寸可以用[主题](./configure/theming.md#sizes)更改，背景可以在设置中更改

## 0.1.0-rc.1 {#010-rc1}

自 0.1.0-beta.4 以来新增：

- devtools 插件的[元素面板](./addons/bundled/devtools.md#inspect)可以任意组合显示 HTML、已生效的 CSS 表格和规则，并排或上下排列。HTML 可以直接在行内编辑。指针旁的说明可以延迟显示，也可以不显示。在控件中更改的设置会与其他更改一起列出
- [`@soroe/soroe/ui`](./addons/addons-api.md#building-ui) 的 `table` 可以传入 `compact: true`，让行高更低

变更：

- `soroe preview` 现在只响应 `localhost`、地址、传给 `--host` 的名称和[允许的主机](./api/main-config.md#security)，也只有这些页面能读取它的 `index.json` 和清单。以前你打开的任何网站都能读取。如果通过其他名称打开（例如 Docker Compose 的服务名或反向代理），请把该名称传给 `--host`，或添加到 `core.allowedHosts`
- 文档网站改用与目录相同的组件和颜色

修复：

- 在[控件](./essentials/controls.md)中，没有值的颜色以前看起来是黑色，现在显示为棋盘格
- 关闭搜索窗口后立即按 `⌘ K` / `Ctrl K`，以前不会再次打开窗口
- devtools 插件的[检查](./addons/bundled/devtools.md#inspect)现在会在你上次选择的位置打开面板。以前开启时面板会移到右侧，关闭时又会移回故事下方
- 在 Firefox 中打开[并排显示所有组件的页面](./get-started/browse-stories.md#see-components-side-by-side)时，画面可能停止更新，点击后看起来没有任何反应。此问题已修复
- [MCP 服务器](./ai/mcp.md)现在会拒绝包含超过 20 条消息的请求。以前一个请求就能长时间占用服务器

## 0.1.0-beta.4 {#010-beta4}

自 0.1.0-beta.3 以来新增：

- [`@soroe/soroe/ui`](./addons/addons-api.md#building-ui) 新增表格、标签页、折叠区域、图标按钮、按钮样式的链接、文件输入和按键显示

变更：

- `@soroe/soroe/ui` 的 `button` 中，`tone: 'primary'` 改为 `emphasis: 'strong'`，`quiet` 改为 `emphasis: 'quiet'`。红色填充按钮需要同时使用 `tone: 'danger'` 和 `emphasis: 'strong'`
- [控件](./essentials/controls.md)中的复选框、单选按钮和颜色样本变大了，属性表和控件表的表头也更简洁

修复：

- 关闭 `skipLibCheck` 且没有安装 `@types/bun` 时，在导入 `@soroe/soroe/vitest` 的项目中，`tsc` 以前会报错“Cannot find module 'bun'”
- 首先打开显示所有组件的页面、审查页面或设置页面时，以前不会使用交给[深色模式插件](./addons/bundled/dark-mode.md)的 `light` 和 `dark` 主题
- 使用深色模式插件时，[`.soroe/manager.ts` 中的浅色和深色主题](./configure/theming.md#a-light-and-a-dark-theme)以前会被内置主题取代。现在会保留，并从第一次绘制起就显示

## 0.1.0-beta.3 {#010-beta3}

自 0.1.0-beta.2 以来新增：

- 可以在[“代码”标签页](./writing-docs/code-panel.md#editing-the-code)中修改代码，故事的显示会随之更新。点击**撤销所有编辑**可以恢复原来的代码。编辑不会保存到文件，链接中也不包含代码
- 可以在控件面板中为 `onClick` 等[函数编写 JavaScript](./essentials/controls.md#writing-javascript-for-a-function)，并立即运行。代码有语法颜色，按 Tab 插入两个空格，并有按钮可以恢复原样。写下的代码不会放进链接
- devtools 插件的[检查](./addons/bundled/devtools.md#change-styles-and-html)会在右侧打开面板，显示故事的 HTML 和元素的 CSS。两者都可以当场修改，也可以添加 CSS 属性，故事会立即随之变化。通过工具栏中的**编辑中**可以查看更改前后的内容，**清除**会撤销所有更改。不会改动你的文件
- [显示所有组件的页面](./get-started/browse-stories.md#see-components-side-by-side)新增列表视图：每行一个组件，显示小预览、名称和分组。预览的大小可以选择**小**、**中**或**大**
- 在视口菜单中选择设备后，[浏览器会自称是该设备](./essentials/viewport.md#what-the-browser-says-it-is)：`navigator.userAgent` 等值以及 `matchMedia()` 对触摸的回答都会改变。您自己的选项带有 `device` 时也是如此，只有尺寸的选项与以前相同
- 插件可以在搜索窗口中加入自己的结果：预设中的 [`experimental_searchFiles`](./addons/writing-presets.md#adding-files-for-the-search) 生成所需的文件，[`experimental_setSearchSource`](./addons/addons-api.md#search) 显示找到的内容
- [比较模式](./sharing/compare.md#docs-pages)现在也能比较组件文档页面更改前后的样子，视图与故事相同：滑块、并排和差异。使用 `--review` 构建时，还可以查看说明、属性和故事代码中**更改的行**
- [浏览器标签页的图标](./configure/images-and-assets.md#the-browser-tabs-icon)可以使用项目自己的图标：与 Storybook 一样，使用 `public/` 等静态文件夹中的 `favicon.svg` 或 `favicon.ico`，也可以用新的 `favicon` 设置指定。两者都没有时，使用正方形的 `brandImage`
- `@soroe/soroe/ui` 提供与 Soroe 自身界面相同的按钮、输入框、徽章等部件，可用于[插件的面板和页面](./addons/addons-api.md#building-ui)
- [`parameters.docs.translate`](./writing-docs/autodocs.md#in-more-than-one-language) 现在也可以翻译 args 的分类名称（`category`）
- 文档网站：点击**复制页面**可以把页面复制为 Markdown，交给 AI 助手使用。日文和中文页面也有各自的 Markdown 和 `llms.txt`，搜索还会找到意思相近的页面

变更：

- 目录界面的文字、图标和按钮变大了：正文从 14 像素变为 16 像素，最小的文字从 12 像素变为 14 像素。可以用主题的 [`fontSize` 和 `controlHeight`](./configure/theming.md#sizes) 调整；已在主题中设置这些值的目录保持原样
- 侧边栏顶部的标志现在与浏览器标签页中的 Soroe 图标相同，在任何主题下都是紫底白图。用 `brandImage` 设置了徽标的目录不受影响
- `soroe init` 生成的配置中包含 [`storySort`](./configure/sidebar-and-urls.md#order)：欢迎页和指南在前，然后是组件，最后是页面。已有的配置文件不会改动
- [搜索](./get-started/browse-stories.md#search-in-docs-and-descriptions)现在在单独的窗口中打开，按 `⌘ K` / `Ctrl K` 或点击侧边栏顶部的按钮即可。所有结果都在一个列表中，无需点击**显示更多**，旁边是所选结果的预览。侧边栏中的输入框现在只用于筛选组件
- [`soroe build --review`](./sharing/compare.md#the-stories-that-changed) 中更改的故事不再有单独的页面，改为显示在[显示所有组件的页面](./get-started/browse-stories.md#see-components-side-by-side)上：可以用**仅更改的**筛选，每个组件都带有新增、已修改或相关的标记。指向 `?path=/review/` 的链接会打开筛选后的该页面
- 如果当前故事没有更改，点击**比较模式**会打开第一个更改的故事。以前打开的是列表
- [比画布大的视口](./essentials/viewport.md#fit-into-the-canvas)会缩小显示，无需滚动即可看到全部，没有设备边框时也一样。缩放按钮从该比例继续调整
- 工具栏以百分比显示缩放比例。大于 100% 时放大按钮会着色，小于 100% 时缩小按钮会着色

修复：

- [Angular](./get-started/frameworks/angular.md)：如果组件用与值相同的写法导入类型，或者某个文件导出了包中的类型，`soroe build` 会中断。通过构造函数注入的服务现在无需装饰器元数据也能工作
- Angular：[`angular.json` 的设置](./get-started/frameworks/angular.md#workspace-settings)以前取自第一个应用，现在取自带有 Storybook 的项目，并会加载其 `polyfills` 中的文件
- `.stories.ts` 文件中有 `<T>(value: T) => value` 这样的泛型箭头函数时，构建会因“Unexpected const”而中断
- 使用 1.68 之前的 Sass 时，加载包中的样式表会失败
- Sass 和 Less 中的 `url()` 现在能找到包中的文件（`~pkg/a.woff2`），以及写有该 `url()` 的局部文件旁边的文件
- 预览文件中的 `export const tags = ['autodocs']` 以前不会生成文档页面
- 故事文件中导出的类和枚举以前会被列为故事
- 在 `soroe dev` 中，如果首个页面的文件打包超过 10 秒，连接会被关闭，画布一直是空白
- `parameters.fileName` 现在与 Storybook 一样，包含故事文件的路径
- Angular：发布的目录不再包含 Angular 的开发检查（`ngDevMode`），与 Storybook 一致。以前这些检查会让部分在 Storybook 中能显示的故事停止，
  例如在模块元数据中使用 `RouterModule.forRoot()` 的故事
- Angular：路由器显示首个页面之后，`play` 才会开始
- 使用 zone.js 的 Angular 项目：组件在 `await` 之后更改的值现在会显示在画面上。以前画面保持不变
- 侧边栏中，更改的故事的标记以前会与展开测试的箭头重叠
- 侧边栏较窄时，目录的图标以前会被名称挤小。现在图标保持大小，名称会隐藏
- [审查](./ai/tools.md#reviewing-a-change)中的小预览以前不会使用目录中所选的语言和主题
- 在较窄的窗口中，审查中故事底部的栏以前会截断故事名称
- 使用 [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md) 的目录在重新加载后，以前有时会一直空白。重新加载后显示第一个故事的时间也最多缩短约一秒
- 打开目录时，第一个故事出现之前，画布有时会闪现一下淡蓝色，在深色模式下尤其明显。此外，加载期间的画布也不再先显示偏蓝的灰色再变成白色：`layout: 'fullscreen'` 的故事从白色开始，以前打开过的故事从该故事自己的背景色开始
- 类型取自常量的属性（例如 `(typeof SIZES)[number]` 或 `keyof typeof tones`）以前在[控件](./essentials/controls.md#inferred-controls)中显示为文本框，而不是选项
- 文档页面上属性表的标签页以前不能用方向键切换
- 关闭 `skipLibCheck` 时，在导入 `@soroe/soroe/nextjs` 或 `@soroe/soroe/vitest` 的项目中，`tsc` 以前会报错“Cannot find module 'valibot'”

## 0.1.0-beta.2 {#010-beta2}

自 0.1.0-beta.1 以来的变更：

- 浅色的目录界面和组件背后的画布，从白色改为偏冷的浅灰色。在设置的[主题页面](./configure/features-and-behavior.md#theme)用**浅色背景**可以把两者改回白色。你自己设置的背景不受影响
- [比较更改前后](./sharing/compare.md)现在是一个单独的模式。用侧边栏顶部的**比较模式**进入，再次点击回到平常的显示。更改的故事列表及其筛选只在该模式下出现
- 搜索框下方改用**全部**和**仅更改的**来切换。以前的按钮点击后名称会从“显示”变为“正在显示”，不容易看出当前的状态
- 比较中的**更改前**和**更改后**与各个视图排在同一行，当前的视图始终会被标出
- 比较故事时，故事上方的工具条不再显示序号和进度条。它们看起来像是审查进度的记录，而 Soroe 并不保存这样的记录
- [更改的故事](./sharing/compare.md#the-stories-that-changed)列表会跟踪故事导入的名称。对于从 `components/index.ts` 这样的单一入口导入组件的库，更改一个组件
  不再列出其他所有组件的故事。已更改组件自身的故事排在最前面；只更改注释、类型或格式时，不会列出任何故事。`soroe dev` 侧边栏的标记和 `stories changed` 工具也是如此
- `soroe dev` 和 `soroe build` 会对[配置中无法使用的值](./api/main-config.md)发出警告，并说明文件、选项和原因。以前这些值会被直接忽略，
  没有任何提示。超过 500 个字符的标题会被截断
- 故事和文档页面的标题与名称最多 500 个字符，描述最多 20,000 个字符。超出的部分会被截断，`soroe dev` 和 `soroe build` 会指出所在的文件和导出。
  ID 和链接保持不变
- [列出所有组件的页面](./get-started/browse-stories.md#see-components-side-by-side)可以按名称筛选，分组可以逐个或全部折叠和展开。再次按下侧边栏中的按钮，会回到之前的故事
- `env`、`define` 或配置列表中有一个值不符合要求时，其他值仍然有效
- `--port` 只接受 0 到 65535 的整数；需要值的选项不再接受空值
- [面向 AI 代理的工具](./ai/tools.md)会检查每个参数，并指出哪一处不符合要求以及原因。以前，`stories` 中无法确定故事的条目会被直接跳过
- `soroeTest()` 的选项和 Next.js 预设读取的 `next.config` 中的值，如果无法使用，也会给出警告
- 在电脑上，无论窗口多窄，[侧边栏都会留在左侧](./get-started/browse-stories.md#phones-and-tablets)。底部的栏现在只在手机和平板电脑上显示
- [dark-mode 插件](./addons/bundled/dark-mode.md)的工具栏按钮现在只切换组件和文档页面。目录界面的浅色或深色在设置的[主题页面](./configure/features-and-behavior.md#theme)中选择。
  在既没有使用 `stylePreview` 也没有使用 `useDarkMode()` 的目录中，按钮仍像以前一样切换目录界面
- 工具栏中的[视口](./essentials/viewport.md)按钮现在只显示图标。选择了尺寸时按钮会高亮，鼠标悬停时会显示名称和尺寸

新增：

- [文档页面的比较](./sharing/compare.md#the-stories-that-changed)：`soroe build --review` 的列表也会列出更改过的 MDX 和 Markdown 页面。
  在比较模式下，会像 pull request 那样用 **+** 和 **−** 显示更改的行

移除：

- `soroe figma pull`，以及[设计面板](./addons/bundled/design.md)中将设计稿叠加到故事上的开关。面板仍会在故事旁边显示设计稿。`figspec` 设计稿需要 `accessToken`
- [更改的故事](./sharing/compare.md#the-stories-that-changed)列表中，打开过的故事上的“已查看”标记及其数量。标记只保存在一个浏览器中，其他人无法得知审查到了哪里

修复：

- 打开另一个故事或文档页面时，不再闪现空白画布，也不再闪现故事尚未出现的文档页面。在下一个画面绘制完成之前，会保留上一个画面，工具栏和面板也随之一起切换，网络较慢时也是如此。在不支持页面内 View Transitions 的浏览器（例如 144 之前的 Firefox）中，仍可能看到中间的画面
- `soroe dev` 侧边栏中更改的故事的标记，以及 `stories changed` 工具，以前不会反映样式表的更改
- 在较窄的窗口中，比较的[“差异”](./sharing/compare.md)视图的说明文字会挤在按钮旁边，最多折成六行。现在显示在按钮下方
- `soroe tools inspect --viewport 375` 会忽略只有宽度的值，并使用默认尺寸
- **操作**标签上的数字以前是行数，因此点击按钮六次也可能只显示 1。现在与面板中的数字一样，显示[调用次数](./essentials/actions.md)
- 打开目录后的几秒内用滚动条滚动侧边栏，或者从显示所有组件的页面等返回时，侧边栏的列表会跳回当前故事的位置；搜索之后则会回到最上方。现在会停留在滚动到的位置

## 0.1.0-beta.1 {#010-beta1}

自 0.1.0-alpha.10 以来的变更：

- `soroe test` 不再跟随操作系统的深色外观：除非设置了 [`prefersColorScheme`](./writing-tests/visual-testing.md)，否则故事都以 `prefers-color-scheme: light` 进行测试和截图

移除：

- 控件下方把值写入故事文件的栏（“更新故事”和“新建故事”）。目录界面不会再改动你的故事文件。要保留某个值，请把它写进故事的 `args`。“重置所有控件”仍在表格上方。
  `parameters.controls.disableSaveFromUI` 不再起作用，可以删除

修复：

- 为 0.0.5 编写的插件（例如用 `soroe init addon` 创建的插件）会重新显示其工具栏按钮，`toolMenu` 的 `footer` 也会显示
- `soroe dev` 会拒绝其他网站到 [`server.proxy`](./configure/vite.md) 目标的 WebSocket 连接。它会把客户端的 `Origin`、Cookie 和子协议传给目标，并遵循规则中的 `headers`、`changeOrigin` 和 `secure`
- 通过符号链接访问项目时，`soroe test --coverage` 不再遗漏文件，失败故事的出错位置也会显示为相对于项目的路径
- 将含有很长代码的文档页面[保存为 PNG 或 WebP](./addons/bundled/export.md) 时，页面会失去响应数分钟。现在几秒到十几秒即可完成

## 0.1.0-alpha.10 {#010-alpha10}

自 0.1.0-alpha.9 以来的新增内容：

- 插件调用 [`walkPlay`](./addons/addons-api.md#preview) 时，可以知道 play 函数是否运行到了最后，以及没有运行到最后的原因
- 插件可以[给 iframe 中的故事传入其他 args](./addons/addons-api.md#args-of-a-story-frame)，之后也可以更改
- 插件预设的每个函数都会以 `root` 收到[项目文件夹](./addons/writing-presets.md#the-project-folder)
- [URL 中的 args](./writing-stories/args.md#args-in-the-url) 可以使用任何语言的文字，例如 `label:カートに入れる`，故事的链接也会保留它们
- iframe 中的故事会[把自己的大小告诉嵌入它的页面](./sharing/embed.md#fit-the-iframe-to-the-story)，让 iframe 可以适应故事的大小

变更：

- 插件调用 [`toolButton` 和 `toolMenu`](./addons/addons-api.md#building-ui) 时改为传入一个对象：`toolButton('copy', 'Copy', onClick)` 现在写作
  `toolButton({ icon: 'copy', label: 'Copy', onClick })`。原来传给 `toolMenu` 的 `footer` 的元素，现在作为对象之后的参数传入

修复：

- args 中含有文件的字节数据时，文档页面会失去响应；代码很长的故事下方不显示“显示代码”。现在字节数据会缩短显示，代码只有前 10 万个字符会着色
- 工具较多的目录在某些窗口宽度下页面会失去响应
- 将滚动后的页面保存为 PNG 或 WebP 时，打开的对话框以及固定在窗口中的部分（例如文档页面的目录）会出现在滚动之前的位置
- 在只安装了 TypeScript 7 的项目中，props 使用包中类型的 Vue 组件会因为看不出原因的错误而失败。现在错误信息会说明[需要安装什么](./get-started/frameworks/vue.md)
- 不再有故事使用任何画框时，`soroe figma pull` 仍会留下以前保存的画框。现在会将其删除

## 0.1.0-alpha.9 {#010-alpha9}

自 0.1.0-alpha.8 以来，目录的新增内容：

- 在设置中写入 `share` 后，粘贴到 Slack、Discord 或 X 的[故事链接](./sharing/links.md)会显示故事的标题和图片
- `@soroe/soroe/playwright` 的 [`gotoStory`](./writing-tests/integrations/stories-in-end-to-end-tests.md) 可以在你自己的 Playwright 测试中打开故事，在 WebKit 和 Firefox 中也可以使用

自 0.1.0-alpha.8 以来，[Soroe UI](https://aozame-io.github.io/najimu/zh/) 的新增内容：

- [`DragArea`](https://aozame-io.github.io/najimu/zh/components/drag-and-drop) 可以通过拖动或方向键移动你自己的元素：在一个列表中、在列表之间以及在树中。不使用框架时可以用 `@soroe/ui/drag`
- [`Guide` 和 `GuideTips`](https://aozame-io.github.io/najimu/zh/components/guides) 在屏幕上讲解操作步骤；使用 [`GuideEditor`](https://aozame-io.github.io/najimu/zh/components/guides#make-guides-on-the-screen)，不写代码的人也能制作这样的引导
- [`CsvViewer`、`JsonViewer` 和 `SheetView`](https://aozame-io.github.io/najimu/zh/components/viewers) 显示 CSV 和 JSON 文件，以及有数十万行的表格。[`FontViewer`](https://aozame-io.github.io/najimu/zh/components/fonts) 显示字体文件。[`FilePreview`](https://aozame-io.github.io/najimu/zh/components/files#with-viewers) 可以用它们打开文件
- [对文件的评论](https://aozame-io.github.io/najimu/zh/components/comments)：在这些查看器中可以评论单元格和值，在你自己的查看器中可以使用 `CommentArea`。文件更新后，评论会重新找到原来的位置
- [`QrCode` 和 `Barcode`](https://aozame-io.github.io/najimu/zh/components/codes) 生成二维码和条形码，[`CodeScanner`](https://aozame-io.github.io/najimu/zh/components/camera#read-a-code) 读取它们，[`PhotoCamera`](https://aozame-io.github.io/najimu/zh/components/camera) 用于拍照
- [`TiltCard`、`PaymentCard`、`MemberCard` 和 `Ticket`](https://aozame-io.github.io/najimu/zh/components/cards)：可以用手转动的 3D 卡片
- [`DeviceFrame`](https://aozame-io.github.io/najimu/zh/components/devices) 在图片或应用的一部分周围绘制手机、平板、笔记本电脑或显示器的边框
- 用于链接预览的 [`LinkCard`、`ShareTags` 和 `ShareImage`](https://aozame-io.github.io/najimu/zh/components/links)：应用中的卡片，以及你的页面提供给其他网站的信息
- [`CodeRunner`](https://aozame-io.github.io/najimu/zh/components/code-runner) 在与应用隔离的环境中运行以文本形式给出的 JavaScript
- [`InstallSteps`](https://aozame-io.github.io/najimu/zh/installable) 说明如何将网页应用添加到 iPhone 的主屏幕或 Mac 的程序坞
- [`CopyButton`](https://aozame-io.github.io/najimu/zh/components/buttons) 也可以复制图片，[`LocationButton`](https://aozame-io.github.io/najimu/zh/components/location) 可以获取当前位置

变更：

- 在 `Board`、`Dashboard` 和 `SortableList` 中，被拖动的内容会跟随指针移动，其他内容会让出位置。此前它留在原处，只用一条线显示将要放置的位置
- 将文件拖到 `FileBrowser` 的边缘时，列表会滚动

## 0.1.0-alpha.8 {#010-alpha8}

自 0.0.5 以来，目录的新增内容：

- [导出](./addons/bundled/export.md)：新增的插件，可以将故事或文档页保存为 PNG、WebP、SVG 或 PDF，并将构建好的目录保存为一个 ZIP 文件
- `soroe figma pull` 会保存故事中写明的 Figma 画框，设计面板无需令牌即可显示它们（已在 [0.1.0-beta.2](#010-beta2) 中移除）
- [比较](./sharing/compare.md#several-points-in-the-past)可以选择过去的多个时间点，例如某个分支和之前的几个版本，并为每个时间点列出有变更的故事
- 主题可以设置文字、间距和圆角的[尺寸](./configure/theming.md#sizes)、[图标的样式](./configure/theming.md#icons)，以及[浅色和深色两个版本](./configure/theming.md#a-light-and-a-dark-theme)。新增[十个示例主题](./examples.md#themes-for-the-catalog-ui)
- [绘制](./addons/bundled/draw.md)现在可用于比较画面、并排显示所有组件的页面，以及没有工具栏的页面
- [Astro](./get-started/frameworks/astro.md#what-is-read-from-the-site)：支持 Vue 和 Svelte 群岛、`<style lang="scss">`、`astro.config` 中 `vite` 部分的插件等设置，以及全局样式表。保存后故事会更新
- [Next.js](./get-started/frameworks/nextjs.md#mdx-in-components)：组件可以像使用 `@next/mdx` 时一样导入 `.mdx` 文件。预览或故事导入的 `.mdx` 文件（例如 `docs.page` 的模板）也会被编译
- 目录会说明正在等待什么；故事无法加载时，会显示 **Try again** 按钮
- 输入错误的 `soroe` 命令或选项时，会提示正确的名称；`soroe --help` 开头有面向编码智能体的速查。文档网站提供 `llms.txt`

自 0.0.5 以来，[Soroe UI](https://aozame-io.github.io/najimu/zh/) 的新增内容：

- 聊天：[逐段到达的消息](https://aozame-io.github.io/najimu/zh/components/chat)、[助手的思考过程、工具和来源](https://aozame-io.github.io/najimu/zh/components/assistant)、[会话列表、回应、回复和提及](https://aozame-io.github.io/najimu/zh/components/messaging)、[录音](https://aozame-io.github.io/najimu/zh/components/recorder)、[语音对话](https://aozame-io.github.io/najimu/zh/components/voice)和[表情符号选择器](https://aozame-io.github.io/najimu/zh/components/emoji)
- 数据：[`Board`](https://aozame-io.github.io/najimu/zh/components/data#cards-in-columns)、[`DataGrid`](https://aozame-io.github.io/najimu/zh/components/data#a-table-to-edit)、可以移动日程并改变其长度的 [`Schedule`](https://aozame-io.github.io/najimu/zh/components/dates#a-schedule)、[`Dashboard`](https://aozame-io.github.io/najimu/zh/components/dashboards) 和 [`FileBrowser`](https://aozame-io.github.io/najimu/zh/components/files)。`DataTable` 可以自行[排序和筛选](https://aozame-io.github.io/najimu/zh/components/data#sorting-and-filtering)
- 媒体：[图片、图库、轮播和视频](https://aozame-io.github.io/najimu/zh/components/media)、[音乐播放器](https://aozame-io.github.io/najimu/zh/components/music)、[用于自制播放器的 `useMedia`](https://aozame-io.github.io/najimu/zh/components/playback)，以及[裁剪和头像](https://aozame-io.github.io/najimu/zh/components/cropping)
- 工具：[颜色选择器和调色板的部件](https://aozame-io.github.io/najimu/zh/components/colors)、[时钟和计时器](https://aozame-io.github.io/najimu/zh/components/time)、[计算器](https://aozame-io.github.io/najimu/zh/components/calculator)、[屏幕键盘](https://aozame-io.github.io/najimu/zh/components/keyboard)，以及能显示另一个页面并与之通信的 [`Frame`](https://aozame-io.github.io/najimu/zh/components/frames)
- 页面：[行尾一侧的侧面板，以及可以收起为图标的导航](https://aozame-io.github.io/najimu/zh/components/layout#the-page-around-an-app)、[错误页面](https://aozame-io.github.io/najimu/zh/components/feedback#a-page-that-cannot-be-shown)、[下载进度](https://aozame-io.github.io/najimu/zh/components/feedback#downloads)和[切换页面时的进度线](https://aozame-io.github.io/najimu/zh/components/feedback#between-pages)
- 手机：[从底部出现的面板、屏幕底部的标签栏，以及行后面的操作](https://aozame-io.github.io/najimu/zh/phones)
- 所有显示服务器内容的组件都用[相同的 props 表示加载中、错误和重试](https://aozame-io.github.io/najimu/zh/components/feedback#loading-and-failing-inside-a-component)
- [可复制的页面](https://aozame-io.github.io/najimu/zh/screens/)：登录、设置，以及 15 封账户邮件
- [图标](https://aozame-io.github.io/najimu/zh/icons#styles)可以是实心、双色调或尖角样式，可以为整个应用统一设置，也可以逐个设置
- 可用于[无需构建的页面和 Claude 的 Artifact](https://aozame-io.github.io/najimu/zh/artifacts)，字体以 `@soroe/ui/fonts.css` 提供

变更：

- 目录的工具栏按用途对工具分组
- `afterEach` 和无障碍检查会[等待动画结束](./writing-tests/interaction-testing.md)，与 Storybook 一致
- `soroe test --coverage` 写入 `lcov.info` 的路径现在相对于项目，与 Vitest 一致
- Soroe UI 在触摸屏上更大：按钮更容易按，输入框的文字为 16px，iPhone 不会因此放大页面
- Soroe UI 在打开、关闭或移动位置时会有[动画](https://aozame-io.github.io/najimu/zh/theming#motion)；对于在系统中设置减少动态效果的用户则没有。关闭的对话框和轻提示会在页面中保留 0.15 秒，因此测试需要等待它们消失

修复：

- 立即重新打开使用 MSW 的目录时，故事不再一直空白
- 项目文件夹是链接时，`soroe test --changed` 现在可以正常工作
- 对于 play 函数已通过的故事，`soroe test` 不再报告“没有渲染任何内容”
- `soroe init` 会为 Astro 项目添加 `@astrojs/compiler`
- Next.js：保存异步服务器组件后，无需重新加载即可看到变化
- 在保存的瞬间点击工具栏，点击不再丢失
- 比较时，变更前的一侧不再延迟显示和滚动
- 打印文档页时不再包含目录，故事也不会在纸张边缘被截断
- Soroe UI：NVDA 会读出带标题的 `Disclosure` 是否已展开，并且轻提示的关闭按钮只读一次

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

## 0.1.0-alpha.7 {#010-alpha7}

自 0.0.4 以来的新增内容：

- 支持 [Angular](./get-started/frameworks/angular.md)：可以为 Angular 组件编写故事，包括参数表、装饰器和工作区的设置
- Windows：`soroe build`、`dev` 和 `test` 可以在 Windows 上运行，`soroe test --changed` 也能在 Windows 上找到有变更的故事
- [控件中的对象和数组](./essentials/controls.md)与 Storybook 一样以树形显示：可以就地编辑值、添加和删除条目，或切换为 JSON 文本
- 动作面板可以[以树形展开调用的参数](./essentials/actions.md#opening-the-arguments)，展开的层数由 `parameters.actions.expandLevel` 决定
- 侧边栏的搜索框为空时，会列出[最近打开的条目](./get-started/browse-stories.md)
- 无法加载的 [`refs` 目录](./sharing/composition.md)会显示在侧边栏的树下方，并带有 **Try again** 按钮
- [`<Canvas withToolbar>`](./writing-docs/doc-blocks.md) 新增了从头重新渲染故事的按钮
- Soroe UI 新增 17 个组件：[`ButtonGroup`](https://aozame-io.github.io/najimu/zh/components/buttons#buttons-that-belong-together)、[`ChoiceCard`](https://aozame-io.github.io/najimu/zh/components/choosing#choices-as-cards)、[`TreeSelect`](https://aozame-io.github.io/najimu/zh/components/choosing#one-out-of-a-tree)、[`Rating`](https://aozame-io.github.io/najimu/zh/components/choosing#a-rating)、[`TimeSelect` 和 `MonthSelect`](https://aozame-io.github.io/najimu/zh/components/dates#a-time-or-a-month-from-a-list)、[`AvatarGroup`](https://aozame-io.github.io/najimu/zh/components/data#several-people)、[`Stat`](https://aozame-io.github.io/najimu/zh/components/data#numbers-that-matter)、[`Timeline` 和 `RelativeTime`](https://aozame-io.github.io/najimu/zh/components/data#what-happened-and-when)、[`Highlight`](https://aozame-io.github.io/najimu/zh/components/data#words-that-were-searched-for)、[`ProgressCircle`](https://aozame-io.github.io/najimu/zh/components/feedback#progress-as-a-ring)、[`Splitter`](https://aozame-io.github.io/najimu/zh/components/layout#two-parts-with-a-line-to-drag)、[`AspectRatio`](https://aozame-io.github.io/najimu/zh/components/layout#a-box-that-keeps-its-shape)、[`ContextMenu`](https://aozame-io.github.io/najimu/zh/components/overlays#the-same-actions-on-a-right-click)、[`HoverCard`](https://aozame-io.github.io/najimu/zh/components/overlays#a-card-below-a-link)和 [`InlineEdit`](https://aozame-io.github.io/najimu/zh/components/text-fields#text-that-is-changed-where-it-stands)
- Soroe UI 新增了一些 props：[`TextField` 中的图标或单位](https://aozame-io.github.io/najimu/zh/components/text-fields#an-icon-or-a-unit-in-the-field)、[`Card` 的各个部分](https://aozame-io.github.io/najimu/zh/components/layout#the-parts-of-a-card)、`Notice` 的标题和关闭按钮、`Avatar` 的尺寸、`Breadcrumbs` 的 `max`、`Progress` 的 `text`、`Skeleton` 的 `shape`，以及 `Tabs` 条目的 `disabled`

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

预发布版本 [0.1.0-alpha.4](#010-alpha4)、[0.1.0-alpha.5](#010-alpha5) 和 [0.1.0-alpha.6](#010-alpha6) 中的全部新增内容（见下文列表），现已包含在默认版本中。[Soroe UI](https://aozame-io.github.io/najimu/zh/) 及其[图标](https://aozame-io.github.io/najimu/zh/icons)也在其中：安装 `@soroe/ui` 和 `@soroe/icons` 时不需要加 `@alpha`。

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
- 将设计稿叠加到故事上：以半透明或差异的方式，将图片或 Figma 画框叠加到组件上（已在 [0.1.0-beta.2](#010-beta2) 中移除）
- 渲染菜单中的[放大文字和浏览器缩放](./addons/bundled/devtools.md#text-size-and-browser-zoom)，按浏览器和手机提供的档位模拟
- `soroe test` 会在故事的[每个模式](./writing-tests/accessibility-testing.md#dark-mode-themes-and-languages)（例如深色或其他语言）下运行 play 函数和无障碍检查
- 即使故事没有 play 函数，`soroe test` 也会因[未处理的错误](./writing-tests/interaction-testing.md#unhandled-errors)判定它失败
- [视觉测试](./writing-tests/visual-testing.md#what-is-captured)会在可见元素带有 `aria-busy="true"` 时等待，并能发现大面积的细微颜色变化
- [多语言的文档页面](./writing-docs/autodocs.md#in-more-than-one-language)：说明、标题和 MDX 页面会跟随工具栏的语言
- 面向 AI 代理：[构建好的目录可以作为 MCP 服务器](./ai/mcp.md#a-built-catalog)，`docs show` 会列出子组件，[测试结果](./ai/tools.md#testing-stories)带有失败所在的文件和行，以及故事的控制台输出
- Soroe UI 新增[应用外层的页面](https://aozame-io.github.io/najimu/zh/components/layout#the-page-around-an-app)、[可在任何地方发出的提示消息](https://aozame-io.github.io/najimu/zh/components/feedback#a-message-that-goes-away)、[经过你的路由器的链接](https://aozame-io.github.io/najimu/zh/components/navigation)、`busy` 按钮，以及表单中每个控件的 `name`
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
- Soroe UI 的 [`Tree`](https://aozame-io.github.io/najimu/zh/components/data) 可以自行绘制行的内容，也能显示几千个项目
- 即使故事中途重新渲染（例如用 `useArgs` 更改自己的 args），`soroe test` 也会把 [play 函数](./writing-stories/play-function.md)执行到底。以前其余部分会被跳过，而测试仍算通过
- [视觉测试](./writing-tests/visual-testing.md#what-is-captured)也会截取 `<body>` 中的对话框、菜单和提示消息
- [文档页面](./writing-docs/autodocs.md)会跟随目录界面的浅色或深色主题，跟随界面的故事背后的页面也是如此。深色主题下加载目录时不再闪白
- 背景工具中的灰色改名为“浅灰色”和“深灰色”，不再容易与[深色模式](./addons/bundled/dark-mode.md)混淆
- [自定义 Soroe UI 的外观](https://aozame-io.github.io/najimu/zh/theming#your-own-colors)：用 `UiProvider` 的 `tokens` 设置颜色、圆角、大小和字体，
  用 `size` 和 `accent` 修改[单个组件](https://aozame-io.github.io/najimu/zh/theming#change-one-component)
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
- [Soroe UI](https://aozame-io.github.io/najimu/zh/)：Soroe 自己的界面所使用的组件，可用于 React、Preact 和 hono/jsx 应用，包名为 `@soroe/ui`
- 同样可用于这三个框架的[图标](https://aozame-io.github.io/najimu/zh/icons)，每个图标是一个组件，包名为 `@soroe/icons`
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

- 保存“控件”面板中的值：写入故事文件，或据此新建故事（已在 [0.1.0-beta.1](#010-beta1) 中移除）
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

<!-- translated from: 502badf3e99b -->
