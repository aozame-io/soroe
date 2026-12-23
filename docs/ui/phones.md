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
- **The edges of the device**: `Drawer`, the toasts and the bar of `AppLayout` stay out of the notch and of the bar to
  swipe home; see [below](#the-edges-of-the-device)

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
