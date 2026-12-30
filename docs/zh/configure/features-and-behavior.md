# 功能与行为

目录界面通过 `.soroe/manager.ts` 中的 `addons.setConfig()` 配置。选项名称与 Storybook 相同。

```ts file=.soroe/manager.ts
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  navSize: 320,
  bottomPanelHeight: 300,
  rightPanelWidth: 400,
  panelPosition: 'right',
  showNav: true,
  showPanel: true,
  showToolbar: true,
  enableShortcuts: true,
  selectedPanel: 'controls',
  toolbar: {
    zoom: { hidden: true },
  },
});
```

| 选项                                  | 含义                                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------------------- |
| `navSize`                             | 侧边栏宽度（像素），在用户拖动之前有效                                                |
| `bottomPanelHeight`                   | 底部面板的高度                                                                        |
| `rightPanelWidth`                     | 右侧面板的宽度                                                                        |
| `panelPosition`                       | `'bottom'` 或 `'right'`                                                               |
| `showNav`、`showPanel`、`showToolbar` | 初始是否显示。用户在 UI 中的选择优先                                                  |
| `enableShortcuts`                     | `false` 关闭键盘快捷键                                                                |
| `selectedPanel`                       | 启动时选中的面板的 id                                                                 |
| `toolbar.<id>.hidden`                 | 隐藏工具栏中的某个工具。`renderTime` 在设为 `false` 之前不显示（见下文）              |
| `sidebar`                             | `showRoots`、`collapsedRoots`、`renderLabel`（[侧边栏与 URL](./sidebar-and-urls.md)） |
| `theme`                               | UI 主题（[界面主题](./theming.md)）                                                   |
| `locale`                              | UI 的语言：`'en'`、`'ja'` 或 `'zh-CN'`（见下文）                                      |
| `componentLocale`                     | `'browser'` 让组件一开始就使用浏览器的语言（见下文）                                  |
| `layoutCustomisations`                | 决定每个故事布局的函数（见下文）                                                      |

工具栏中各工具的 id，从左到右依次为：

