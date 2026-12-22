# Measure & outline

Two toolbar tools help check spacing and layout:

- **Measure** (shortcut `M`): hover an element in the canvas to see its size, with its
  margin, border and padding drawn in color. It is the `measureEnabled` global.
- **Outline**: draws an outline around every element, to see how they nest and line up. It
  is the `outline` global.

To see fonts, colors, contrast and CSS variables as well, add the
[DevTools addon](../addons/bundled/devtools.md).

Both can be pinned in a story or set at startup with globals:

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;

export const Outlined: StoryObj<typeof meta> = { globals: { outline: true } };
```

Turn them off with `features: { measure: false, outline: false }`.
