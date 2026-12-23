# 在线示例

以下目录用 `soroe build` 从 [`examples/`](../../examples) 文件夹构建。你可以在“控件”面板中更改 args，在“交互”面板中运行 play 函数，并查看生成的
文档页。

## 从展示目录开始 {#start-here-the-showcase}

**[打开展示目录](https://aozame-io.github.io/soroe/demo/showcase/)**：一家小咖啡店的组件目录，启用了可用于 React 的[插件](./addons/index.md)。**Try this** 面板会说明每个故事值得试用的地方：

- 各种类型的[控件](./essentials/controls.md)、[操作](./essentials/actions.md)和[视口](./essentials/viewport.md)
- [品牌主题](./essentials/themes.md)、[深色模式](./addons/bundled/dark-mode.md)和[三种语言](./addons/bundled/react-i18next.md)，其中一种从右向左书写
- 可逐步执行的[表单测试](./writing-tests/interaction-testing.md)，以及[无障碍检查](./writing-tests/accessibility-testing.md)，其中包含一个有违规的故事
- 模拟的[请求](./writing-stories/mocking-data-and-modules/mocking-network-requests.md)、[模块](./writing-stories/mocking-data-and-modules/mocking-modules.md)和[路由](./addons/bundled/react-router.md)
- [伪类状态](./addons/bundled/pseudo-states.md)、[设计稿](./addons/bundled/design.md)、[标签徽章](./addons/bundled/tag-badges.md)和[链接](./addons/bundled/links.md)
- [类似 DevTools 的工具](./addons/bundled/devtools.md)：指针所指元素的样式、减弱动态效果、控制台
- [MDX 页面](./writing-docs/mdx.md)，以及显示在[同一侧边栏中](./sharing/composition.md)的 Vue 和 Svelte 目录
- [Baseline 检查](./writing-tests/baseline.md)、[界面流程图](./writing-docs/screen-flows.md)、标尺和[取色器](./essentials/color-picker.md)、设备边框，以及一个失败的测试
- [变更涉及的故事列表，以及每个故事变更前后的对比](./sharing/compare.md)：展示目录按拉取请求预览的方式构建

其中的 **Guide / Everything to try** 页面列出了所有功能以及可以试用它的故事，还说明了哪些功能只能在开发服务器上使用。

其源代码位于 [`examples/showcase`](../../examples/showcase)。如果想看几乎只有组件和故事的目录，请查看[简洁的 React 版](https://aozame-io.github.io/soroe/demo/react/)。

## Soroe UI {#soroe-ui}

**[打开 Soroe UI](https://aozame-io.github.io/soroe/demo/ui/)**：构成 Soroe 自身界面的组件，以及 Web 应用中常用的组件，适用于 Preact、React 和 hono/jsx。它展示了如何把一整套设计系统放进 Soroe：设计令牌、组件列表、键盘操作测试和无障碍检查，并支持浅色与深色。源代码在 [`packages/ui`](../../packages/ui)。

## 同一个应用，七种渲染器 {#one-app-seven-renderers}

同一个商店管理后台：10 个组件和 45 个故事，包括用 play 函数编写的表单测试，以及用 [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md) 模拟请求的
页面。

| 目录                                                     | 源代码                                               | 指南                                         |
| -------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------- |
| [React](https://aozame-io.github.io/soroe/demo/react/)   | [`examples/apps/react`](../../examples/apps/react)   | [React](./get-started/frameworks/react.md)   |
| [Preact](https://aozame-io.github.io/soroe/demo/preact/) | [`examples/apps/preact`](../../examples/apps/preact) | [Preact](./get-started/frameworks/preact.md) |
| [Vue](https://aozame-io.github.io/soroe/demo/vue/)       | [`examples/apps/vue`](../../examples/apps/vue)       | [Vue](./get-started/frameworks/vue.md)       |
| [Svelte](https://aozame-io.github.io/soroe/demo/svelte/) | [`examples/apps/svelte`](../../examples/apps/svelte) | [Svelte](./get-started/frameworks/svelte.md) |
| [Lit](https://aozame-io.github.io/soroe/demo/lit/)       | [`examples/apps/lit`](../../examples/apps/lit)       | [Lit](./get-started/frameworks/lit.md)       |
| [hono/jsx](https://aozame-io.github.io/soroe/demo/hono/) | [`examples/apps/hono`](../../examples/apps/hono)     | [hono/jsx](./get-started/frameworks/hono.md) |
| [纯 HTML](https://aozame-io.github.io/soroe/demo/html/)  | [`examples/apps/html`](../../examples/apps/html)     | [HTML](./get-started/frameworks/html.md)     |

## 框架与样式 {#frameworks-and-styling}

| 目录                                                             | 源代码                                           | 指南                                               |
| ---------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------- |
| [Next.js](https://aozame-io.github.io/soroe/demo/nextjs/)        | [`examples/nextjs`](../../examples/nextjs)       | [Next.js](./get-started/frameworks/nextjs.md)      |
| [Nuxt](https://aozame-io.github.io/soroe/demo/nuxt/)             | [`examples/nuxt`](../../examples/nuxt)           | [Nuxt](./get-started/frameworks/nuxt.md)           |
| [SvelteKit](https://aozame-io.github.io/soroe/demo/sveltekit/)   | [`examples/sveltekit`](../../examples/sveltekit) | [SvelteKit](./get-started/frameworks/sveltekit.md) |
| [Astro](https://aozame-io.github.io/soroe/demo/astro/)           | [`examples/astro`](../../examples/astro)         | [Astro](./get-started/frameworks/astro.md)         |
| [Tailwind CSS](https://aozame-io.github.io/soroe/demo/tailwind/) | [`examples/tailwind`](../../examples/tailwind)   | [样式与 CSS](./configure/styling-and-css.md)       |

## 目录界面的主题 {#themes-for-the-catalog-ui}

同一个 React 店铺后台，十种外观：每个目录都用[主题](./configure/theming.md)改变了 Soroe 自身界面的样子。它们都设置了主题的全部变量、
徽标或标题、网站图标和文档页面的颜色，并用同样的颜色绘制组件。每个目录的 Welcome 页面列出了做这些事的文件。

| 目录                                                                    | 源代码                                                         | 改了什么                                                     |
| ----------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------ |
| [Terminal](https://aozame-io.github.io/soroe/demo/theme-terminal/)      | [`examples/themes/terminal`](../../examples/themes/terminal)   | 黑底绿字，一种等宽网络字体，直角，条目名像文件名             |
| [Newsprint](https://aozame-io.github.io/soroe/demo/theme-newsprint/)    | [`examples/themes/newsprint`](../../examples/themes/newsprint) | 衬线网络字体，黑色线条，一种红色，面板在右侧                 |
| [Neon](https://aozame-io.github.io/soroe/demo/theme-neon/)              | [`examples/themes/neon`](../../examples/themes/neon)           | 紫色表面，品红强调色，标签页和开关用青色，带徽标图片         |
| [Blueprint](https://aozame-io.github.io/soroe/demo/theme-blueprint/)    | [`examples/themes/blueprint`](../../examples/themes/blueprint) | 蓝底白线，选中项为白色，条目名全部大写                       |
| [Matcha](https://aozame-io.github.io/soroe/demo/theme-matcha/)          | [`examples/themes/matcha`](../../examples/themes/matcha)       | 抹茶绿，圆润的网络字体，大圆角，更高的控件                   |
| [High contrast](https://aozame-io.github.io/soroe/demo/theme-contrast/) | [`examples/themes/contrast`](../../examples/themes/contrast)   | 黑、白加一种颜色，浅色和深色，更大的文字                     |
| [Sumi](https://aozame-io.github.io/soroe/demo/theme-sumi/)              | [`examples/themes/sumi`](../../examples/themes/sumi)           | 明朝体，和纸的颜色，界面和侧边栏条目为日语                   |
| [Harbor](https://aozame-io.github.io/soroe/demo/theme-harbor/)          | [`examples/themes/harbor`](../../examples/themes/harbor)       | 设想为一家公司的设计系统：徽标，以及自己的浅色主题和深色主题 |
| [Ember](https://aozame-io.github.io/soroe/demo/theme-ember/)            | [`examples/themes/ember`](../../examples/themes/ember)         | 温暖的深棕色，橙色强调色，带徽标图片                         |
| [Arcade](https://aozame-io.github.io/soroe/demo/theme-arcade/)          | [`examples/themes/arcade`](../../examples/themes/arcade)       | 像素网络字体，藏青加黄色，更大的文字，没有圆角               |

<!-- translated from: 097fd95ce719 -->
