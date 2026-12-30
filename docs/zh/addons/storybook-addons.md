# Storybook 插件

默认的目录界面不包含 React，因此体积很小（JavaScript 经 gzip 后约 140 KB）。为 Storybook 编写的插件包会在其 UI 中渲染 React 组件，因此需要 **React 兼容模式**。要原样使用这类包时，
请启用它：

```ts nocheck
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  managerMode: 'react',
  addons: ['@storybook/addon-themes'],
});
```

如果插件的预览部分导入了 `storybook/preview-api` 或其他 Storybook 模块，请在 `bunfig.toml` 中添加兼容插件：

```toml
[serve.static]
plugins = ["@soroe/soroe/storybook-compat"]
```

项目需要有 `react` 和 `react-dom`，UI 和插件共用项目的 React。在此模式下 UI 经 gzip 后约为 210 KB。

## 提供的内容 {#what-is-provided}

插件导入的 Storybook 模块会替换为 Soroe 的实现：

| Storybook 模块                                                                      | 提供的内容                                                                                                                                                                                                                                 |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `storybook/manager-api`（`@storybook/manager-api`）                                 | `addons`、`types` 和 React hook（`useStorybookApi`、`useStorybookState`、`useGlobals`、`useArgs` 等）                                                                                                                                      |
| `storybook/theming`（`@storybook/theming`）                                         | `create`、`themes`、`convert`、`ensure`，以及不依赖 emotion 的 `styled`、`css`、`keyframes`、`Global`、`ThemeProvider`、`useTheme`、`withTheme`、`jsx`（支持 `css` prop）                                                                  |
| `storybook/internal/components`（`@storybook/components`）                          | `Button`、`IconButton`、`ToggleButton`、`Select`、`AddonPanel`、`Badge`、`Placeholder`、`Separator`、`Spaced`、`Bar`、`ActionBar`、`TabsView`、`ScrollArea`、`Link`、`TooltipLinkList`、`WithTooltip`、`TabButton`、`H1`–`H3`、`P`、`Code` |
| `storybook/internal/core-events`、`storybook/internal/csf`、`storybook/preview-api` | `@soroe/soroe/core-events`、CSF 辅助函数、`@soroe/soroe/preview-api`                                                                                                                                                                       |
| `storybook/test`（`@storybook/test`）                                               | `@soroe/soroe/test`，因此仍然导入它的故事可以继续使用                                                                                                                                                                                      |
| `storybook/actions`（`@storybook/addon-actions`）                                   | `@soroe/soroe/actions`                                                                                                                                                                                                                     |
| `storybook/internal/types`                                                          | 仅类型                                                                                                                                                                                                                                     |

`@storybook/icons` 使用项目中的版本，或已安装的插件所附带的版本。

已用 `@storybook/addon-themes` 11.0.7、`@storybook/addon-designs` 13.0.0 和 `storybook-dark-mode` 5.0.0 验证。没有设置 `managerMode: 'react'` 而导入
Storybook 模块时，构建会停止，并提示使用该设置。

## 限制 {#limitations}

- 不包含 emotion 本身：`styled` 应用的是用原生 CSS 嵌套编写的类。
- 上面没有列出的组件（如 `TooltipProvider` 或 `PopoverProvider`）以及此模式下侧边栏的 `renderLabel` 均未提供，使用它们的插件无法运行。
- 以 React 19 为前提：ref 作为 props 传递，而不使用 `forwardRef`。

<!-- translated from: 8d43c48caca0 -->
