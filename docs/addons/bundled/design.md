# Design

The design addon adds a **Design** panel that shows the design next to the story: a Figma frame, an
image, any page in an iframe, or a plain link.

![The Design panel under a button story: the spec drawing of the button with its sizes, and a checkbox to lay it over the story](../../images/design.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/design'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: { primary: true },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/abc123/Buttons?node-id=1-2',
    },
  },
};

export const WithSpecs: Story = {
  parameters: {
    design: [
      { type: 'image', name: 'Spec', url: '/button-spec.png' },
      { type: 'link', name: 'Guidelines', url: 'https://example.com/buttons' },
    ],
  },
};
```

| `type`    | Shows                                                   |
| --------- | ------------------------------------------------------- |
| `figma`   | Figma's embed of the file or frame (no token needed)    |
| `figspec` | The frame rendered from Figma's API, with `accessToken` |
| `iframe`  | Any URL in an iframe (the default)                      |
| `image`   | An image                                                |
| `link`    | A link that opens in a new tab                          |

An array shows the designs one below the other. URLs must be absolute (`https:`) or start with `/` or `.`.

## Laying the design over the story

_Added after 0.1.0-alpha.5 ([what's new](../../whats-new.md))._

Turn on **Lay over the story** above an `image` or a `figspec` frame to put it on top of the component:

- **Opacity** fades the design in and out.
- **Difference** turns everything that is the same black, so what is left does not match.
- **Exported at** is the scale of the image: choose `2x` for one that was exported at twice its size. Your
  browser remembers the choice.
- **X** and **Y** move the design, in pixels. It starts at the top left corner of the component, which is the first
  element of the story. If a decorator adds a space around the component, move the design by that much.

Give the story the width of the frame, with a [viewport](../../essentials/viewport.md) or a decorator: the design is never
stretched to fit. Browsers and design tools draw letters a little differently, so the edges of text always
stay visible in the difference.

Figma's embed and other pages cannot be laid over a story, because they have their own zoom and scroll position. Use
`figspec`, or export the frame as an image.

## Tokens

**A `figspec` token ends up in the built catalog's JavaScript.** For a catalog others can open, use a
read-only token that expires, or the `figma` type.
