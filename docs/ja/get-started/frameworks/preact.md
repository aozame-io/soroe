# Preact

レンダラーを設定し、`tsconfig.json`（`"jsxImportSource": "preact"`）か、各ファイルの先頭のプラグマで、JSX を Preact に
コンパイルします。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'preact' });
```

```json file=package.json
{
  "name": "preact-catalog",
  "private": true,
  "type": "module",
  "devDependencies": { "preact": "*", "soroe": "*" }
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

フックの状態は args を変えても残り、コンポーネントのファイルを保存すると、ストーリーがその場で更新されます。

<!-- translated from: 71186ec4685a -->
