# 主题

themes 插件会在工具栏中添加切换组件主题的工具：只有浅色和深色时是按钮，主题更多时是菜单。请在配置中启用它，然后根据你的样式切换主题的方式选择装饰器。选择名为 `dark` 的主题时，如果你的样式没有为页面设置颜色，故事背后的页面也会变为深色。

![工具栏中的主题菜单，有 Indigo、Forest 和 Sunset，下方是商店页面](../../images/zh/themes.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/themes'] });
```

## 类名或 data 属性 {#class-names-or-data-attributes}

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';
import { withThemeByDataAttribute } from '@soroe/soroe/addons/themes';

const preview: Preview = {
  decorators: [
    // Sets data-theme="light" or "dark" on <html>
    withThemeByDataAttribute({ themes: { light: 'light', dark: 'dark' }, defaultTheme: 'light' }),
  ],
};

export default preview;
```

`withThemeByClassName({ themes: { light: '', dark: 'dark' }, defaultTheme: 'light' })` 则改为在元素上添加类名（适合 Tailwind 的 `dark` 类）。两者都接受
`parentSelector`（默认为 `html`），data 属性的装饰器还接受 `attributeName`（默认为 `data-theme`）。

## 主题 provider {#theme-providers}

对于通过 React provider 接收主题对象的 CSS-in-JS 库，请使用 `@soroe/soroe/addons/themes/react` 的 `withThemeFromJSXProvider`：

```tsx file=.soroe/preview.tsx project=provider
import type { Preview } from '@soroe/soroe';
import { withThemeFromJSXProvider } from '@soroe/soroe/addons/themes/react';
import { createContext, type ReactNode } from 'react';

const light = { background: '#fff', text: '#111' };
const dark = { background: '#111', text: '#eee' };
const ThemeContext = createContext(light);

function ThemeProvider({ theme, children }: { theme: typeof light; children?: ReactNode }) {
  return <ThemeContext value={theme}>{children}</ThemeContext>;
}

const preview: Preview = {
  decorators: [
    withThemeFromJSXProvider({
      themes: { light, dark },
      defaultTheme: 'light',
      Provider: ThemeProvider,
    }),
  ],
};

export default preview;
```

```ts file=soroe.config.ts project=provider
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/themes'] });
```

还可以传入 `GlobalStyles`，它是与故事一起渲染的组件。

## 每个故事的主题 {#per-story}

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AlwaysDark: Story = { parameters: { themes: { themeOverride: 'dark' } } };
export const NoTheme: Story = { parameters: { themes: { disable: true } } };
```

也可以在[设置页面](../configure/features-and-behavior.md#theme)选择主题，所做的选择会保留到下次访问。

themes 插件改变的是组件的外观。要更改目录界面自身的主题，参见[界面主题](../configure/theming.md)。

<!-- translated from: c7787d94584c -->