| id                             | 工具                                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------------------ |
| `sidebar`                      | 显示和隐藏侧边栏的按钮                                                                     |
| `zoom`                         | 放大、缩小和恢复                                                                           |
| `storybook/background`         | [背景](../essentials/backgrounds.md)和网格                                                 |
| `storybook/outline`            | [Outline](../essentials/measure-and-outline.md)                                            |
| `storybook/viewport`           | [视口](../essentials/viewport.md)                                                          |
| `storybook/a11y/vision`        | 视觉模拟器（安装 [`@soroe/addon-a11y`](../writing-tests/accessibility-testing.md) 后出现） |
| `storybook/measure-addon/tool` | [标尺和测量](../essentials/measure-and-outline.md)                                         |
| `soroe/color-picker/tool`      | [取色器](../essentials/color-picker.md)                                                    |
| `global:<名称>`                | 自定义[全局变量](../essentials/toolbars-and-globals.md)的菜单                              |
| `renderTime`                   | [渲染时间](#render-time)                                                                   |
| `compare`                      | [比较更改前后](../sharing/compare.md)                                                      |
| `play`                         | 运行交互，仅在设置为[打开时不运行](../writing-tests/interaction-testing.md)期间出现        |
| `remount`                      | 重新加载故事                                                                               |
| `fullscreen`                   | 全屏                                                                                       |
| `eject`                        | 在新标签页中打开画布                                                                       |
| `copy`、`copy-markdown`        | 复制链接；设置了 [`share`](../sharing/links.md) 时，还可以复制为 Markdown 格式             |
| `open-in-editor`               | 在编辑器中打开文件（开发服务器）                                                           |
| `addons`                       | 显示和隐藏插件面板的按钮                                                                   |

插件工具的 id 是[添加时指定](../addons/addon-types.md)的 id。

## 渲染时间 {#render-time}

工具栏可以以毫秒显示故事的渲染时间。默认关闭，用以下设置开启：

```ts file=.soroe/manager.ts project=render-time
import { addons } from '@soroe/soroe/manager';

addons.setConfig({ toolbar: { renderTime: { hidden: false } } });
```

在文档页面中，显示的是包括其中所有故事在内的整个页面的时间。不含加载代码的时间。

## 语言 {#language}

![侧边栏的齿轮菜单：关于、键盘快捷键、语言、主题以及布局开关](../../images/zh/settings-menu.webp)

目录界面提供英文、日文和简体中文。使用以下各项中最先适用的一项：

1. 用户在设置菜单的**语言**中为目录界面选择的语言
2. `addons.setConfig()` 中的 `locale`
3. 浏览器的语言；如果界面没有该语言的翻译，则为英文

```ts file=.soroe/manager.ts project=locale
import { addons } from '@soroe/soroe/manager';

addons.setConfig({ locale: 'ja' });
```

文档页自动添加的标题和表格也使用同一语言。故事的名称、你自己编写的文字、无障碍检查的结果以及 CLI 的消息不会翻译。

同一页面还可以单独选择组件的语言。可选项是项目已声明的语言：[`globalTypes`](../essentials/toolbars-and-globals.md) 中
`locale` 工具栏菜单的各项，或 [i18n 插件](../addons/bundled/i18n.md)的区域设置。它与工具栏菜单一样设置 `locale` 全局变量，浏览器会将其保留到下次访问。
在 `globals=` 中指定了区域设置的链接，以及自行设定了区域设置的故事，优先于此设置。

在用户做出选择之前，组件以项目自身的语言显示。如果希望一开始就使用浏览器的语言，请设置 `componentLocale`：

```ts file=.soroe/manager.ts project=component-locale
import { addons } from '@soroe/soroe/manager';

addons.setConfig({ componentLocale: 'browser' });
```

首次访问时，会使用已声明的语言中与浏览器语言最接近的一种：例如浏览器为 `en-GB` 而项目只有 `en-US` 时，使用 `en-US`；但不会向使用繁体中文的访问者显示简体中文。
没有相近的语言时，保持项目自身的语言。设置页面会增加**自动**选项。链接中始终包含语言，因此任何人打开看到的都一样。
测试和截图不经过目录界面、直接打开故事，因此其语言不变。如果故事的 play 函数会查找某种语言的文字，请用 `globals: { locale: 'en' }` 指定语言，因为在目录中它也会以访问者的语言运行。

**与 Storybook 的区别**：Storybook 的界面只有英文，也没有针对组件的设置。

## 主题 {#theme}

设置菜单中还有**主题**页面，可以分别为界面和组件选择：

- **目录界面的主题**：浅色、深色或自动。自动使用 `addons.setConfig()` 中的 `theme`（[界面主题](./theming.md)），没有时跟随操作系统设置。如果用户选择的模式与
  你的主题不同，界面会保留品牌和字体，颜色则使用内置的配色。
- **浅色背景**：米白（默认，偏冷的浅灰色）或白色。用于浅色的目录界面，以及组件背后的画布；深色主题下画布也使用这个颜色。
  页面自己的背景、[背景工具](../essentials/backgrounds.md)以及主题中设置的颜色优先。
- **组件的主题**：`globalTypes` 中 `theme` 工具栏菜单的各项，或 [themes 插件](../essentials/themes.md)的主题。其行为与上面的组件语言相同。
- **组件的浅色 / 深色**：使用 [dark-mode 插件](../addons/bundled/dark-mode.md)时，可以只为故事和文档页面选择模式。插件的工具栏按钮也会设置它。

**与 Storybook 的区别**：Storybook 没有这个页面。

## 每个故事的布局 {#per-story-layout}

`layoutCustomisations` 根据当前状态决定是否显示侧边栏、工具栏和面板。返回 `undefined` 则保留用户的选择：

```ts file=.soroe/manager.ts project=custom
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  layoutCustomisations: {
    // No toolbar on docs pages
    showToolbar: (state, defaultValue) => (state.viewMode === 'docs' ? false : defaultValue),
  },
});
```

## 关闭功能 {#turning-features-off}

内置的工具和面板在 `soroe.config.ts` 中用 `features` 关闭（[基本功能](../essentials/index.md)）。

<!-- translated from: febcb8efe36c -->
