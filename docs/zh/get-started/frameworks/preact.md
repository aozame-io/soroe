# Preact

请设置渲染器，并让 JSX 编译为 Preact，可以写在 `tsconfig.json` 中（`"jsxImportSource": "preact"`），也可以在每个文件的开头用 pragma 指定：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'preact' });
```

```json file=package.json
{
  "name": "preact-catalog",
  "private": true,
  "type": "module",
  "devDependencies": { "preact": "*", "@soroe/soroe": "*" }
}
```

```tsx file=src/components/Counter.tsx
/** @jsxImportSource preact */
import { useState } from 'preact/hooks';

export type CounterProps = { label: string; step?: number };

export function Counter({ label, step = 1 }: CounterProps) {
  const [count, setCount] = useState(0);
  return (
    <button
      type="button"
      onClick={() => {
        setCount(count + step);
      }}
    >
      {label}: {count}
    </button>
  );
}
```

```tsx file=src/components/Counter.stories.tsx
/** @jsxImportSource preact */
import type { Meta, StoryObj } from '@soroe/soroe';

import { Counter } from './Counter';

const meta = {
  component: Counter,
  args: { label: 'Clicks' },
} satisfies Meta<typeof Counter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const BigSteps: Story = { args: { step: 10 } };
export const Pair: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Counter {...args} />
      <Counter {...args} label="Other" />
    </div>
  ),
};
```

更改 args 后 hook 的状态会保留，保存组件文件时故事会就地更新。

<!-- translated from: 2e62e90265ea -->
