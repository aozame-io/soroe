import { checkedOf, cx, h, type Attrs, type Child } from './dom';
import { icon, type IconRef } from './icons';
import { kbd } from './kbd';

import s from './menu.module.css';

/**
 * The box of a popup menu. Whoever opens it places it and sets `hidden`. A box of checkboxes
 * (`menuCheckbox`) is a labelled `group`: a `menu` may only hold menu items.
 */
export const menuBody = (attrs: Attrs = {}, ...children: Child[]): HTMLElement =>
  h('div', { role: 'menu', ...attrs, class: cx(s['menu-body'], attrs['class']) }, ...children);

/** What a menu opens from: the button and the `menuBody`, which is placed below it. */
export const menuAnchor = (attrs: Attrs, ...children: Child[]): HTMLElement =>
  h('div', { ...attrs, class: cx(s['menu'], attrs['class']) }, ...children);

/** One action of a menu: a toggle with a check mark when it has `checked`, or with an icon of its own. */
export function menuItem(o: {
  title: string;
  onClick: () => void;
  checked?: boolean | undefined;
  icon?: IconRef | undefined;
  /** The shortcut, already formatted for the platform. */
  keys?: string | undefined;
}): HTMLButtonElement {
  const toggle = o.checked !== undefined;
  return h(
    'button',
    {
      class: s['menu-item'],
      type: 'button',
      role: toggle ? 'menuitemcheckbox' : 'menuitem',
      'aria-checked': toggle ? String(o.checked) : null,
      onClick: o.onClick,
    },
    o.icon === undefined
      ? h('span', { class: s['menu-check'] }, o.checked === true ? icon('check') : null)
      : icon(o.icon),
    h('span', { class: s['menu-title'] }, o.title),
    o.keys === undefined ? null : kbd(o.keys),
  );
}

/** A line between groups of menu items. */
export const menuSeparator = (): HTMLElement => h('hr', { class: s['menu-sep'] });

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

/** `<details>` as a menu: `summary` opens it, a click elsewhere closes it. */
export function menuDetails(summary: HTMLElement, body: HTMLElement): HTMLDetailsElement {
  const details = h('details', { class: s['menu'] }, summary, body);
  const close = (e: Event): void => {
    if (!details.isConnected) {
      document.removeEventListener('pointerdown', close);
      return;
    }
    if (e.target instanceof Node && !details.contains(e.target)) details.open = false;
  };
  document.addEventListener('pointerdown', close);
  return details;
}
