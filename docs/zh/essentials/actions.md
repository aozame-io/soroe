# 操作（Actions）

“操作”面板列出对故事所接收的回调 args（如 `onClick` 或 `onChange`）的调用及其参数。可以用它确认与组件交互时，组件是否会报告事件。

![点击按钮两次后的操作面板：一行 onClick，次数为 2](../../images/zh/actions.webp)

## 间谍函数 args {#spy-args}

给回调 args 传入用 `fn()` 创建的间谍函数：

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Click me', onClick: fn() },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

点击按钮后，面板中会出现一条 `onClick` 记录。同一个间谍函数可以在 play 函数中断言（`await expect(args.onClick).toHaveBeenCalled()`）。

## 展开参数 {#opening-the-arguments}

与 Storybook 一样，每条记录都是一棵树。第一层默认展开：调用的每个参数占一行。点击带箭头的行，可以展开其中的对象或数组。
`parameters.actions.expandLevel` 决定一开始展开几层（默认 `1`；`0` 只显示一行）：

```tsx file=src/components/Button.stories.tsx project=expand
import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Click me', onClick: fn() },
  parameters: { actions: { expandLevel: 2 } },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

## 按名称匹配 args {#matching-arg-names}

要记录名称符合某个模式的所有 args，而不必逐个列出，请设置 `parameters.actions.argTypesRegex`。没有值的 args 会得到一个用于记录的函数：

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: { actions: { argTypesRegex: '^on[A-Z].*' } },
};

export default preview;
```

这样生成的函数不是间谍函数，因此如果测试需要检查它们，请优先显式使用 `fn()`。

## 在 argTypes 中声明 action {#declaring-an-action-in-argtypes}

`argTypes.<name>.action` 以给定的名称记录该 arg：

```tsx file=src/components/ButtonNamed.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  title: 'Components/ButtonNamed',
  component: Button,
  args: { label: 'Save' },
  argTypes: { onClick: { action: 'saved' } },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

## `action()` {#action}

不是 arg 的处理函数也可以向面板记录，与 Storybook 的 `storybook/actions` 相同：

```tsx file=src/components/DropZone.stories.tsx
import type { StoryObj } from '@soroe/soroe';
import { action } from '@soroe/soroe/actions';

export default { title: 'DropZone' };

export const Default: StoryObj = {
  render: () => <div onDragOver={action('dragover')}>Drop here</div>,
};
```

`actions('onOpen', 'onClose')` 会为每个名称返回一个处理函数。使用 `@soroe/soroe/storybook-compat` 插件时，`storybook/actions` 的导入会解析到这里。

## `configureActions()` {#configureactions}

与 Storybook 相同，`configureActions` 为整个目录设置调用的记录方式。在预览文件中调用：

```ts file=.soroe/preview.ts
import { configureActions } from '@soroe/soroe/actions';

configureActions({ limit: 20, clearOnStoryChange: false });

export default {};
```

| 选项                 | 含义                                            |
| -------------------- | ----------------------------------------------- |
| `limit`              | 面板保留的条数（默认 50），超出时先移除最早的   |
| `clearOnStoryChange` | `false` 在打开其他故事时保留记录（默认 `true`） |
| `depth`              | 读取调用参数的深度（默认 10）                   |

<!-- translated from: af70cb35fe3a -->
