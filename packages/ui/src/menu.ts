import { checkedOf, cx, h, type Attrs, type Child } from './dom';
import { holdMenu } from './keys';

import s from './menu.module.css';
import m from './motion.module.css';

/**
 * The box of a popup menu. Whoever opens it places it and sets `hidden`. A box of checkboxes
 * (`menuCheckbox`) is a labelled `group`: a `menu` may only hold menu items.
 */
export const menuBody = (attrs: Attrs = {}, ...children: Child[]): HTMLElement =>
  h(
    'div',
    { role: 'menu', ...attrs, class: cx(s['menu-body'], m['pops'], attrs['class']) },
    ...children,
  );

/** What a menu opens from: the button and the `menuBody`, which is placed below it. */
export const menuAnchor = (attrs: Attrs, ...children: Child[]): HTMLElement =>
  h('div', { ...attrs, class: cx(s['menu'], attrs['class']) }, ...children);

/** A menu item that holds a checkbox: the menu stays open while several are ticked. */
export function menuCheckbox(o: {
  title: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}): HTMLElement {
  return h(
    'label',
    { class: s['menu-item'] },
    h('input', { type: 'checkbox', checked: o.checked, onChange: (e) => o.onChange(checkedOf(e)) }),
    o.title,
  );
}

/** A menu item that holds a field, such as a `<select>`, with its label before it. */
export const menuField = (label: string, field: Child): HTMLElement =>
  h('label', { class: s['menu-item'] }, h('span', { class: s['menu-title'] }, label), field);

/** `<details>` as a menu: `summary` opens it; Escape, a click elsewhere and Tab close it. */
export function menuDetails(summary: HTMLElement, body: HTMLElement): HTMLDetailsElement {
  const details = h('details', { class: s['menu'] }, summary, body);
  holdMenu(details);
  return details;
}
