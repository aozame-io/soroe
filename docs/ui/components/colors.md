# Colors

`ColorPicker` is the ready-made one: three sliders, the code, and a few colors to take at once. For any
other shape, put the parts you want into a `ColorGroup`. All parts in a group show one color and move
together, and an app carries only the parts it imports.

- A shape to point in: `ColorPlane`, `ColorDisc`, `ColorTriangle`, and `ColorWheel` around one of them
- One value as a line: `ColorSlider`
- A few fixed colors: `ColorSwatches`
- The exact color, to type and copy: `ColorInput`
- The color itself: `ColorSample`
- A color from anywhere on the screen: `ColorEyeDropper`
- All of it behind a small button: `ColorPopover`

## The ready-made picker

```tsx file=src/BrandColor.tsx live
import { ColorPicker } from '@soroe/ui/react';
import { useState } from 'react';

const SWATCHES = [
  { value: '#5b5bd6', title: 'Indigo' },
  { value: '#0f7b4d', title: 'Green' },
  { value: '#c2410c', title: 'Orange' },
];

export default function BrandColor() {
  const [color, setColor] = useState('#5b5bd6');
  return <ColorPicker label="Brand color" value={color} onChange={setColor} swatches={SWATCHES} />;
}
```

<!-- props: ColorPicker -->

## A picker out of parts

The group holds the color; the parts take nothing. Their order is the order on the page, and anything
may go between them: a `Stack`, a heading, your own preview.

```tsx file=src/WheelColor.tsx live=420
import { ColorGroup, ColorInput, ColorPlane, ColorWheel } from '@soroe/ui/react';
import { useState } from 'react';

export default function WheelColor() {
  const [color, setColor] = useState('#5b5bd6');
  return (
    <ColorGroup label="Accent color" value={color} onChange={setColor}>
      <ColorWheel>
        <ColorPlane />
      </ColorWheel>
      <ColorInput />
    </ColorGroup>
  );
}
```

The group is 240 pixels wide unless `className` or `style` says otherwise; the shapes fill its width.

<!-- props: ColorGroup -->

## Shapes

- `ColorPlane`: a square with the saturation across and the brightness up. It needs a hue beside it: a
  `ColorSlider`, or a `ColorWheel` around it
- `ColorWheel`: the hues in a ring. What you put in it goes into the middle
- `ColorTriangle`: all of the hue at the top, white and black below. Made for the middle of a wheel
- `ColorDisc`: the hues around and white in the middle, so the hue and the saturation in one place. It
  needs a `ColorSlider channel="brightness"` beside it

```tsx file=src/DiscColor.tsx live=420
import { ColorDisc, ColorGroup, ColorInput, ColorSlider } from '@soroe/ui/react';
import { useState } from 'react';

export default function DiscColor() {
  const [color, setColor] = useState('#0f7b4d');
  return (
    <ColorGroup label="Label color" value={color} onChange={setColor}>
      <ColorDisc />
      <ColorSlider channel="brightness" />
      <ColorInput />
    </ColorGroup>
  );
}
```

Every shape works with a mouse, a pen and a finger, and with the keys: the Tab key comes to a shape
once, left and right change its first value, up and down its second, and Shift makes ten steps of one.
To a screen reader a shape is two sliders with names and values (`Saturation`, `80%, Brightness 100%`).
A shape alone is not exact, so keep a `ColorInput` in the group where the exact color matters.

<!-- props: ColorPlane -->

<!-- props: ColorWheel -->

## Sliders, and see-through colors

`ColorSlider` changes one value: `hue`, `saturation`, `brightness`, `alpha`, `red`, `green` or `blue`.
With `alpha` on the group, the value may end in two more digits that say how much of the color shows
(`#5b5bd680` is half of it). Without `alpha`, a color is always all there.

```tsx file=src/OverlayColor.tsx live=420
import { ColorGroup, ColorInput, ColorPlane, ColorSample, ColorSlider } from '@soroe/ui/react';
import { useState } from 'react';

export default function OverlayColor() {
  const [color, setColor] = useState('#5b5bd6b3');
  return (
    <ColorGroup label="Overlay color" value={color} onChange={setColor} alpha>
      <ColorPlane />
      <ColorSlider channel="hue" />
      <ColorSlider channel="alpha" />
      <ColorSample />
      <ColorInput />
    </ColorGroup>
  );
}
```

<!-- props: ColorSlider -->

<!-- props: ColorSample -->

## Only a few colors

`ColorSwatches` also works without a group: give it `value` and `onChange` itself. Every color needs a
name. The chosen one has a check mark, not only another border, and the arrow keys go through the colors.

```tsx file=src/LabelColor.tsx live
import { ColorSwatches } from '@soroe/ui/react';
import { useState } from 'react';

const COLORS = [
  { value: '#5b5bd6', title: 'Indigo' },
  { value: '#0f7b4d', title: 'Green' },
  { value: '#c2410c', title: 'Orange' },
  { value: '#be185d', title: 'Pink' },
  { value: '#0369a1', title: 'Blue' },
];

export default function LabelColor() {
  const [color, setColor] = useState('#0f7b4d');
  return <ColorSwatches label="Label color" swatches={COLORS} value={color} onChange={setColor} />;
}
```

Every other part works alone in the same way, for a single slider or a single field.

<!-- props: ColorSwatches -->

## The color as text

`ColorInput` shows the color as `hex`, `rgb`, `hsl` or `oklch`, and reads all of them whichever it
shows, so a color copied from a stylesheet can be pasted as it is. With `formats` it has a list to change
the format; that changes how the color is written, never the color. `formatColor` and `parseColor` do
the same outside of a field.

Soroe UI keeps colors as sRGB, which is what `#rrggbb` can say. An `oklch()` color outside of it is
brought in by lowering its chroma; its lightness and hue stay.

`ColorEyeDropper` is a button that takes a color from anywhere on the screen. It draws nothing in a
browser that cannot do that (as of 2026, only Chrome and Edge on a computer can), so do not make it the
only way to a color.

```tsx file=src/CodeColor.tsx live
import { ColorEyeDropper, ColorGroup, ColorInput, ColorSlider, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function CodeColor() {
  const [color, setColor] = useState('#5b5bd6');
  return (
    <ColorGroup label="Text color" value={color} onChange={setColor}>
      <ColorSlider channel="red" />
      <ColorSlider channel="green" />
      <ColorSlider channel="blue" />
      <Stack row gap="s">
        <ColorEyeDropper />
        <ColorInput formats={['hex', 'rgb', 'hsl', 'oklch']} />
      </Stack>
    </ColorGroup>
  );
}
```

<!-- props: ColorInput -->

<!-- props: ColorEyeDropper -->

## Behind a button

`ColorPopover` takes the place of the group: a small button with the color and its code, which opens
the parts beside it. Use it in a form or a row of settings.

```tsx file=src/CompactColor.tsx live=120
import { ColorInput, ColorPlane, ColorPopover, ColorSlider } from '@soroe/ui/react';
import { useState } from 'react';

export default function CompactColor() {
  const [color, setColor] = useState('#c2410c');
  return (
    <ColorPopover label="Label color" value={color} onChange={setColor} labelled>
      <ColorPlane />
      <ColorSlider channel="hue" />
      <ColorInput />
    </ColorPopover>
  );
}
```

<!-- props: ColorPopover -->

## What a color picker cannot do for you

- A color alone says nothing to someone who cannot tell it apart: give swatches names, and show the code
- If text goes on the color, check that it can be read. `ColorSwatches` does that for its own check mark
- For a choice between a few named things that happen to have colors, `Choices` or `ListBox` says more
