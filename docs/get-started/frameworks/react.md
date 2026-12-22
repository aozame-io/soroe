# React

React 18 and 19 are supported. Install `react` and `react-dom` in your project; Soroe uses
your copies.

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'react' });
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

## Portable stories

For unit tests outside the catalog, `@soroe/soroe/react` exports the React `defaultRender` that
[`composeStories`](../../api/portable-stories.md) needs.
