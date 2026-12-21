# Pseudo states

The pseudo-states addon shows components in states that normally need a pointer or keyboard:
`:hover`, `:active`, `:focus`, `:focus-visible`, `:focus-within`, `:visited`, `:link` and `:target`.
Toggle them from the toolbar, or fix them in a story:

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({ addons: ['web-catalog/addons/pseudo-states'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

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
export const Focused: Story = { parameters: { pseudo: { 'focus-visible': ['.btn'] } } };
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

Use `rootSelector` to apply states inside a different root than the story's.

Parameter keys are the pseudo-class names: `hover`, `active`, `focus`, `'focus-visible'`,
`'focus-within'`, `visited`, `link`, `target`. **Not yet supported:** the camel-case keys
(`focusVisible`, `focusWithin`) that Storybook's pseudo-states addon uses.

The addon reads same-origin stylesheets and adds a class-based copy next to every rule that uses one of
these pseudo-classes (`.btn:hover` also becomes `.btn.pseudo-hover, .pseudo-hover-all .btn`). Negations
such as `:not(:hover)` and styles inside Shadow DOM are not rewritten.
