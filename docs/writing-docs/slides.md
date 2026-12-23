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

## Show a list one item at a time

Wrap a list in an element with `data-slide-steps`. Its items come one by one:

```mdx nocheck
<div data-slide-steps>

- A short label that starts with a verb
- One primary button on a screen

</div>
```

**Next slide** shows the next item, and moves to the next slide after the last one. **Previous slide** takes the last
item away first. A slide you come back to, or jump to with <kbd>Home</kbd> or <kbd>End</kbd>, shows the
whole list. Without a list in it, the element's own children come one by one. Read as a page and on paper,
everything shows.

## Speaker notes

An element with `data-slide-notes` holds what you want to say on its slide. It shows neither on the slide
nor on the page:

```mdx nocheck
# Our buttons

<aside data-slide-notes>

Greet the room. Say who the talk is for.

</aside>
```

Press <kbd>N</kbd>, or the notes button in the bar, to open the speaker's window. It shows the notes of the
current slide, the title of the next one and the time since it was opened, and it follows the deck. The
arrow keys and its two buttons move the deck from there. Put the window on your own screen and the deck on
the projector.

The notes are part of the page that is sent to the browser. In a published catalog, anyone who opens the
speaker's window, or looks at the page's source, can read them.

## Themes

A theme sets the colors and the font of the slides. Three come with the addon: `light`, `dark` and `accent`
(the accent color fills the slide). Without a theme, a slide has the colors of the catalog.

Set the theme of every deck in the preview's parameters:

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: { slides: { theme: 'dark' } },
};
export default preview;
```

Give one slide a theme of its own with an element that has `data-slide-theme`:

```mdx nocheck
---

<span data-slide-theme="accent" />

## Thank you
```

A theme of your own is a set of CSS variables under its name, in a style sheet the preview loads. A slide
reads `--slide-background`, `--slide-color`, `--slide-muted`, `--slide-font`, `--slide-heading-font` and
`--slide-heading-color`:

```css
[data-slide-theme='paper'] {
  --slide-background: #fbf7ef;
  --slide-color: #2b2118;
  --slide-muted: #6b5d4f;
  --slide-font: Georgia, serif;
}
```

The stories on a slide keep their own colors: a theme changes the slide around them.

## Give the talk

| Key                                                                 | What it does          |
| ------------------------------------------------------------------- | --------------------- |
| <kbd>→</kbd> <kbd>↓</kbd> <kbd>Page Down</kbd> <kbd>Space</kbd>     | Next slide            |
| <kbd>←</kbd> <kbd>↑</kbd> <kbd>Page Up</kbd> <kbd>Shift+Space</kbd> | Previous slide        |
| <kbd>Home</kbd> <kbd>End</kbd>                                      | First and last slide  |
| <kbd>F</kbd>                                                        | Full screen, and back |
| <kbd>N</kbd>                                                        | Speaker notes         |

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

**Not yet supported:** transitions between slides, and a presenter view with a picture of the next slide
(the speaker's window shows its title). On paper a slide starts at the top of its sheet instead of being
centered, and it prints in the colors of the catalog when the theme was set for one slide only.
