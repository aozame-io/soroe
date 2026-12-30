# DevTools

The devtools addon brings a few things from the browser's DevTools into the catalog: styles of the
element under the pointer, HTML and CSS to try changes in, media features such as dark mode and reduced motion, larger text, browser
zoom, slower animations, and the console. They work for people who never open DevTools, and a link carries the settings along.

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/devtools'] });
```

**Differs from Storybook:** Storybook has no such addon.

## Inspect

![Inspect on a project card: the element under the pointer is marked, and a box lists its size, font, colors and CSS variables. The panel on the right has the HTML and a table of the CSS that applies](../../images/inspect.webp)

Press the **Inspect** button (shortcut `I`) and hover an element. Next to its size and its margin,
border and padding, you see:

- font, text color and background color;
- the contrast of the text with its background, and the WCAG level it reaches (`✕ AA` when it fails).
  It is left out where the background is not a plain color, such as an image or a gradient;
- the CSS variables named by the rules that match the element, with their values. A rule that another
  one overrides is included.

The **Elements** panel opens at the same time, with the HTML of the story and the CSS of the element. It opens where
you last had the panel, below the story or on the right. Turning Inspect off brings back the tab that was open before.

- Click an element to keep it in the panel. Until then the panel follows the pointer. **Inspect** in the panel turns that on
  and off, without closing the panel. While you are choosing, clicks do not reach the story
- **Description at the pointer** says when the box with the font and the colors comes up: at once, after 0.5 to 2 seconds, or
  never. The margin, border and padding show in any case
- A line of the HTML chooses its element too, without the pointer on the story
- With the keyboard, move to an element with <kbd>Tab</kbd> and press <kbd>Enter</kbd>

The buttons at the right choose what the panel shows, in any combination. The views lie side by side where there is room, else
above each other, and one at a time on a phone. With the button beside them you set the layout yourself: in columns, also in a
narrow panel, or above each other. Drag the edge between two views to change their sizes. Your browser keeps what you chose.

- **HTML**: the elements of the story
- **Active CSS**: a table of the declarations that count for the element, each with its value
- **All CSS**: every rule that matches, the strongest first. A declaration that another one overrides is struck through

What the element inherits comes last, on another background and under the name of the element it is from.

It is the `inspect` global. Inspect and [Measure](../../essentials/measure-and-outline.md) take turns: turning
one on turns the other off.

### Change styles and HTML

![The Elements panel with two changes: the HTML of a card, the table of its styles with two changed values, and the sign that something is being edited](../../images/elements.webp)

Added after 0.1.0-beta.2.

Click a value in the Elements panel and type another. The story shows it at once.

- <kbd>↑</kbd> and <kbd>↓</kbd> change the number at the cursor by 1, with <kbd>Shift</kbd> by 10 and with <kbd>Alt</kbd> by 0.1
- **+** at the end of the table or of a rule adds a property. In the table it goes to this element alone. You get suggestions
  for its name, its values and the CSS variables of your project. <kbd>Enter</kbd> goes on to the next one. Several lines of
  CSS can be pasted at once
- Click a text, an attribute or its value in the HTML and type. <kbd>Tab</kbd> goes on to the next part, and
  <kbd>Esc</kbd> brings back what was there. **+** in the chosen line adds an attribute, such as `title="Hello"`. One whose name you
  empty goes away. <kbd>F2</kbd> starts writing in the line that has the focus, and so does <kbd>Enter</kbd> in the
  chosen line
- The pencil, or a double click on a tag, turns the lines of the element into one text. What you type is on the page as soon as
  every tag is closed. <kbd>Ctrl</kbd> or <kbd>⌘</kbd> with <kbd>Enter</kbd> ends it, also with a tag left open

What you change in [Controls](../../essentials/controls.md) shows in the HTML too, and counts as a change like the others.

While something is changed, the toolbar has a button for the changes. Click it to see what was there before and what is there now, to undo a
single change, or to copy them all as text. **Clear** takes everything back, and sets Controls back too.

A changed rule applies to every element it matches, in the other stories too. A change to `element.style` or to the HTML
belongs to its story, and is there again when you come back to it. **Nothing is written to your files**, and loading the page anew
forgets the changes.

When a component draws something else in the place of HTML that you changed, that change is left out. Rules of pseudo-elements and
of style sheets from another origin are not listed, and `@container` rules are listed whether or not they apply.

## Rendering

![The Rendering menu: Reduced motion, More contrast, Print styles, Color scheme, Animation speed, Browser zoom and Text size](../../images/rendering.webp)

The **Rendering** menu shows the story under other conditions:

| Choice          | `globals.rendering`                  | What it changes                                                 |
| --------------- | ------------------------------------ | --------------------------------------------------------------- |
| Color scheme    | `colorScheme: 'light'` or `'dark'`   | `prefers-color-scheme` and `light-dark()`                       |
| Reduced motion  | `reducedMotion: 'reduce'`            | `prefers-reduced-motion`                                        |
| More contrast   | `contrast: 'more'`                   | `prefers-contrast`                                              |
| Print styles    | `media: 'print'`                     | `@media print` and `@media screen`                              |
| Animation speed | `animationSpeed: 0.1` (`0` stops)    | CSS animations, transitions, `el.animate()`                     |
| Browser zoom    | `browserZoom: 1.25`                  | The width of the page, and the size of everything on it         |
| Text size       | `textScale: 1.25` or `textZoom: 1.3` | The size of the text (see [below](#text-size-and-browser-zoom)) |

The choices are in the URL, so a copied link opens the story the same way. A story can also fix them:

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Dark: Story = { globals: { rendering: { colorScheme: 'dark' } } };
export const Calm: Story = { globals: { rendering: { reducedMotion: 'reduce' } } };
```

