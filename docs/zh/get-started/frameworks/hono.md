# hono/jsx

用 `hono/jsx/dom` 编写的组件与其他渲染器的组件一样在浏览器中渲染。请设置渲染器，并将 JSX 编译为 `hono/jsx/dom`，可以写在 `tsconfig.json` 中（`"jsxImportSource": "hono/jsx/dom"`），
也可以在每个文件中用 pragma 指定：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'hono' });
```

```json file=package.json
{
  "name": "hono-catalog",
  "private": true,
  "type": "module",
  "devDependencies": { "hono": "*", "@soroe/soroe": "*" }
}
```

```tsx file=src/components/Toggle.tsx
/** @jsxImportSource hono/jsx/dom */
import { useState } from 'hono/jsx/dom';

export type ToggleProps = { label: string; defaultOn?: boolean; onToggle?: (on: boolean) => void };

export function Toggle({ label, defaultOn = false, onToggle }: ToggleProps) {
  const [on, setOn] = useState(defaultOn);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on ? 'true' : 'false'}
      onClick={() => {
        setOn(!on);
        onToggle?.(!on);
      }}
    >
      {label}
    </button>
  );
}
```

```tsx file=src/components/Toggle.stories.tsx
/** @jsxImportSource hono/jsx/dom */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { Toggle } from './Toggle';

const meta = {
  component: Toggle,
  args: { label: 'Notifications', onToggle: fn() },
} satisfies Meta<typeof Toggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {};
export const On: Story = { args: { defaultOn: true } };

export const ClickTurnsOn: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('switch'));
    await expect(canvas.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
    await expect(args.onToggle).toHaveBeenCalledWith(true);
  },
};
```

<!-- translated from: e8751556e484 -->
