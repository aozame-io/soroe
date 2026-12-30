/** An element that shows what Soroe draws with Preact, or a node an addon made: a panel, a page. */
import { jsx, render } from '#preact';

import { Shown } from './canvas/view';
import type { Content, OwnView } from './registry';

export type Slot = { show: (content: Content | OwnView) => void; clear: () => void };

const isOwn = (content: Content | OwnView): content is OwnView =>
  typeof content === 'object' && content !== null && !(content instanceof Node);

export function slot(el: HTMLElement): Slot {
  /** Whether Preact drew what is in `el`. It then has to take it away itself. */
  let drawn = false;
  const clear = (): void => {
    if (drawn) render(null, el);
    drawn = false;
    el.replaceChildren();
  };
  return {
    clear,
    show: (content) => {
      if (isOwn(content)) {
        if (!drawn) clear();
        drawn = true;
        render(jsx(Shown, { content }), el);
        return;
      }
      // Returning the node that is already shown keeps it (and its state) in place.
      if (content instanceof Node && content.parentNode === el && el.childNodes.length === 1)
        return;
      if (drawn) clear();
      el.replaceChildren(content ?? '');
    },
  };
}
