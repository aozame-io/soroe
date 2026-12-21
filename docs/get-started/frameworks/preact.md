# Preact

Set the renderer and make JSX compile to Preact, either in `tsconfig.json`
(`"jsxImportSource": "preact"`) or with a pragma at the top of each file:

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({ renderer: 'preact' });
```

```json file=package.json
{
  "name": "preact-catalog",
  "private": true,
  "type": "module",
  "devDependencies": { "preact": "*", "web-catalog": "*" }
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
import type { Meta, StoryObj } from 'web-catalog';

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

Hook state survives arg changes, and saving a component file updates the story in place.
