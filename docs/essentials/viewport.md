# Viewport

The viewport tool shows a story at the size of a device, or at any size you drag or type, so you can
check responsive layouts. The settings follow Storybook's shape.

By default the menu offers small mobile (320×568), large mobile (414×896), tablet (834×1112) and desktop
(1280×1024), and below them [real devices](#device-lists). Replace the list with
`parameters.viewport.options`:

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

An option can also have a `group`, the heading it is listed under.

The selection is the `viewport` global, `{ value: '<id>', isRotated: boolean }`. A size of your own is
written `'<width>-<height>'`, such as `'390-700'`.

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

## Any size

_Added after 0.0.3 ([what's new](../whats-new.md))._

Pick a device, or **Custom size** to start from the canvas as it is. Then change the size in one of
these ways:

- **Drag** the right edge, the bottom edge or the corner of the preview.
- **Type** the width and the height above the canvas. ↑ and ↓ change a number by 1, or by 10 with Shift.
- **Use the keyboard** on an edge: focus it and press the arrow keys for steps of 10, or of 50 with Shift.

The bar above the canvas also has:

- a rotate button, which swaps width and height;
- the aspect ratio. Choose **Keep the current ratio**, or one such as 16:9, and the other side follows
  every change;
- a button back to the device you started from.

A side can be from 40 to 9999 pixels. The size is part of the URL, so a reload or a shared link keeps it.
The kept ratio is not. The fields and edges are locked in a story that sets the viewport itself.

## Device lists

_Added after 0.1.0-alpha.1 ([what's new](../whats-new.md))._

`@soroe/soroe/viewport` exports these lists:

- `DEVICE_VIEWPORTS`: the real devices of the default menu, from the iPhone 18 Pro and the Pixel 11 to
  iPads, foldables, MacBooks and monitors. _Added after 0.0.3._
- `MINIMAL_VIEWPORTS`: the four sizes at the top of the default menu, as in Storybook.
- `INITIAL_VIEWPORTS`: the phones and tablets that Storybook has in `storybook/viewport`, such as
  `iphone14` or `ipad11p`.

A size is the whole screen in CSS pixels at the default display scale. A browser's own bars take some of
it on a real device.

```tsx file=.soroe/preview.tsx project=devices
import type { Preview } from '@soroe/soroe';
import { INITIAL_VIEWPORTS } from '@soroe/soroe/viewport';

const preview: Preview = {
  parameters: { viewport: { options: INITIAL_VIEWPORTS } },
  initialGlobals: { viewport: { value: 'ipad11p', isRotated: false } },
};

export default preview;
```
