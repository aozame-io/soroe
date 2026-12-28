# 深色模式

dark-mode 插件会在工具栏中添加一个按钮，用于在浅色和深色主题之间切换目录界面。它会记住你的选择，并通知你的故事。它读取的 parameters 与社区插件
`storybook-dark-mode`（及其分支 `@vueless/storybook-dark-mode`）相同。

![以深色模式显示的商店页面；工具栏的月亮按钮变成了太阳](../../../images/zh/dark-mode.webp)

没有它时，UI 跟随操作系统设置，或[设置页面](../../configure/features-and-behavior.md#theme)中的选择。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/dark-mode'] });
```

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    darkMode: {
      // Mode on the first visit (default: the OS setting)
      current: 'light',
      // Changes to the UI's dark theme
      dark: { appBg: '#101114' },
      // Also put the `dark` / `light` class on the canvas's <html>
      stylePreview: true,
      classTarget: 'html',
    },
  },
};

export default preview;
```

所应用的模式依次为：用户用按钮或在设置页面选择的模式；`current`；操作系统设置（会跟随其变化）。所做的选择保存在 `localStorage` 中。

文档页面跟随界面的模式，并使用你为该模式指定的主题的颜色。使用 `stylePreview` 或 `useDarkMode()` 的故事，如果你的样式没有为页面设置颜色，其背后的页面也会跟随。

故事跟随界面的模式。要为故事单独选择模式，请使用设置页面的**组件的浅色 / 深色**（0.1.0-alpha.3 之后新增）。

| `parameters.darkMode`     | 作用                                                                          |
| ------------------------- | ----------------------------------------------------------------------------- |
| `current`                 | 首次访问时使用 `'light'` 或 `'dark'`                                          |
| `dark`、`light`           | 合并到 UI 深色/浅色主题上的主题变量（[界面主题](../../configure/theming.md)） |
| `darkClass`、`lightClass` | 每种模式的类名（字符串或列表）；默认为 `dark` / `light`                       |
| `classTarget`             | 在 UI 和画布中添加类名的元素的选择器；默认为 `body`                           |
| `stylePreview`            | 在画布中也把类名添加到 `classTarget`                                          |

## 在故事中使用模式 {#use-the-mode-in-stories}

`useDarkMode()` 返回故事是否应以深色显示，并在模式变化时重新渲染故事。在装饰器和 render 函数中，请从 `@soroe/soroe/addons/dark-mode` 导入：

```ts file=src/withMode.ts
import type { Decorator } from '@soroe/soroe';
import { useDarkMode } from '@soroe/soroe/addons/dark-mode';

export const withMode: Decorator = (Story) => {
  document.documentElement.dataset['mode'] = useDarkMode() ? 'dark' : 'light';
  return Story();
};
```

在 React 组件内部，请使用 `@soroe/soroe/addons/dark-mode/react` 的 React hook：

```tsx file=src/ThemeWrapper.tsx
import { useDarkMode } from '@soroe/soroe/addons/dark-mode/react';
import type { ReactNode } from 'react';

export function ThemeWrapper({ children }: { children: ReactNode }) {
  return <div className={useDarkMode() ? 'theme-dark' : 'theme-light'}>{children}</div>;
}
```

每次应用故事的模式时，插件都会在通道上发送 `DARK_MODE`（深色时为 `true`）；当故事发送 `UPDATE_DARK_MODE`（带有 `'light'`、`'dark'`，或不带参数表示切换）时，
插件会切换模式。这两个名称以 `DARK_MODE_EVENT_NAME` 和 `UPDATE_DARK_MODE_EVENT_NAME` 导出。

<!-- translated from: fda5bc918f92 -->
