# Design

The design addon adds a **Design** panel that shows the design next to the story: a Figma frame, an
image, any page in an iframe, or a plain link.

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({ addons: ['web-catalog/addons/design'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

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

An array shows one tab per entry. URLs must be absolute (`https:`) or start with `/` or `.`.

**A `figspec` token ends up in the built catalog's JavaScript.** For a catalog others can open, use a
read-only token that expires, or the `figma` type.
