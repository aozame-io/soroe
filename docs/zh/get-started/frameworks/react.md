# React

支持 React 18 和 19。请在项目中安装 `react` 和 `react-dom`，Soroe 使用你安装的版本。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'react' });
```

```tsx file=src/components/Button.tsx
type ButtonProps = { label: string; primary?: boolean; onClick?: () => void };

export function Button({ label, primary = false, onClick }: ButtonProps) {
  return (
    <button type="button" style={{ fontWeight: primary ? 700 : 400 }} onClick={onClick}>
      {label}
    </button>
  );
}
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Save', onClick: fn() },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

export const InAToolbar: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button {...args} />
      <Button label="Cancel" />
    </div>
  ),
};
```

- 与 Storybook 的 React 构建器一样，JSX 使用 React 的自动运行时：即使 tsconfig 中写的是 `"jsx": "react"`，文件也不需要 `import React`。tsconfig 中的 `jsxImportSource` 或
  `/** @jsxImportSource ... */` pragma 仍然有效。
- hook 可以在 `render` 函数和装饰器中使用。
- 保存组件文件时会应用 React Fast Refresh：故事会更新并保留状态。
- 异步服务器组件作为故事的 `component` 时可以渲染（参见 [Next.js](./nextjs.md)）。
- 在[文档页](../../writing-docs/mdx.md)的 MDX 中可以直接使用你的 React 组件。

## 严格模式 {#strict-mode}

要在 React 的 `<StrictMode>` 中渲染所有故事，请设置 Storybook 中位于 `framework` 之下的选项：

```ts file=soroe.config.ts project=strict
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  framework: { name: 'react', options: { strictMode: true } },
});
```

从 `main.ts` 复制来的 `framework: { name: '@storybook/react-vite', options }` 也有效，Next.js 预设则接受 `nextjs({ strictMode: true })`。React 的额外检查只在开发环境中运行：即使用 `soroe dev`、
`bun test` 和 Vitest 时，而不会在构建后的目录中运行。

## 可移植故事 {#portable-stories}

对于目录之外的单元测试，`@soroe/soroe/react` 导出 [`composeStories`](../../api/portable-stories.md) 所需的 React `defaultRender`。

<!-- translated from: 579ffa25b1c1 -->
