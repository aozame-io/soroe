# Highlight

Highlight draws outlines around elements of the rendered story. The accessibility panel uses it to
show failing elements, and addons can use it to point at anything. It is the same event API as
Storybook's `storybook/highlight`, exported from `@soroe/soroe/highlight`.

```ts file=src/highlightButtons.ts
import { HIGHLIGHT, REMOVE_HIGHLIGHT, SCROLL_INTO_VIEW } from '@soroe/soroe/highlight';
import { addons } from '@soroe/soroe/preview-api';

const channel = addons.getChannel();

export function showButtons(): void {
  channel.emit(HIGHLIGHT, {
    id: 'my-addon/buttons',
    selectors: ['button'],
    styles: { outline: '2px solid orange' },
  });
  channel.emit(SCROLL_INTO_VIEW, 'button');
}

export function hideButtons(): void {
  channel.emit(REMOVE_HIGHLIGHT, 'my-addon/buttons');
}
```

| Event                  | Payload                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------- |
| `HIGHLIGHT`            | `{ id, selectors, styles?, hoverStyles?, focusStyles?, keyframes?, priority?, menu? }` |
| `REMOVE_HIGHLIGHT`     | The `id` to remove                                                                     |
| `RESET_HIGHLIGHT`      | Nothing: removes every highlight                                                       |
| `SCROLL_INTO_VIEW`     | A selector                                                                             |
| `HIGHLIGHT_MENU_CLICK` | Sent back when a `clickable` menu item is chosen                                       |

`menu` adds a popover when an outlined element is clicked, with items of your own. Highlights are drawn
in the top layer, above dialogs and popovers, and are removed when another story is selected.

With the keyboard, Tab goes to each highlighted element that has a menu. Enter or Space opens the menu, and
Escape closes it.

Turn it off for some stories with `parameters.highlight.disable`, or everywhere with
`features: { highlight: false }`.
