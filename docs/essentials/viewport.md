# Viewport

The viewport tool shows a story at the size of a device, or at any size you drag or type, so you can
check responsive layouts. The settings follow Storybook's shape.

![A page of projects shown 390 pixels wide, with the size and the rotate and device frame buttons above it](../images/viewport.webp)

<video src="../images/viewport.mp4" controls muted loop playsinline preload="metadata" aria-label="Choosing Phone in the viewport menu, turning the device frame on and rotating it"></video>

Press the phone icon in the toolbar to open the menu. The icon is highlighted while a size is chosen, and its tooltip has the
name and the size.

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

An option can also have a `group`, the heading it is listed under, and a `device`, [what the browser says it is](#what-the-browser-says-it-is).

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

## Fit into the canvas

_Added after 0.1.0-beta.2 ([what's new](../whats-new.md))._

A size that is larger than the canvas is shown smaller, so you see all of it without scrolling. A size that
fits is shown at 100%, never larger. The story still has the size you chose, so breakpoints and media queries
give the same result.

The zoom buttons of the toolbar go on from that scale, and the percentage beside them is the zoom there is now.
The zoom in button is colored above 100%, and the zoom out button below it. Your own zoom stays when you resize
the window or a panel. Press the percentage to fit the size into the canvas again; choosing another size does the same.

When the text gets too small to read, zoom in, or make room by closing the panel or moving it to the right.

## What the browser says it is

_Added after 0.1.0-beta.2 ([what's new](../whats-new.md))._

While a real device is chosen, the browser also says that it is that device. A component that shows one thing on a
phone and another on a computer, whatever the width of the window, can be checked that way. For a computer with a
narrow window, use a [custom size](#any-size): your own browser speaks for itself there.

| What a story reads                                                    | On an iPhone, iPad or Android device                              | On a Mac or a PC with Windows      |
| --------------------------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------- |
| `navigator.userAgent`, `appVersion`, `platform`, `vendor`             | Safari on iPhone and iPad, Chrome on Android                      | Chrome                             |
| `navigator.userAgentData`                                             | As in Chrome on Android. Missing on iPhone and iPad, as in Safari | As in Chrome                       |
| `navigator.maxTouchPoints`                                            | 5                                                                 | 0                                  |
| `matchMedia()` with `pointer`, `hover`, `any-pointer` and `any-hover` | A finger: `(pointer: coarse)` and `(hover: none)` match           | A mouse: `(pointer: fine)` matches |

An iPad says that it is a Mac, as real ones do. Only `maxTouchPoints` tells them apart. A Surface says that it is a PC
with Windows and has a touch screen.

In the catalog, choosing another kind of device loads the preview again, so code that reads `navigator` once, when it
is imported, gets the right answer too. Changed args stay, what you did inside the story does not. In `soroe test` and
on a story's own page nothing is loaded again: the story is drawn anew, and such code keeps its first answer.

Small mobile, Large mobile, Tablet, Desktop, custom sizes and docs pages change nothing here, and neither do your own
options unless they have a `device`: `'iphone'`, `'ipad'`, `'android'`, `'android-tablet'`, `'mac'`, `'windows'` or
`'windows-tablet'`.

```tsx file=.soroe/preview.tsx project=device-names
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    viewport: {
      options: {
        till: {
          name: 'Till',
          styles: { width: '1024px', height: '768px' },
          type: 'tablet',
          device: 'android-tablet',
        },
      },
    },
  },
};

export default preview;
```

A page cannot change everything about its browser. These stay as they are in yours:

- `@media (pointer: coarse)` and `@media (hover: none)` in style sheets. Styles follow your own mouse or finger, also
  where `matchMedia()` gives another answer;
- the `User-Agent` header of requests, so also what a server decides by it;
- touch events: a click is still a mouse click, and `ontouchstart` is not added;
- `devicePixelRatio`, `screen` and `navigator.userAgent` inside a worker;
- the engine. An iPhone in Chrome still draws and behaves like Chrome.

To check those, use the device mode of your browser's DevTools, or a real device.

## Any size

_Added after 0.0.3 ([what's new](../whats-new.md))._

A device from the menu keeps its size; you can only rotate it. To try other sizes, choose **Custom size**. It
starts from the device you had, or from the canvas as it is. Then change the size in one of these ways:

- **Drag** the right edge, the bottom edge or the corner of the preview.
- **Type** the width and the height above the canvas. ↑ and ↓ change a number by 1, or by 10 with Shift.
- **Use the keyboard** on an edge: focus it and press the arrow keys for steps of 10, or of 50 with Shift.

The bar above the canvas also has:

- a rotate button, which swaps width and height, for a device too;
- the aspect ratio. Choose **Keep the current ratio**, or one such as 16:9, and the other side follows
  every change;
- a button back to the device you started from.

A side can be from 40 to 9999 pixels. The size is part of the URL, so a reload or a shared link keeps it.
The kept ratio is not. The size is locked in a story that sets the viewport itself.

## Device frame

_Added after 0.0.3 ([what's new](../whats-new.md))._

![The same page inside the frame of a phone, with the angle menu next to the frame button](../images/device-frame.webp)

The device button above the canvas draws a device around the story: a phone, a tablet, a laptop or a
monitor, whichever fits the viewport. Rotating the viewport turns the phone or the tablet with it.

- The story keeps its viewport size, so breakpoints and media queries give the same result as without the
  frame. The frame is part of what is [fitted into the canvas](#fit-into-the-canvas).
- The camera has a strip of its own above the screen and never covers the story. The strip takes the
  story's background color.
- The frames are simple drawings, not exact pictures of a product.

Your browser remembers whether the frame is on. It is not part of the URL, and it is left out of a
[side-by-side comparison](../sharing/compare.md) and of screenshots in visual tests.

## Angle

_Added after 0.0.3 ([what's new](../whats-new.md))._

With the frame on, the device can be seen from another side:

- **Turn the device by dragging**: press the button, then drag the device. The arrow keys turn it by 5
  degrees, or by 15 with Shift. Double-click it or press Home for the front. While the button is on, a drag
  or a click does not reach the story.
- **Angle**: pick a side, such as from the left or from above. The story keeps working at that angle.

The device turns up to 75 degrees each way. The angle lasts until the page is reloaded, and is not part of the
URL. To drag the edges of a custom size again, go back to the front.

This shows the shape of the screen in perspective. It does not show how a real panel's colors and brightness
change at an angle.

## Device lists

![The viewport menu: Phone, Tablet and Desktop, then a list of iPhones with their sizes](../images/viewport-menu.webp)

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
