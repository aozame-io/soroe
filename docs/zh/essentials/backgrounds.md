# Backgrounds

工具栏中的 backgrounds 工具可以更改故事背后的颜色，并绘制用于检查对齐的网格。在文档页面中，背景位于每个故事的后面。设置的格式与 Storybook 9 相同。

![显示网格的故事，以及打开的背景颜色菜单，列出 Paper、Mint 和 Night](../../images/zh/backgrounds.webp)

这里更改的只是颜色。如果组件有深色模式，请使用[主题](./themes.md)或[深色模式插件](../addons/bundled/dark-mode.md)。没有设置自己的 `options` 时，菜单中有浅灰色和深灰色。

## 选项 {#options}

在 `parameters.backgrounds.options` 中以 id 为键列出颜色：

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    backgrounds: {
      options: {
        light: { name: 'Light', value: '#ffffff' },
        dark: { name: 'Dark', value: '#1b1d24' },
        brand: { name: 'Brand', value: '#eef0ff' },
      },
      grid: { cellSize: 20 },
    },
  },
  // Which option is selected when the catalog opens
  initialGlobals: { backgrounds: { value: 'light' } },
};

export default preview;
```

所选背景是 globals 中的 `backgrounds`：`{ value: '<id>', grid: boolean }`。它会保留在 URL 中（`globals=backgrounds.value:dark`）。

## 每个故事的背景 {#per-story}

用 `globals` 为故事固定背景。工具会显示为锁定状态：

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const OnDark: Story = {
  globals: { backgrounds: { value: 'dark', grid: true } },
};

export const NoBackgroundTool: Story = {
  parameters: { backgrounds: { disable: true } },
};
```

| 参数                                  | 含义                                                                    |
| ------------------------------------- | ----------------------------------------------------------------------- |
| `backgrounds.options`                 | `{ [id]: { name, value } }`                                             |
| `backgrounds.grid.cellSize`           | 网格单元的大小（像素，默认 20）                                         |
| `backgrounds.grid.cellAmount`         | 每隔多少条线加深一条（默认 5）                                          |
| `backgrounds.grid.opacity`            | 线条的不透明度（默认 0.5）                                              |
| `backgrounds.grid.offsetX`、`offsetY` | 网格的起始位置（像素。`padded` 布局默认 16，文档页面默认 20，其他为 0） |
| `backgrounds.grid.disable`            | 移除网格开关                                                            |
| `backgrounds.disable`                 | 对这些故事移除该工具                                                    |

<!-- translated from: f1066569a8d5 -->
