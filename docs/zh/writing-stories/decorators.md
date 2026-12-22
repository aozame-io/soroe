# 装饰器

装饰器给故事包上额外的内容：内边距、布局、主题或数据的 provider、模拟的路由器等。它是一个函数，接收故事（作为可以渲染的组件）和故事
上下文，并返回要渲染的内容。

## 包裹故事 {#wrapping-a-story}

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  decorators: [
    (Story) => (
      <div style={{ margin: '3em' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
```

在 React、Preact 和 hono 中渲染 `<Story />`。在其他渲染器中调用 `Story()`，并返回该渲染器能理解的内容（HTML 字符串、带有 `<story />` 的
Vue 组件、Svelte 的 `{ Component, props }`）。参见[各框架的页面](../get-started/frameworks/index.md)。

## 使用上下文 {#using-the-context}

第二个参数是故事上下文，包含 `args`、`globals`、`parameters`、`title`、`name`、`viewMode` 等。常见的用法是根据工具栏的 globals 切换主题：

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Color theme',
      defaultValue: 'light',
      toolbar: { title: 'Theme', items: ['light', 'dark'] },
    },
  },
  decorators: [
    (Story, { globals }) => (
      <div data-theme={globals['theme'] === 'dark' ? 'dark' : 'light'}>
        <Story />
      </div>
    ),
  ],
};

export default preview;
```

`Story` 也接受更新后的 args，适合包裹层需要改变故事所接收的值的情况：React 中写 `<Story args={{ ...context.args, disabled: true }} />`，
其他渲染器中写 `Story({ args: { disabled: true } })`。

## Provider {#providers}

读取 React 上下文（主题 provider、查询客户端、store）的组件需要外层有对应的 provider。请把它放在装饰器中：像下面这样写在 meta 上，应用于
一个文件的故事；写在预览文件中，则应用于所有故事：

```tsx file=src/theme.tsx project=provider
import { createContext, useContext, type ReactNode } from 'react';

const ThemeContext = createContext<'light' | 'dark'>('light');

export function ThemeProvider({
  theme,
  children,
}: {
  theme: 'light' | 'dark';
  children: ReactNode;
}) {
  return <ThemeContext value={theme}>{children}</ThemeContext>;
}

export const useTheme = () => useContext(ThemeContext);
```

```tsx file=src/components/ThemedLabel.stories.tsx project=provider
import type { Meta, StoryObj } from '@soroe/soroe';

import { ThemeProvider, useTheme } from '../theme';

function ThemedLabel() {
  return <span>Current theme: {useTheme()}</span>;
}

const meta = {
  component: ThemedLabel,
  decorators: [
    (Story) => (
      <ThemeProvider theme="dark">
        <Story />
      </ThemeProvider>
    ),
  ],
} satisfies Meta<typeof ThemedLabel>;

export default meta;
export const Dark: StoryObj<typeof meta> = {};
```

要从工具栏切换多个主题，可以使用 themes 插件提供的现成装饰器（[主题](../essentials/themes.md)）。

## 顺序 {#order}

装饰器由内向外应用：先是故事自身的装饰器，然后是 meta 的，接着是预览的，最后是插件添加的。因此在你自己编写的装饰器中，预览的装饰器位于
最外层。

## 在装饰器中使用 hook {#hooks-in-decorators}

装饰器可以使用所在框架的 hook（在 React 中，装饰器作为组件渲染）。`useArgs`、`useGlobals`、`useParameter`、`useEffect` 和 `useChannel`
等与框架无关的 hook 由 `@soroe/soroe/preview-api` 提供（参见[插件 API](../addons/addons-api.md#preview)）。

<!-- translated from: f5e5e5664d01 -->
