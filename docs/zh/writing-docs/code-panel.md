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

## 编辑代码 {#editing-the-code}

_0.1.0-beta.2 之后新增_

“代码”标签页中的代码可以直接修改。停止输入片刻后，故事的显示会随之更新，在 `soroe dev` 和已发布的目录中都一样。点击**撤销所有编辑**可以恢复原来的代码。

- 编辑只显示在你自己的页面上。它不会保存到文件，也不会包含在链接中，重新加载后就会消失。查看其他故事期间，编辑会保留
- 可以使用故事文件中用到的内容：它的导入、文件内的函数和常量。在 React、Preact 和 Hono 中还可以使用 `useState` 等 hook。其他的 `import` 在这里不起作用
- 代码有错误时，标签页会说明错误，画面上保留最后一次可用的版本
- 编辑自动生成的标记时，显示的是你写下的值，控件的更改不会反映到其中。按文件原样显示的故事仍会跟随控件。保留为 `() => {}` 的事件处理函数，其调用仍会记录在“操作”中
- 修改后的 `play` 函数会在重新运行故事时执行

**尚未支持**：Vue 和 Svelte 的标记、Angular 的故事，以及文档页面上的代码。如果网站的 Content Security Policy 禁止 `unsafe-eval`，则无法运行编辑后的代码。

## 隐藏标签页 {#hiding-the-tab}

在故事、meta 或预览中设置 `parameters.docs.codePanel: false`，可以去掉“代码”标签页。

<!-- translated from: 519e84eb8ea7 -->
