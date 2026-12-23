# Slides

_In the current source, not on npm yet._

The slides addon shows an MDX page one slide at a time. The components on a slide are your real stories: they
can be pressed during the talk, and they change when the components do.

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-mdx', '@soroe/addon-slides'],
});
```

## Write a deck

Name an [MDX page](./mdx.md) `*.slides.mdx`. A line (`---`) starts the next slide. This deck shows the
stories of a button:

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Order now' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };
export const Disabled: Story = { args: { disabled: true } };
```

```mdx file=src/Talk.slides.mdx
import { Canvas, Meta } from '@soroe/soroe/blocks';

import * as ButtonStories from './components/Button.stories';

<Meta title="Talks/Our buttons" />

# Our buttons

What changed this quarter.

---

## One way to start an action

- A short label that starts with a verb
- One primary button on a screen

---

## Try it

<Canvas of={ButtonStories.Primary} />
```

Everything an MDX page can hold works on a slide: [doc blocks](./doc-blocks.md), your own components, code
blocks, images. The first slide is the title, with larger text.

A slide is laid out for a window of 1280 × 720 pixels and then made to fit the room it has, so text and
components keep their proportions on a laptop and on a projector. What does not fit on a slide is cut off:
start another slide.

To put things side by side, wrap them in an element with `data-slide-columns`:

```mdx nocheck
<div data-slide-columns>
  <Canvas of={ButtonStories.Primary} />
  <Canvas of={ButtonStories.Disabled} />
</div>
```

## Give the talk

| Key                                                                 | What it does          |
| ------------------------------------------------------------------- | --------------------- |
| <kbd>→</kbd> <kbd>↓</kbd> <kbd>Page Down</kbd> <kbd>Space</kbd>     | Next slide            |
| <kbd>←</kbd> <kbd>↑</kbd> <kbd>Page Up</kbd> <kbd>Shift+Space</kbd> | Previous slide        |
| <kbd>Home</kbd> <kbd>End</kbd>                                      | First and last slide  |
| <kbd>F</kbd>                                                        | Full screen, and back |

The bar under the slide has the same as buttons. While the focus is on a control of a component (after you
pressed its button, or typed in its field), the keys belong to the component. Click an empty part of the
slide to get them back.

The stories follow the toolbar, such as the theme and the locale, so the same deck can be shown in the dark
or in another language.

## Read it as a page

**Read as a page** in the bar turns the deck into an ordinary docs page, with all slides below each other,
and **Show as slides** turns it back. One file is both the talk and the handout.

## Share it

A deck is a page of the catalog. In a [published catalog](../sharing/publish.md) it has an address like any
other page.

- To link to one slide, open the deck on its own (the **Open canvas in new tab** button of the toolbar) and
  copy the address: it ends with the number of the slide, as in `#3`.
- To make a PDF, print that tab with the browser. Every slide becomes a sheet of its own.
- To hand it out as a document, choose **Read as a page** in that tab and print then. The deck prints on
  ordinary sheets, without the table of contents, and a component or a code block is not cut in two.

That tab shows the page alone, without the catalog around it. Every docs page can be opened this way, so
a page written in MDX can be shown or sent as a document of its own.

**Not yet supported:** speaker notes and a presenter view, steps inside a slide (showing a list item by
item), transitions, and themes for decks. On paper a slide starts at the top of its sheet instead of being
centered.
