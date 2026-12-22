import { cx, h, type Attrs, type Child } from './dom';

import s from './tabs.module.css';

export type Tab<Id extends string = string> = { id: Id; title: Child };

export const tabList = (attrs: Attrs, ...children: Child[]): HTMLElement =>
  h('div', { role: 'tablist', ...attrs, class: cx(s['tabs'], attrs['class']) }, ...children);

export const tab = (selected: boolean, attrs: Attrs, ...content: Child[]): HTMLButtonElement =>
  h(
    'button',
    {
      type: 'button',
      role: 'tab',
      'aria-selected': String(selected),
      ...attrs,
      class: cx(s['tab'], selected && s['is-active'], attrs['class']),
    },
    ...content,
  );

/** A row of tabs. The view of the selected one is the caller's, with `role="tabpanel"`. */
export function tabs<Id extends string>(o: {
  /** What the tabs switch, for screen readers. */
  label: string;
  items: readonly Tab<Id>[];
  selected: Id | undefined;
  onSelect: (id: Id) => void;
  class?: string | undefined;
}): HTMLElement {
  return tabList(
    { 'aria-label': o.label, class: o.class },
    o.items.map(({ id, title }) =>
      tab(id === o.selected, { onClick: () => o.onSelect(id) }, title),
    ),
  );
}
