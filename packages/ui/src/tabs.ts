import { cx, h, type Child } from './dom';

import s from './tabs.module.css';

export type Tab<Id extends string = string> = { id: Id; title: Child };

/** A row of tabs. The view of the selected one is the caller's, with `role="tabpanel"`. */
export function tabs<Id extends string>(o: {
  /** What the tabs switch, for screen readers. */
  label: string;
  items: readonly Tab<Id>[];
  selected: Id | undefined;
  onSelect: (id: Id) => void;
  class?: string | undefined;
}): HTMLElement {
  return h(
    'div',
    { class: cx(s['tabs'], o.class), role: 'tablist', 'aria-label': o.label },
    o.items.map(({ id, title }) =>
      h(
        'button',
        {
          class: cx(s['tab'], id === o.selected && s['is-active']),
          type: 'button',
          role: 'tab',
          'aria-selected': String(id === o.selected),
          onClick: () => o.onSelect(id),
        },
        title,
      ),
    ),
  );
}
