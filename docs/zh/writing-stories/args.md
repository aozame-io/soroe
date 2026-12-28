# Args

args 是故事的输入：组件的 props，或 `render` 函数需要的任何值。它们是可序列化的值，目录可以在运行时通过“控件”面板或 URL 修改它们，
而无需重新挂载故事。

## 故事、meta 和项目的 args {#story-meta-and-project-args}

args 由三个层级合并而成，按键逐个比较，靠后的层级优先：

1. 预览文件中的 `args` 应用于项目的所有故事
2. meta 的 `args` 应用于文件中的所有故事
3. 故事的 `args`

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  // Every story in this file starts with these
  args: { label: 'Button', size: 'medium' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

// label: 'Button', size: 'medium', primary: true
export const Primary: Story = { args: { primary: true } };

// label: 'Button', size: 'small'
export const Small: Story = { args: { size: 'small' } };
```

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  // Rarely needed: args every story in the catalog gets
  args: { disabled: false },
};

export default preview;
```

## 在 render 函数中使用 args {#args-in-render-functions}

`render` 接收 args 和故事上下文：

```tsx file=src/components/ButtonPair.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

type Args = { firstLabel: string; secondLabel: string };

const meta: Meta<Args> = {
  title: 'Components/ButtonPair',
  args: { firstLabel: 'Back', secondLabel: 'Next' },
  render: ({ firstLabel, secondLabel }) => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button label={firstLabel} />
      <Button label={secondLabel} primary />
    </div>
  ),
};

export default meta;
export const Default: StoryObj<Args> = {};
export const Finish: StoryObj<Args> = { args: { secondLabel: 'Finish' } };
```

## 在故事内部修改 args {#changing-args-from-inside-a-story}

会报告自身状态变化的组件（复选框、对话框）可以用 `@soroe/soroe/preview-api` 的 `useArgs` 把变化写回 args，使“控件”面板保持同步：

```tsx file=src/components/Checkbox.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { useArgs } from '@soroe/soroe/preview-api';

type Args = { label: string; checked: boolean };

const meta: Meta<Args> = {
  title: 'Components/Checkbox',
  args: { label: 'Subscribe', checked: false },
  render: function Render(args) {
    const [, updateArgs] = useArgs();
    return (
      <label>
        <input
          type="checkbox"
          checked={args.checked}
          onChange={(event) => {
            updateArgs({ checked: event.target.checked });
          }}
        />
        {args.label}
      </label>
    );
  },
};

export default meta;
export const Default: StoryObj<Args> = {};
```

## 映射到复杂的值 {#mapping-to-complex-values}

args 必须可序列化才能放进 URL。对于不可序列化的值（元素、图标、类的实例），请在 `options` 中列出键，并用 `mapping` 将其转换为值：

```tsx file=src/components/IconButton.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

type Args = { label: string; icon: React.ReactNode };

const meta: Meta<Args> = {
  title: 'Components/IconButton',
  args: { label: 'Star', icon: 'none' },
  argTypes: {
    icon: {
      options: ['none', 'star', 'heart'],
      mapping: { none: null, star: <span aria-hidden>★</span>, heart: <span aria-hidden>♥</span> },
      control: 'select',
    },
  },
  render: ({ label, icon }) => (
    <button type="button">
      {icon} {label}
    </button>
  ),
};

export default meta;
export const Default: StoryObj<Args> = {};
export const WithStar: StoryObj<Args> = { args: { icon: 'star' } };
```

## URL 中的 args {#args-in-the-url}

修改过的 args 以与 Storybook 相同的 `key:value;key:value` 格式存放在 `args` 查询参数中，因此链接可以重现你看到的画面：
`?path=/story/components-button--primary&args=label:Hello;primary:!false`。布尔值写作 `!true` / `!false`，`!null` 和 `!undefined`
表示对应的值，颜色写作 `!hex(f00)`，嵌套值使用 `obj.key:value` 和 `list[0]:value`。出于安全考虑，只会从 URL 读回简单的值：字母、数字、
空格、`-` 和 `_`、数值、布尔值、日期和颜色。字母可以是任何语言的文字，也包括中文和日文的标点（例如 `label:カートに入れる`；_0.1.0-alpha.9 之后_）。

**与 Storybook 的区别**：Storybook 只读回 A 到 Z 的字母。

从 URL 读取的值会转换为 `argTypes` 中的类型；没有声明类型时，则使用故事自身的值的类型。如果 `label` 是字符串，
`label:2026` 就是文本 `'2026'`。

## 回调 args {#callback-args}

`onClick` 之类的函数应当是间谍函数：用 `@soroe/soroe/test` 的 `fn()` 创建。对它们的调用会列在“[操作](../essentials/actions.md)”面板中，
并可以在 [play 函数](./play-function.md)中断言。间谍函数在每次渲染之间重置。

<!-- translated from: 1c17009b844f -->
