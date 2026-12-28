# Design

The design addon adds a **Design** panel that shows the design next to the story: a Figma frame, an
image, any page in an iframe, or a plain link.

![The Design panel under a button story: the spec drawing of the button with its sizes](../../images/design.webp)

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

| `type`    | Shows                                                               |
| --------- | ------------------------------------------------------------------- |
| `figma`   | Figma's embed of the file or frame (no token needed)                |
| `figspec` | The frame as an image, rendered from Figma's API with `accessToken` |
| `iframe`  | Any URL in an iframe (the default)                                  |
| `image`   | An image                                                            |
| `link`    | A link that opens in a new tab                                      |

An array shows the designs one below the other. URLs must be absolute (`https:`) or start with `/` or `.`.

## Tokens

**A `figspec` token (`accessToken`) ends up in the built catalog's JavaScript.** For a catalog others can open, use
the `figma` type, or export the frame and show it as an `image`.