This also works in `soroe test`, and as globals of a [visual test mode](../../writing-tests/visual-testing.md).

### Text size and browser zoom

People who need larger text set it in different places, and a page reacts differently to each. The menu
offers the steps that browsers and devices have:

| Setting                                                                           | Global        | What grows                                                                  |
| --------------------------------------------------------------------------------- | ------------- | --------------------------------------------------------------------------- |
| Zoom in Chrome, Edge, Firefox or Safari                                           | `browserZoom` | Everything. The page gets narrower in CSS pixels, so media queries switch   |
| System text size on Android, in Chrome                                            | `browserZoom` | The same: Chrome turns the setting into zoom                                |
| Font size in Chrome or Edge (9 to 24px)                                           | `textScale`   | What is sized in `rem`, `em`, `%` or a keyword such as `medium`. `px` stays |
| Text size on iPhone and iPad                                                      | `textScale`   | The same, but only on a page whose root uses `font: -apple-system-body`     |
| System text size on Android, in Firefox and in apps that show web pages (WebView) | `textZoom`    | All text, `px` included                                                     |

Unlike the zoom buttons of the toolbar, which make the preview larger to look at, `browserZoom` keeps a
device chosen in the [viewport](../../essentials/viewport.md) at its size: a phone of 402px at 200% gives
the page 201px.

On the [page with all components](../../get-started/browse-stories.md), both choices apply to every cell.

To check that nothing is cut off, add the sizes as [modes](../../writing-tests/visual-testing.md). WCAG 2.2 asks for text at 200%, and for no scrolling sideways at 400% zoom in a window of 1280px:

```tsx file=src/components/Button.stories.tsx project=sizes
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: {
    visual: {
      modes: {
        default: {},
        'large text': { rendering: { textZoom: 2 } },
        'browser zoom': { viewport: '1280x1024', rendering: { browserZoom: 4 } },
      },
    },
  },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
```

In a visual test, `browserZoom` lays the page out as zoomed, but the screenshot is not enlarged.

The addon does not read your page's setup: the iPhone sizes also have an effect on a page without
`-apple-system-body`, where a real iPhone would change nothing.

### How it works, and its limits

A page cannot change what the browser reports, as DevTools does. The addon changes the page instead: it
rewrites the media queries and font sizes of the style sheets, answers `matchMedia()` itself, and sets
the speed of running animations. So these are not covered:

- style sheets from another origin, which the browser does not let the page read;
- rules a library adds with `insertRule()` after the story rendered, until it renders again;
- `matchMedia()` called at the top level of the preview file, which runs before the addon starts;
- `color-scheme: light dark` on an element other than the root;
- animations driven by JavaScript timers or `requestAnimationFrame`;
- docs pages, where all stories share one page;
- text drawn on a canvas, and SVG text sized by an attribute;
- `env(preferred-text-scale)`, `window.devicePixelRatio` and `resolution` media queries.

With `textZoom`, spacing written in `em` or `rem` grows along with the text. A real browser may leave it.

Slowing down the CPU or the network needs DevTools itself. For slow responses, use `delay()` in an
[MSW handler](../../writing-stories/mocking-data-and-modules/mocking-network-requests.md).

## Console

![The Console panel with an info message and a warning that the story logged](../../images/console.webp)

The **Console** panel lists what the current story writes with `console.log()`, `info()`, `warn()`,
`error()` and `debug()`, and errors nothing caught. It keeps the last 200 messages and starts empty for
each story. The messages still go to the browser's console, where the addon is now named as their source.

## Turning it off for a story

`parameters: { devtools: { disable: true } }` hides the two tools and the panel.
