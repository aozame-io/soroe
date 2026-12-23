# “代码”面板

插件面板的**代码**标签页，以及文档页中故事下方的“显示代码”，会显示故事的源代码，带有语法高亮和行号。

![按钮故事下方的代码面板，显示故事的 JSX 和“复制”按钮](../../images/zh/code-panel.webp)

## 显示的内容 {#what-is-shown}

默认情况下（`type: 'auto'`），没有自己的 `render` 函数的故事显示为根据当前 args 生成的标记（例如
`<Button label="Save" primary />`），并随控件变化。带有 `render` 函数的故事，以及无法生成标记的渲染器，则按文件中的写法显示。可以通过
`parameters.docs.source` 修改：

| 键          | 含义                                                                          |
| ----------- | ----------------------------------------------------------------------------- |
| `code`      | 原样显示这个字符串                                                            |
| `type`      | `'code'`（源代码原文）、`'dynamic'`（根据当前 args 生成）或 `'auto'`          |
| `transform` | `(code, context) => string`，改写显示的内容；可以是异步的                     |
| `language`  | 用于高亮和标签的语言（默认 `tsx`）                                            |
| `format`    | `false` 保留原有缩进                                                          |
| `dark`      | `true` 在文档页面中用深色主题显示代码，`false` 用浅色主题（默认跟随页面主题） |

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AsWritten: Story = {
  parameters: { docs: { source: { type: 'code' } } },
};

export const Simplified: Story = {
  args: { primary: true },
  parameters: {
    docs: {
      source: { transform: (code: string) => code.replaceAll('primary={true}', 'primary') },
    },
  },
};

export const HandWritten: Story = {
  parameters: {
    docs: { source: { code: '<Button label="Button" />', language: 'html' } },
  },
};
```

## 隐藏标签页 {#hiding-the-tab}

在故事、meta 或预览中设置 `parameters.docs.codePanel: false`，可以去掉“代码”标签页。

<!-- translated from: 755c13d4b31f -->
