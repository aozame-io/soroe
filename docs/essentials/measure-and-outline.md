# Measure & outline

Two toolbar tools help check spacing and layout:

- **Measure** (shortcut `M`): hover an element in the canvas to see its size, with its
  margin, border and padding drawn in color, and use the [rulers](#rulers) along the canvas.
  It is the `measureEnabled` global.
- **Outline**: draws an outline around every element, to see how they nest and line up. It
  is the `outline` global.

![Measure on a table: rulers along the top and the left, and a label with the size, margin and padding of the badge under the pointer](../images/measure.webp)

![Outline on the same table: every element has a thin border](../images/outline.webp)

To see fonts, colors, contrast and CSS variables as well, add the
[DevTools addon](../addons/bundled/devtools.md).

## Rulers

_Added after 0.0.3 ([what's new](../whats-new.md))._

While Measure is on, rulers stand along the top and the left of the canvas. They count the pixels of
the story's page, also when it is scrolled or zoomed, and mark the pointer and the hovered element.

- **Any distance:** drag across the canvas. The ends snap to the edges of the element below them, and
  Shift keeps the line straight. Esc takes it away.
- **The gap between two elements:** point at the first, hold Alt (Option on a Mac), and move to the
  second. For an element inside the other one, you see its distance from each side.
- **Guide lines:** click a ruler to mark that place, or drag a line out of it. Drag a line to move it,
  and back onto the ruler to remove it. The × in the corner removes them all. They stay while you go
  through the stories, until the page is reloaded.

With the keyboard, Tab reaches the rulers and the guides: Enter on a ruler adds a guide, the arrow keys
move it by 1 pixel (with Shift by 10), and Delete removes it. Measure also shows the box of an element
that Tab moves to.

A drag still reaches the story, so turn Measure off to try out things that are dragged. Sliders, text
fields and `draggable` elements do not start a measurement.

**Differs from Storybook:** its Measure has the boxes, and no rulers.

## With globals

Both tools can be pinned in a story or set at startup with globals:

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;

export const Outlined: StoryObj<typeof meta> = { globals: { outline: true } };
```

Turn them off with `features: { measure: false, outline: false }`.
