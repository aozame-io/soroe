# Phones and tablets

_Added after 0.0.5 ([what's new](../whats-new.md))._

The components work with a finger as they are. This page says what they do on a phone by themselves, and what
your page has to do.

## What the components do

- **Larger to press**: where the finger is the pointer (`pointer: coarse`), buttons, fields and rows are 36px high,
  not 28px. A tablet with a mouse keeps the small ones
- **No zoom into fields**: Safari on a phone zooms the page when a field with text under 16px gets the focus, and stays
  there. On touch, the text in fields is 16px
- **Narrow windows**: nothing is wider than a window of 320px. `AppLayout` folds its menu into a `Drawer` under 760px
- **Tables**: the names of the rows keep a width that can be read, and stay in sight while the rest
  [scrolls sideways](./components/data.md#tables-on-a-phone)
- **The edges of the device**: `Drawer`, the toasts and the bar of `AppLayout` stay out of the notch and of the bar to
  swipe home; see [below](#the-edges-of-the-device)

## A sheet from the bottom

`<Drawer side="bottom">` comes up from the bottom of the window, where the thumb is. It is as high as what is in it, and
what is too long scrolls inside.

```tsx file=src/SortSheet.tsx live=320
import { Button, Drawer, NavList } from '@soroe/ui/react';

export default function SortSheet() {
  return (
    <>
      <Button opens="sort">Sort…</Button>
      <Drawer id="sort" title="Sort the orders" side="bottom">
        <NavList
          label="Sort the orders"
          items={[
            { title: 'Newest first', href: '?sort=new', current: true },
            { title: 'Oldest first', href: '?sort=old' },
            { title: 'By total', href: '?sort=total' },
          ]}
        />
      </Drawer>
    </>
  );
}
```

- It closes with its close button, with Escape, or by pulling its handle down. Pulled down by more than three tenths of
  its height it closes, however slowly; a short pull that is held still, or a pull upwards, lets it go back. A quick flick
  down closes it too
- The pull is an extra for fingers. Nothing in a sheet should work by swiping only
- When a field in it has the focus, the sheet stays above the keyboard on the screen
- On a wide window it is at most 560px wide, in the middle. For a desktop, a `Dialog` or a `Popover` is often the better choice

## The main pages at the bottom

A phone app has its few main pages in a bar at the bottom, where the thumb is. Give `AppLayout` a `BottomNav` as `tabs`:

```tsx file=src/PhoneShop.tsx live=420
import { BagIcon, ReceiptIcon, UserIcon } from '@soroe/icons/react';
import { AppLayout, BottomNav, Heading, NavList, Stack } from '@soroe/ui/react';

const PAGES = [
  { title: 'Orders', href: '/orders', icon: <ReceiptIcon /> },
  { title: 'Products', href: '/products', icon: <BagIcon /> },
  { title: 'Account', href: '/account', icon: <UserIcon /> },
];

export default function PhoneShop() {
  return (
    <AppLayout
      title="Order 1042"
      back={{ href: '/orders', label: 'Back to the orders' }}
      nav={<NavList label="Pages" items={PAGES} />}
      tabs={<BottomNav label="Main pages" items={PAGES} />}
    >
      <Stack>
        <Heading level={1}>Order 1042</Heading>
        <p>Two flat whites, to go.</p>
      </Stack>
    </AppLayout>
  );
}
```

- The bar shows in a narrow window only (up to 760px) and stays at the bottom while the page scrolls. A wide window shows
  `nav` at the side, so put the same pages there too
- Two to five places, each with an icon and one or two words. More do not fit: they belong in `nav`, behind the menu button
- They are links. Mark the page that is shown with `current`
- `back` puts a link at the start of the bar on top, for a page that lies below another one. Its `label` says where it goes

<!-- props: BottomNav -->

## Actions behind a row

A phone app keeps what you do with a row of a list behind the row: a finger pushes the row aside. `SwipeActions` is such a
row:

```tsx file=src/Inbox.tsx live=260
import { ArchiveIcon, TrashIcon } from '@soroe/icons/react';
import { SwipeActions } from '@soroe/ui/react';
import { useState } from 'react';

export default function Inbox() {
  const [mails, setMails] = useState(['Invoice for May', 'Lunch on Friday?', 'Your ticket']);
  const take = (mail: string) => setMails(mails.filter((one) => one !== mail));
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
      {mails.map((mail) => (
        <li key={mail} style={{ borderBottom: '1px solid var(--soroe-border)' }}>
          <SwipeActions
            label={`Actions for ${mail}`}
            actions={[
              { label: 'Archive', icon: <ArchiveIcon />, onPress: () => take(mail) },
              { label: 'Delete', icon: <TrashIcon />, tone: 'danger', onPress: () => take(mail) },
            ]}
          >
            <div style={{ padding: 'var(--soroe-space-l) var(--soroe-space-m)' }}>{mail}</div>
          </SwipeActions>
        </li>
      ))}
    </ul>
  );
}
```

- Pushing the row towards the start of the line shows the actions, and pushing it back hides them. Moving up or down scrolls
  the page as always
- The button at the end of the row shows them too, and Escape puts the row back. So the mouse, the keyboard and screen
  readers need no swipe, and `label` is the name of that button: say which row it is for
- One to three actions, each with words. The last one is at the edge, where it is reached first
- `onPress` runs at once. For what cannot be undone, ask first with a
  [`ConfirmDialog`](./components/overlays.md#ask-before-you-delete), or do it and offer Undo in a `Toast`
- A full swipe does not run an action by itself: it only shows them

<!-- props: SwipeActions -->

## Your own height

`controlHeight` of the [tokens](./theming.md#your-own-colors) is the height on every device. To choose one for
touch only, set the variables in CSS:

```css
@media (pointer: coarse) {
  :root {
    --soroe-control-s: 40px;
    --soroe-control-m: 44px;
    --soroe-control-l: 48px;
    --soroe-control-xl: 56px;
  }
}
```

## The edges of the device

A phone covers a part of the page: the notch, the round corners, the bar to swipe home. A page may only draw there
when its viewport says so:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

With it, the components keep what can be read or pressed out of these parts. For your own bars and buttons at
an edge, the widths are in four variables:

```css
.my-bar {
  padding-bottom: calc(8px + var(--soroe-safe-bottom));
}
```

| Variable              | The part that is covered                             |
| --------------------- | ---------------------------------------------------- |
| `--soroe-safe-top`    | At the top                                           |
| `--soroe-safe-bottom` | At the bottom                                        |
| `--soroe-safe-start`  | Where a line starts, when the phone lies on its side |
| `--soroe-safe-end`    | Where a line ends                                    |

Without `viewport-fit=cover` they are all zero, and the browser keeps the whole page out of these parts.

## What is checked

All stories of the components were looked at and measured at the size of an iPhone, in Chrome and in WebKit, the
engine of Safari, on Linux.

**Not checked yet:** a real iPhone or Android phone. The safe edges and the keyboard on the screen cannot be tried
without one.
