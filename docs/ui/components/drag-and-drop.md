# Drag and drop

`DragArea` makes your own elements movable: rows, cards, pages in a tree, pictures, shapes on a canvas. You mark what is in it, and it
tells you what was moved where. It never changes your data or your elements itself.

For a plain list there is `SortableList`, and for cards in columns `Board`: see [Data](./data.md#an-order-of-the-users-own). Files that
come from the device go into a [`DropZone`](./files.md).

## A list

```tsx file=src/Songs.tsx live
import { DragArea, DragHandle, dragItem, dragList, moveItems } from '@soroe/ui/react';
import { useState } from 'react';

export default function Songs() {
  const [songs, setSongs] = useState([
    { id: 'a', title: 'Morning' },
    { id: 'b', title: 'Rain' },
    { id: 'c', title: 'Harbor' },
  ]);
  return (
    <DragArea onMove={(move) => setSongs(moveItems(songs, move))}>
      <ul {...dragList('songs', 'Songs')}>
        {songs.map(({ id, title }) => (
          <li key={id} {...dragItem(id)}>
            <DragHandle title={title} /> {title}
          </li>
        ))}
      </ul>
    </DragArea>
  );
}
```

That is all there is to it, also for the larger ones below:

1. Mark the elements. `dragList(id, label)` goes on what holds the items, `dragItem(id)` on each item, and `dropPlace(id, label)` on
   a place that takes items without an order. They are plain functions that give attributes, so they fit any element. The labels are
   for screen readers and for the menu of the handle
2. Put a `DragHandle` in the items. Without one, the whole item is dragged
3. Change your data in `onMove` and `onDrop`. `moveItems`, `moveBetween` and `moveInTree` do it for a list, several lists and a tree,
   whose items have an `id`

Whether the items stand below each other, side by side or in a grid is read from your CSS.

<!-- props: DragArea -->

## Several lists

`moveBetween` takes the lists by their ids. Items go to any other list in the same `DragArea`, also to an empty one.

```tsx file=src/Seats.tsx live=280
import { DragArea, DragHandle, dragItem, dragList, moveBetween } from '@soroe/ui/react';
import { useState } from 'react';

export default function Seats() {
  const [teams, setTeams] = useState({
    red: [
      { id: 'ada', title: 'Ada' },
      { id: 'kim', title: 'Kim' },
    ],
    blue: [{ id: 'noor', title: 'Noor' }],
  });
  return (
    <DragArea onMove={(move) => setTeams(moveBetween(teams, move))}>
      {(['red', 'blue'] as const).map((team) => (
        <section key={team}>
          <h3>{team}</h3>
          <ul {...dragList(team, team)} style={{ minHeight: '2rem' }}>
            {teams[team].map(({ id, title }) => (
              <li key={id} {...dragItem(id)}>
                <DragHandle title={title} /> {title}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </DragArea>
  );
}
```

- An empty list needs a height, or nobody can hit it
- When the lists can be moved too, they are items of another list. Give that one a `group`, and only items of the same group come to
  it: `dragList('board', 'Board', { group: 'columns' })`. `move.to.list` says which of the two was meant

## Folders, bins and other places

A `dropPlace` takes items without asking for an order. `onDrop` hears of it.

```tsx file=src/Inbox.tsx live
import { DragArea, dragItem, dragList, dropPlace, moveItems } from '@soroe/ui/react';
import { useState } from 'react';

export default function Inbox() {
  const [mails, setMails] = useState([
    { id: 'a', title: 'Invoice', pinned: true },
    { id: 'b', title: 'Newsletter', pinned: false },
    { id: 'c', title: 'Lunch?', pinned: false },
  ]);
  return (
    <DragArea
      onMove={(move) => setMails(moveItems(mails, move))}
      onDrop={({ ids }) => setMails(mails.filter(({ id }) => !ids.includes(id)))}
      canDrop={(ids, to) => to !== 'bin' || !mails.some((m) => m.pinned && ids.includes(m.id))}
    >
      <ul {...dragList('mails', 'Mails')}>
        {mails.map(({ id, title, pinned }) => (
          <li key={id} tabIndex={0} {...dragItem(id, { title })}>
            {title} {pinned ? '(pinned)' : ''}
          </li>
        ))}
      </ul>
      <p {...dropPlace('bin', 'Bin')}>Bin</p>
    </DragArea>
  );
}
```

- `canDrop` says no to a list or a place. What is dragged fades over it, flies back when it is let go, and the menu of the handle does
  not offer it
- `dragItem(id, { locked: true })` keeps one item where it is. The others still go past it
- An element can be an item and a place at once, such as a folder among files: its middle takes what comes, and near its edges the item
  goes before or after it
- An item that is in no list is a template: it stays, and `move.from` is `undefined`. Add a new thing at `move.to`
- `onDrop` also gets `at`, where the top left corner of the item is in the place, in pixels. On a canvas, that is its new `x` and
  `y`: round them there for a grid, best one of 10 pixels, which the arrow keys push by. From the menu it is `0, 0`

## A tree

The lists are inside of the items. Give the list in an item the id of that item, and `moveInTree` does the rest. Nothing can go into
itself.

```tsx file=src/Pages.tsx live
import { DragArea, DragHandle, dragItem, dragList, moveInTree } from '@soroe/ui/react';
import { useState } from 'react';

type Page = { id: string; title: string; children: Page[] };

function Branch({ id, label, pages }: { id: string; label: string; pages: Page[] }) {
  return (
    <ul {...dragList(id, label)} style={{ minHeight: '0.5rem' }}>
      {pages.map((page) => (
        <li key={page.id} {...dragItem(page.id)}>
          <DragHandle title={page.title} /> {page.title}
          <Branch id={page.id} label={page.title} pages={page.children} />
        </li>
      ))}
    </ul>
  );
}

export default function Pages() {
  const [pages, setPages] = useState<Page[]>([
    { id: 'travel', title: 'Travel', children: [{ id: 'kyoto', title: 'Kyoto', children: [] }] },
    { id: 'recipes', title: 'Recipes', children: [] },
  ]);
  return (
    <DragArea onMove={(move) => setPages(moveInTree(pages, move))}>
      <Branch id="top" label="Pages" pages={pages} />
    </DragArea>
  );
}
```

With `dropPlace` on the title of a page, it also takes what is dropped onto it: `moveInTree(pages, drop)` puts that last in it.

## Several at once

Give the ids of the selected items as `selected`. Who drags one of them takes all along, and `ids` has them in their order on the page.
`DragArea` does not select: do that with a press or a checkbox, as it fits your app.

## Without dragging

Everything that can be dragged can be moved in other ways, without any more code:

- **Keys**: with the focus on a handle, the arrows move the item, `Home` and `End` take it to an end, and the arrows across the list
  take it to the list beside. On a canvas they push it by 10 pixels, with `Shift` by one. `Escape` ends a drag
- **Menu**: a press on the handle opens one with every place the item can go to. This is for people who can neither drag nor type, and
  WCAG 2.2 asks for it ([2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html))
- **Touch**: a handle is dragged at once. An item without one is lifted when a finger rests on it, so a swipe still scrolls
- **Screen readers** hear where the item went, in the language of the [`UiProvider`](../languages.md): `Rain, 1 of 3`

An item without a handle has no menu. Make it focusable (`tabIndex={0}` or a `button`) for the keys, and offer another way beside it: a
menu of your own, or a button.

<!-- props: DragHandle -->

## How it looks

The item follows the pointer, and the others make way for it. In a table, and with `look="line"`, nothing moves until it is let go, and
a line shows where it will go: calmer for long texts. For who asked for less motion, things are at their place at once.

Near the edge of a box that scrolls, or of the page, it scrolls by itself.

## Saving

Change your data in `onMove` at once, and send it after. When the server says no, set the old data again: the items glide back.

```ts nocheck
const before = songs;
setSongs(moveItems(songs, move));
save(move).catch(() => setSongs(before));
```

An `onMove` that changes nothing refuses the move. The item flies back.

## Testing

The keys do the same as the pointer, need no coordinates, and call the same `onMove`. With Testing Library:

```ts nocheck
screen.getByLabelText('Move Rain', { selector: 'summary' }).focus();
await userEvent.keyboard('{ArrowUp}');
```

## Without a framework

`@soroe/ui/drag` is the same without components, styles or a framework. Call `dragArea` on the element around, and draw your data again
in `onMove`.

```ts nocheck
import { dragArea } from '@soroe/ui/drag';

const area = dragArea(list, () => ({
  onMove: ({ ids, to }) => console.log(ids, 'to', to.index),
}));
area.move('b', 'first'); // for buttons of your own
area.stop();
```

It works with elements that your server has drawn: the marks are attributes (`data-drag-list`, `data-drag-item`, `data-drag-handle`,
`data-drop-place`), and `dragList` and the others write them. While something is dragged, there are more to style by:
`[data-drag-preview]` follows the pointer, `[data-drag-room]` is the room for it, `[data-dragging]` is the item itself, `[data-drag-over]`
the place under it, and `[data-drag-line]` the item with the line (`top`, `bottom`, `start` or `end`).

## What it does not do

- Rows that are not drawn, as in a `VirtualList`, cannot be moved past. 10,000 drawn rows are fine
- Between two windows, or to another app. Files from the device: [`DropZone`](./files.md)
- Items are not held to one axis, or to a grid, while they are dragged
