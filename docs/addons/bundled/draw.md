# Draw

_Added after 0.1.0-alpha.5 ([what's new](../../whats-new.md))._

The draw addon is for a review in a call, where one person shares their screen. Point at a story or a docs
page with a laser pointer, draw on it, and write next to it.

![A figure on a card circled in red with the pen, under the bar of drawing tools, colors and line widths](../../images/draw.webp)

<video src="../../images/draw.mp4" controls muted loop playsinline preload="metadata" aria-label="Circling a figure with the pen, then pointing at it with an arrow"></video>

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/draw'] });
```

**Differs from Storybook:** Storybook has no such addon.

## Drawing

Press the **Draw** button in the toolbar (shortcut `D`). A bar with the tools opens above the canvas:

| Tool                                   | What it does                                                                                   |
| -------------------------------------- | ---------------------------------------------------------------------------------------------- |
| **Use the page**                       | Lets you click, type and scroll in the page, with the drawing over it                          |
| **Laser pointer**                      | A dot with a tail that fades. It leaves nothing behind                                         |
| **Pen**                                | Draws freehand                                                                                 |
| **Line, Arrow, Rectangle and Ellipse** | Drag, or click where it starts and where it ends. `Shift` gives 45° steps, squares and circles |
| **Text**                               | Click and write. `Enter` ends the text, `Shift` + `Enter` starts a new line                    |
| **Eraser**                             | Removes each line, shape or text that it touches, as a whole                                   |

There are six colors and three widths, which also set the size of a text. While a tool other than **Use the
page** is on, the story does not see your clicks and keys.

`Escape` drops what you are drawing. Pressed again, it closes the bar and hides the drawing, and `D` brings
both back.

## Undo and redo

**Undo** (`Ctrl`/`⌘` + `Z`) and **Redo** (`Ctrl`/`⌘` + `Shift` + `Z`, or `Ctrl` + `Y`) go through every
change, erasing included. **Erase everything** can be undone, too. Each story and each docs page has its own
drawing and its own history.

## Without a mouse

- **Touch**: draw with one finger, scroll with two. Once you have used a stylus, fingers only scroll, so that
  your hand can rest on the screen.
- **Keyboard**: with the focus in the canvas, the arrow keys move a ring (`Shift` for larger steps). `Enter`
  or `Space` puts the tool down, and pressing it again lifts it.

## Where a drawing stays

A shape belongs to the element below its middle, below the tip of an arrow, or below the start of a text. It
moves along when the page scrolls or when the canvas gets another size.

## Limits

- Only your browser shows the drawing: the others see it on your shared screen. To hand on what was said,
  take a screenshot.
- Drawings are not saved. They are gone when you reload the catalog.
- When an element is replaced, for example because the story was closed and opened again, the shapes on it
  stay where they were last.
- In a [comparison](../../sharing/compare.md) and on the [page with all components](../../get-started/browse-stories.md#see-components-side-by-side), one drawing lies
  over the whole view: over both versions, or over all components. A shape there follows the frame or the cell
  below it, not the elements inside. The arrow keys do not draw there.
- A page without a toolbar, such as [the stories that changed](../../sharing/compare.md#the-stories-that-changed) and the settings, has a **Draw**
  button in its corner (`D` works too). The bar opens on the top of the page, and a shape follows the part of
  the page below it. The arrow keys do not draw there.
