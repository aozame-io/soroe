# 什么是故事？

故事（story）记录组件的一种渲染状态。一个按钮可能有主要按钮的故事、禁用状态的故事，以及标签很长的故事。每个故事都是一个小对象，说明用哪些输入渲染哪个组件。Soroe 在侧边栏中列出所有故事，并在画布上渲染所选的故事。

故事写在名为 `*.stories.ts(x)`（或 `.js`、`.jsx`、`.mjs`）的文件中，通常放在组件旁边。文件遵循 Component Story Format（CSF）：

- **默认导出**（_meta_）描述组件：侧边栏中的标题、组件本身，以及文件中所有故事共用的设置。
- 每个**具名导出**都是一个故事。

以这个组件为例：

```tsx file=src/components/Badge.tsx
export type BadgeProps = { label: string; tone?: 'neutral' | 'success' | 'danger' };

const colors = { neutral: '#e3e6ea', success: '#c8f0d4', danger: '#fbd5d5' };

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  return (
    <span style={{ padding: '2px 8px', borderRadius: 999, background: colors[tone] }}>{label}</span>
  );
}
```

它的故事如下：

```tsx file=src/components/Badge.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Badge } from './Badge';

const meta = {
  title: 'Components/Badge',
  component: Badge,
  args: { label: 'Draft' },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Neutral: Story = {};

export const Success: Story = {
  args: { tone: 'success', label: 'Published' },
};

export const Danger: Story = {
  args: { tone: 'danger', label: 'Rejected' },
};
```

这样侧边栏中会出现 `Components/Badge` 条目，其中有三个故事。它们的 URL 使用由标题和导出名生成的 id，例如 `?path=/story/components-badge--success`；规则与 Storybook 相同，因此在两个工具之间移动故事后，链接仍然有效。

## Args {#args}

`args` 是故事的输入。有 `component` 而没有 `render` 函数时，Soroe 会以 args 作为 props 渲染该组件。写在 meta 上的 args 应用于文件中的所有故事，故事自己的 args 会合并到其上：上面的 `Success` 渲染
`<Badge label="Published" tone="success" />`。

**控件**面板编辑的也是 args。在面板中更改标签后，故事会用新值重新渲染，而不会重新挂载组件。更改过的 args 会写入 URL，因此你可以分享眼前的确切状态。

如果故事需要的不只是“带有这些 props 的组件”，请为它编写 `render` 函数。它接收 args，并返回要显示的内容：

```tsx file=src/components/BadgeRow.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Badge } from './Badge';

const meta = {
  title: 'Components/Badge/Row',
  component: Badge,
  args: { label: 'Status' },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllTones: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Badge {...args} tone="neutral" />
      <Badge {...args} tone="success" />
      <Badge {...args} tone="danger" />
    </div>
  ),
};
```

详见 [Args](../writing-stories/args.md)。

## 为故事添加类型 {#typing-stories}

`Meta` 和 `StoryObj` 来自 `@soroe/soroe`。用 `satisfies Meta<typeof Badge>` 编写 meta，用 `StoryObj<typeof meta>` 编写故事，TypeScript 就能根据组件的 props 检查每个 arg，并知道 meta 已经提供了哪些必填 props。也可以使用较新的
[CSF Factories](../writing-stories/csf-factories.md) 写法，类型由预览文件推导，不需要注解。

## 故事还可以包含什么 {#what-else-a-story-can-hold}

| 字段         | 作用                                            | 详细说明                                                  |
| ------------ | ----------------------------------------------- | --------------------------------------------------------- |
| `parameters` | 插件和功能的静态设置（布局、背景、a11y 规则等） | [Parameters](../writing-stories/parameters.md)            |
| `decorators` | 用额外的标记或 provider 包裹故事                | [装饰器](../writing-stories/decorators.md)                |
| `play`       | 与渲染后的故事交互，并对结果进行断言            | [play 函数](../writing-stories/play-function.md)          |
| `loaders`    | 在故事渲染之前获取数据                          | [加载器](../writing-stories/loaders.md)                   |
| `tags`       | 控制故事出现的位置（侧边栏、文档、测试）        | [标签](../writing-stories/tags.md)                        |
| `argTypes`   | 描述 args：控件、选项和文档                     | [ArgTypes](../api/arg-types.md)                           |
| `globals`    | 为故事固定工具栏的值（主题、视口、区域设置）    | [工具栏与 globals](../essentials/toolbars-and-globals.md) |

<!-- translated from: 1ee365fa1263 -->
