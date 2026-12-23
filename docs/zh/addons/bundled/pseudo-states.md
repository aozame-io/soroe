# 伪类状态

pseudo-states 插件可以显示组件通常需要鼠标或键盘才能触发的状态：`:hover`、`:active`、`:focus`、`:focus-visible`、`:focus-within`、`:visited`、`:link` 和
`:target`。可以从工具栏切换，也可以在故事中固定：

![伪类状态菜单，有 Hover、Active、Focus visible 等，下方是各种状态的按钮一览](../../../images/zh/pseudo-states.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/pseudo-states'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import './button.css';

function Button({ label }: { label: string }) {
  return (
    <button type="button" className="btn">
      {label}
    </button>
  );
}

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

// Every element in the story
export const Hovered: Story = { parameters: { pseudo: { hover: true } } };
// Only matching elements
export const Focused: Story = { parameters: { pseudo: { focusVisible: ['.btn'] } } };
```

```ts file=src/css.d.ts
// Lets TypeScript accept CSS imports
declare module '*.css';
```

```css file=src/components/button.css
.btn:hover {
  background: #dfe3ff;
}

.btn:focus-visible {
  outline: 2px solid #3d4fd6;
}
```

用 `rootSelector` 可以把状态应用到故事根元素以外的其他根元素内。

在故事里固定的状态也会显示在文档页上，并且只作用于该故事自己的画布。
parameters 的键与 Storybook 的 pseudo-states 插件相同：`hover`、`active`、`focus`、`focusVisible`、`focusWithin`、`visited`、`link`、`target`。

该插件读取同源的样式表，并在使用这些伪类的每条规则旁边添加基于类名的副本（`.btn:hover` 还会变为 `.btn.pseudo-hover, .pseudo-hover-all .btn`）。
`:not(:hover)` 这样的否定形式以及 Shadow DOM 中的样式不会被改写。

<!-- translated from: b3551f6cba06 -->
