# 工具栏与 globals

globals 是应用于所有故事而不是单个故事的值：主题、区域设置、密度等。请在预览文件中用 `globalTypes` 定义，其中带有 `toolbar` 的会在工具栏中显示菜单。故事从
`context.globals` 读取当前值，通常是在装饰器中读取。

![项目自己添加的工具栏菜单 Density，打开后有 Comfortable 和 Compact](../../images/zh/toolbar-globals.webp)

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  globalTypes: {
    density: {
      description: 'Spacing of components',
      toolbar: {
        title: 'Density',
        items: [
          { value: 'comfortable', title: 'Comfortable' },
          { value: 'compact', title: 'Compact' },
        ],
      },
    },
  },
  initialGlobals: { density: 'comfortable' },
  decorators: [
    (Story, { globals }) => (
      <div style={{ padding: globals['density'] === 'compact' ? 4 : 16 }}>
        <Story />
      </div>
    ),
  ],
};

export default preview;
```

- `items` 可以是字符串（同时用作值和标题），也可以是 `{ value, title }` 对象。
- `initialGlobals` 设置打开目录时的值；在 globals 的类型定义中写 `defaultValue`，可以只对单个值起到同样的作用。
- 只有浅色和深色两项的菜单会显示为切换按钮。`theme` 的其他菜单，以及 `locale`、`lang`、`language` 的菜单，会显示图标而不是当前值（0.1.0-alpha.4 之后新增，[更新内容](../whats-new.md)）。
- 所选的值保留在 URL 中（`globals=density:compact`）。

## 在故事中固定 globals {#pinning-globals-in-stories}

在 meta 或故事上设置 `globals`，可以为这些故事固定某个值。选中这样的故事时，工具栏会将该菜单显示为锁定状态：

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;

export const Compact: StoryObj<typeof meta> = { globals: { density: 'compact' } };
```

## 在代码中读取和更改 globals {#reading-and-changing-globals-in-code}

装饰器、`render` 和 `play` 可以从上下文中获得 `globals`。在装饰器和插件中，`@soroe/soroe/preview-api` 的 `useGlobals()` 返回 globals 以及用于更新它们的函数。

内置工具也使用 globals：`backgrounds`、`viewport`、`measureEnabled`、`outline` 和 `vision`；插件会添加自己的值，例如 i18n 插件的 `locale`。

<!-- translated from: 32449e4bc0f5 -->
