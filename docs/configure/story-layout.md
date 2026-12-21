# Story layout and rendering

## Layout

`parameters.layout` positions the story in the canvas:

| Value                | Effect                                                |
| -------------------- | ----------------------------------------------------- |
| `'padded'` (default) | A small padding around the story                      |
| `'centered'`         | Centered horizontally and vertically                  |
| `'fullscreen'`       | No padding: for pages, headers and full-width layouts |

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Button>;

export default meta;
export const Centered: StoryObj<typeof meta> = {};
```

## The canvas page

Each story renders into a `<div id="storybook-root">` (the id is kept for compatibility with existing
styles and tests) inside `iframe.html`. As in Storybook, the layout is a class on `<body>`
(`sb-main-padded`, `sb-main-centered`, `sb-main-fullscreen`), so a project's own rules for
`#storybook-root` (padding, flex) apply on top of it. The page sets no font: stories use the
browser default until your global styles set one. Global
styles come from the preview file's imports and from `previewHead`
(see [Images, fonts and assets](./images-and-assets.md#adding-tags-to-the-canvas-head)).

Code that must run once before any story renders (polyfills, a global mock, registering custom
elements) can live at the top level of the preview file, or in `beforeAll` when it needs cleaning up.
