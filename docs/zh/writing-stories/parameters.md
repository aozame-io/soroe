# Parameters

parameters 是附加在故事上的静态具名设置。与 args 不同，它们不会显示在“控件”面板中，也不会在运行时改变。内置功能和插件会读取它们：`layout`
决定故事的位置，`backgrounds` 列出背景颜色，`a11y` 配置无障碍检查，`msw` 存放请求处理程序，等等。

## 故事、meta 和项目的 parameters {#story-meta-and-project-parameters}

parameters 可以在三个层级设置，并进行**深合并**：嵌套对象按键合并，更具体的层级优先。数组会被替换，而不是拼接。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    layout: 'centered',
    backgrounds: {
      options: {
        light: { name: 'Light', value: '#ffffff' },
        dark: { name: 'Dark', value: '#1b1d24' },
      },
    },
  },
};

export default preview;
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  // Adds a background option for this file; light and dark from the preview remain
  parameters: { backgrounds: { options: { brand: { name: 'Brand', value: '#eef0ff' } } } },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FullWidth: Story = {
  // Only this story fills the canvas
  parameters: { layout: 'fullscreen' },
};
```

## 读取 parameters {#reading-parameters}

装饰器、加载器、render 函数和 play 函数从上下文（`context.parameters`）中获得合并后的 parameters。插件用 `useParameter` 读取（参见
[插件 API](../addons/addons-api.md)）。

## 内置 parameters {#built-in-parameters}

| 参数          | 用途                                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `layout`      | `'padded'`（默认）、`'centered'` 或 `'fullscreen'`（[故事布局](../configure/story-layout.md)）                                       |
| `actions`     | `argTypesRegex`（[操作](../essentials/actions.md)）                                                                                  |
| `backgrounds` | `options`、`grid`、`disable`（[Backgrounds](../essentials/backgrounds.md)）                                                          |
| `viewport`    | `options`、`disable`（[视口](../essentials/viewport.md)）                                                                            |
| `a11y`        | `test`、`rules`、`disable`（[无障碍测试](../writing-tests/accessibility-testing.md)）                                                |
| `docs`        | `description`、`source`、`canvas`、`story`、`codePanel`、`theme`、`disable`（[编写文档](../writing-docs/index.md)）                  |
| `test`        | `mockReset`、`clearMocks`、`restoreMocks`、`dangerouslyIgnoreUnhandledErrors`（[交互测试](../writing-tests/interaction-testing.md)） |
| `visual`      | `modes`、`viewports`、`mask`、`threshold` 等（[视觉测试](../writing-tests/visual-testing.md)）                                       |
| `highlight`   | `disable`（[Highlight](../essentials/highlight.md)）                                                                                 |

插件也会添加自己的 parameters，例如 `msw`、`i18n`、`pseudo`、`themes`、`design`，以及框架的 parameters（`nextjs`、`nuxt`、`sveltekit`）。完整
列表见 [parameters 参考](../api/parameters.md)。

<!-- translated from: f2e92357b231 -->
