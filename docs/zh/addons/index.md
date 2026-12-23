# 插件

插件（addon）用于扩展目录：在 UI 中可以添加故事旁边的面板、工具栏中的工具、键盘快捷键和整页页面，在画布中可以添加装饰器、parameters 和 globals。
内置功能（控件、操作、交互以及工具栏中的工具）也是用同样的 API 编写的。

## 安装插件 {#installing-addons}

在 `soroe.config.ts` 中以包名或路径列出插件：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [
    // Bundled with soroe
    '@soroe/soroe/addons/themes',
    // A local folder with manager.ts and/or preview.ts
    './addons/notes',
    // With options, passed to the addon's preset
    { name: './addons/flags', options: { strict: true } },
  ],
});
```

```ts file=addons/notes/manager.ts
import { addons, h, types, useParameter } from '@soroe/soroe/manager';

function NotesPanel(): HTMLElement {
  const notes = useParameter('notes', 'No notes for this story.');
  return h('div', { style: 'padding: 12px' }, String(notes));
}

addons.register('acme/notes', () => {
  addons.add('acme/notes/panel', { type: types.PANEL, title: 'Notes', render: () => NotesPanel() });
});
```

```ts file=addons/flags/preset.ts
export const previewAnnotations = (entries: string[] = [], options: { strict?: boolean } = {}) => [
  ...entries,
  options.strict === true ? './strict.ts' : './preview.ts',
];
```

```ts file=addons/flags/preview.ts
export const parameters = { flags: { strict: false } };
```

```ts file=addons/flags/strict.ts
export const parameters = { flags: { strict: true } };
```

条目的解析方式与 Storybook 解析 `main.ts` 中的 `addons` 相同：

1. 如果存在 `<name>/preset`，它就是[预设](./writing-presets.md)，由其中的 `managerEntries` 和 `previewAnnotations` 指明要加载哪些文件。
2. 否则加载 `<name>/manager` 和 `<name>/preview` 中存在的文件（通过包的 `exports`，或文件夹中的 `manager.ts` / `preview.ts`）。
3. 都不存在时，构建会停止并显示 `Could not resolve addon …`。

先是内置功能，然后按列出的顺序加载插件。在画布中，装饰器按这个顺序层层包裹，预览文件中的装饰器位于最外层。配置更改后开发服务器会重新构建；更改插件的
管理器代码后，请重新加载页面。

## 自带插件 {#bundled-addons}

以下插件随 Soroe 提供，与 Storybook 中对应的插件一样，只有列出时才会添加：

| 条目                                | 添加的内容                                                                                                              |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `@soroe/soroe/addons/themes`        | 组件的主题切换器（[主题](../essentials/themes.md)）                                                                     |
| `@soroe/soroe/addons/i18n`          | “区域设置”菜单（[区域设置](./bundled/i18n.md)）                                                                         |
| `@soroe/soroe/addons/pseudo-states` | 强制显示 `:hover`、`:focus` 等状态（[伪类状态](./bundled/pseudo-states.md)）                                            |
| `@soroe/soroe/addons/devtools`      | 所指元素的样式、深色模式等媒体特性、“控制台”面板（[DevTools](./bundled/devtools.md)）                                   |
| `@soroe/soroe/addons/draw`          | 用于在线评审：在故事和文档页面上使用激光笔、画笔、图形和文字（[绘制](./bundled/draw.md)）                               |
| `@soroe/soroe/addons/pin-notes`     | 针对故事元素的备注，可复制为 Markdown（[图钉备注](./bundled/pin-notes.md)）                                             |
| `@soroe/soroe/addons/export`        | 把故事和文档页面保存为 PNG、WebP、SVG 或 PDF，把构建好的目录保存为 ZIP（[导出](./bundled/export.md)）                   |
| `@soroe/soroe/addons/links`         | 故事之间的链接（[链接](./bundled/links.md)）                                                                            |
| `@soroe/soroe/addons/design`        | 显示 Figma 画框或图片的“设计”面板（[设计稿](./bundled/design.md)）                                                      |
| `@soroe/soroe/addons/tag-badges`    | 侧边栏和工具栏中的标签徽章（[标签徽章](./bundled/tag-badges.md)）                                                       |
| `@soroe/soroe/addons/dark-mode`     | 目录界面的浅色/深色切换（[深色模式](./bundled/dark-mode.md)）                                                           |
| `@soroe/soroe/addons/react-router`  | React 故事中的 React Router，以及日志面板（[React Router](./bundled/react-router.md)）                                  |
| `@soroe/soroe/addons/msw`           | 故事中的 Mock Service Worker（[模拟网络请求](../writing-stories/mocking-data-and-modules/mocking-network-requests.md)） |
| `@soroe/soroe/addons/rtl`           | 将故事切换为从右到左显示的按钮（[RTL](./bundled/rtl.md)）                                                               |
| `@soroe/soroe/addons/react-i18next` | React 故事中的 react-i18next，通过“区域设置”菜单切换（[react-i18next](./bundled/react-i18next.md)）                     |

### 独立包中的插件 {#addons-in-their-own-packages}

以下插件是独立的包。请安装与 `@soroe/soroe` 相同的版本，并在 `addons` 中列出：

| 包                  | 添加的内容                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------- |
| `@soroe/addon-a11y` | 无障碍面板、视觉模拟器，以及测试中的无障碍检查（[无障碍测试](../writing-tests/accessibility-testing.md)） |
| `@soroe/addon-mdx`  | 用 MDX 编写的文档页（[MDX](../writing-docs/mdx.md)）                                                      |

### Storybook 插件名称 {#storybook-addon-names}

Storybook 的 `main.ts` 中的 `addons` 列表可以原样复制。由 Soroe 自身提供功能的插件，只需列出名称，无需安装对应的包；但在 Soroe 中也是独立包的两个插件需要安装：

| 列出的名称                                                                                                                                                                                                                                                                                                                             | 加载内容                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `@storybook/addon-themes`、`@storybook/addon-links`、`@storybook/addon-designs`、`storybook-addon-pseudo-states`、`storybook-addon-tag-badges`、`storybook-dark-mode`、`@vueless/storybook-dark-mode`、`storybook-addon-remix-react-router`、`storybook-i18n`、`storybook-react-i18next`、`storybook-addon-rtl`、`msw-storybook-addon` | 上面的自带插件                                                            |
| `@storybook/addon-a11y`                                                                                                                                                                                                                                                                                                                | 已安装时加载 `@soroe/addon-a11y`。未安装时不加载任何内容，并显示警告      |
| `@storybook/addon-docs`                                                                                                                                                                                                                                                                                                                | 已安装时加载 `@soroe/addon-mdx`（选项原样传递）。自动生成的文档页是内置的 |
| `@storybook/addon-vitest`、`@storybook/addon-coverage`、`@storybook/addon-mcp`，以及以前的 essentials（`@storybook/addon-essentials`、`-actions`、`-backgrounds`、`-controls`、`-highlight`、`-interactions`、`-measure`、`-outline`、`-toolbars`、`-viewport`）                                                                       | 不加载任何内容：这些功能是内置的                                          |
| `@storybook/addon-onboarding`、`@chromatic-com/storybook`、`@storybook/addon-webpack5-compiler-swc`、`-babel`、`@storybook/addon-styling-webpack`                                                                                                                                                                                      | 不加载任何内容，并显示警告：没有对应功能                                  |

设置 `managerMode: 'react'` 时，如果安装了第一行中的包，就会加载该包而不是自带插件（`msw-storybook-addon` 在两种模式下都是如此）。导入仍然使用 Soroe 的
模块名（`@soroe/soroe/addons/themes`，而不是 `@storybook/addon-themes`），参见[从 Storybook 迁移](../migration.md#3-rewrite-imports)。

## Storybook 插件 {#storybook-addons}

为 Storybook 基于 React 的 UI 编写的插件包可以在兼容模式下运行，参见 [Storybook 插件](./storybook-addons.md)。

## 编写插件 {#writing-addons}

- [编写插件](./writing-addons.md)：分步指南
- [插件类型](./addon-types.md)：面板、工具和页面
- [插件 API](./addons-api.md)：hook、管理器 API 和预览 API
- [编写预设](./writing-presets.md)

<!-- translated from: 356d19165d3a -->
