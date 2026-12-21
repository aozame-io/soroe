# hono/jsx

Components written with `hono/jsx/dom` render in the browser like any other renderer's. Set the
renderer and compile JSX to `hono/jsx/dom`, in `tsconfig.json` (`"jsxImportSource": "hono/jsx/dom"`)
or with a pragma per file:

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({ renderer: 'hono' });
```

```json file=package.json
{
  "name": "hono-catalog",
  "private": true,
  "type": "module",
  "devDependencies": { "hono": "*", "web-catalog": "*" }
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
import type { Meta, StoryObj } from 'web-catalog';
import { expect, fn } from 'web-catalog/test';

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
