# Viewport

The viewport tool resizes the canvas to a device size, so you can check responsive layouts. The
settings follow Storybook 9's shape.

By default the menu offers small mobile (320×568), large mobile (414×896), tablet (834×1112) and desktop
(1280×1024). Replace the list with `parameters.viewport.options`:

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    viewport: {
      options: {
        phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
        kindle: { name: 'Kindle', styles: { width: '600px', height: '963px' }, type: 'tablet' },
      },
    },
  },
};

export default preview;
```

The selection is the `viewport` global, `{ value: '<id>', isRotated: boolean }`. The rotate button swaps
width and height.

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const OnPhone: Story = { globals: { viewport: { value: 'mobile1', isRotated: false } } };
export const Landscape: Story = { globals: { viewport: { value: 'mobile2', isRotated: true } } };
```

`parameters.viewport.disable` removes the tool for some stories.

## Device lists

_Added after 0.1.0-alpha.1 ([what's new](../whats-new.md))._

`@soroe/soroe/viewport` exports the lists Storybook has in `storybook/viewport`: `MINIMAL_VIEWPORTS` (the
default menu) and `INITIAL_VIEWPORTS`, with phones and tablets such as `iphone14` or `ipad11p`.

```tsx file=.soroe/preview.tsx project=devices
import type { Preview } from '@soroe/soroe';
import { INITIAL_VIEWPORTS } from '@soroe/soroe/viewport';

const preview: Preview = {
  parameters: { viewport: { options: INITIAL_VIEWPORTS } },
  initialGlobals: { viewport: { value: 'ipad11p', isRotated: false } },
};

export default preview;
```
