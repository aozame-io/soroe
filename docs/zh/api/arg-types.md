# ArgTypes

`argTypes` 用于描述 args：“控件”面板如何编辑它们，以及文档页如何列出它们。可以写在 meta、故事或预览中，并按 arg 和字段逐一合并。

| 字段                         | 含义                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| `control`                    | 控件类型、`{ type, min, max, step, presetColors, labels, accept }`，或用 `false` 隐藏 |
| `options`                    | 允许的值，用于 `select`、`radio` 和 `check` 控件                                      |
| `mapping`                    | 选项键 → 传给故事的值                                                                 |
| `if`                         | `{ arg \| global, truthy?, exists?, eq?, neq? }`：仅在匹配时显示                      |
| `description`                | args 表中显示的 Markdown                                                              |
| `name`                       | 显示名称                                                                              |
| `type`                       | `'string'` 或 `{ name, required }`                                                    |
| `action`                     | 在“操作”面板中以此名称记录调用                                                        |
| `table.category`             | 表格和“控件”面板中的分组标题                                                          |
| `table.type.summary`         | 表格中显示的类型                                                                      |
| `table.defaultValue.summary` | 表格中显示的默认值                                                                    |
| `table.subcategory`          | 分组内的第二级标题                                                                    |
| `table.readonly`             | 显示控件，但不允许修改                                                                |
| `table.disable`              | 隐藏该行                                                                              |

控件类型：`text`、`number`、`range`、`boolean`、`color`、`date`、`object`、`select`、`multi-select`、`radio`、`inline-radio`、`check`、`inline-check`、`function`、`file`。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  argTypes: {
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large'],
      description: 'How much room the button takes',
      table: { category: 'Appearance', defaultValue: { summary: 'medium' } },
    },
    backgroundColor: { control: 'color', table: { category: 'Appearance' } },
    onClick: { action: 'clicked', table: { category: 'Events' } },
  },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

组件的 props 会自动成为 argTypes（[Docgen](../writing-docs/autodocs.md#docgen)），没有对应 props 的 arg 则根据其值获得控件
（[控件](../essentials/controls.md#inferred-controls)）。请补充它们没有涵盖的部分：你写的 `argTypes` 优先。

<!-- translated from: 4f733a62af96 -->
