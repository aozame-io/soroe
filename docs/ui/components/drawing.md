# Drawing on photos and pages

`DrawArea` lets people draw and write over what is in it: a photo of what is broken, a page of a PDF, a plan, a draft. There is a pen, a
line, an arrow, a rectangle, an ellipse, text and an eraser, with undo and redo.

For comments with an author and answers there is [`CommentArea`](./comments.md). For diagrams whose shapes are moved and joined later,
see the [diagram editor](../diagram.md).

## A photo to draw on

```tsx file=src/Repair.tsx live=420
import { DrawArea, type DrawShape } from '@soroe/ui/react';
import { useState } from 'react';

const PHOTO =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="600" height="300"%3E%3Crect width="600" height="300" fill="%23bcd7f5"/%3E%3Cpath d="M0 220 Q200 90 380 190 T600 150 V300 H0Z" fill="%236fb38f"/%3E%3C/svg%3E';

export default function Repair() {
  const [notes, setNotes] = useState<readonly DrawShape[]>([]);
  return (
    <DrawArea label="Photo of the hill" value={notes} onChange={setNotes} defaultTool="pen">
      <img src={PHOTO} alt="A hill" />
    </DrawArea>
  );
}
```

The drawing is plain data: save it as JSON, and give it back as `value`. Its places are in thousandths of the width of what it is drawn
on, so it fits at any size. Without `value`, the part keeps the drawing itself.

- With a finger, two fingers scroll the page while one draws. Once a pen is used, the hand on the screen does not draw
- Shift makes a line go in steps of 45°, and a rectangle or an ellipse as wide as it is high
- <kbd>Ctrl</kbd> or <kbd>⌘</kbd> with <kbd>Z</kbd> undoes, while the focus is in the bar or on the drawing
- With the keys, the arrow keys move a cross, <kbd>Enter</kbd> puts the pen down and lifts it, and <kbd>Esc</kbd> puts it away

At the start nothing is in hand, so that one finger still scrolls the page over the photo. `defaultTool` changes that.

<!-- props: DrawArea -->

## Only to look at

With `readOnly` there is no bar, and links and buttons under the drawing work.

```tsx nocheck
<DrawArea label="Photo of the hill" value={report.notes} readOnly>
  <img src={report.photo} alt="A hill" />
</DrawArea>
```

## As a picture

`drawingSvg` makes an SVG of the drawing, for example to put it on the photo in a canvas:

```ts nocheck
import { drawingSvg } from '@soroe/ui/react';

const svg = drawingSvg(notes, { width: photo.naturalWidth, height: photo.naturalHeight });
const drawing = new Image();
drawing.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
await drawing.decode();
context.drawImage(photo, 0, 0);
context.drawImage(drawing, 0, 0);
```

## Without a framework

`@soroe/ui/draw` is the same without components, bar or a framework. The element needs `position: relative`.

```ts nocheck
import { drawOnArea } from '@soroe/ui/draw';

const board = drawOnArea(photoBox, {
  name: () => 'Photo of the hill',
  label: () => 'Text',
  changed: (shapes) => localStorage.setItem('notes', JSON.stringify(shapes)),
  can: ({ undo }) => undoButton.toggleAttribute('disabled', !undo),
});
board.load(JSON.parse(localStorage.getItem('notes') ?? '[]'));
board.take({ tool: 'pen', color: '#e5232e', width: 4 });
board.act('undo');
board.stop();
```

`drawOnPage` draws over the whole page instead, while someone shows it on a shared screen. The shapes stay with the elements they were
drawn over, and are gone when the page is closed. It is what the [draw addon](../../addons/bundled/draw.md) of Soroe uses.

## What it does not do

- A shape cannot be moved or changed once it is drawn. Erase it, or undo
- The eraser takes whole shapes, not parts of them
- Over text that wraps differently in another width, the drawing no longer meets the words. It is made for what keeps its proportions
- Drawing together from several devices at the same time
