# React

React 18 and 19 are supported. Install `react` and `react-dom` in your project; Soroe uses
your copies.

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

- JSX uses React's automatic runtime, as in Storybook's React builders: files need no
  `import React`, even when tsconfig says `"jsx": "react"`. `jsxImportSource` in tsconfig or a
  `/** @jsxImportSource ... */` pragma is still followed.
- Hooks work in `render` functions and decorators.
- Saving a component file applies React Fast Refresh: the story updates and keeps its state.
- Async server components can be rendered when they are the story's `component` (see
  [Next.js](./nextjs.md)).
- In [docs pages](../../writing-docs/mdx.md), MDX can use your React components directly.

## Strict mode

To render every story inside React's `<StrictMode>`, set the option Storybook has under `framework`:

```ts file=soroe.config.ts project=strict
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  framework: { name: 'react', options: { strictMode: true } },
});
```

`framework: { name: '@storybook/react-vite', options }` copied from a `main.ts` works too, and the Next.js
preset takes `nextjs({ strictMode: true })`. React's extra checks only run in development: with
`soroe dev`, `bun test` and Vitest, not in a built catalog.

## Portable stories

For unit tests outside the catalog, `@soroe/soroe/react` exports the React `defaultRender` that
[`composeStories`](../../api/portable-stories.md) needs.
