import { checkedOf, cx, h, type Child } from './dom';
import { icon } from './icons';
import { kbd } from './kbd';

import s from './menu.module.css';

/**
 * The box of a popup menu. Whoever opens it places it and sets `hidden`. A box of checkboxes
 * (`menuCheckbox`) is a labelled `group`: a `menu` may only hold menu items.
 */
export function menuBody(
  o: { role?: 'menu' | 'group'; label?: string | undefined; class?: string | undefined } = {},
  ...children: Child[]
): HTMLElement {
  return h(
    'div',
    { class: cx(s['menu-body'], o.class), role: o.role ?? 'menu', 'aria-label': o.label },
    ...children,
  );
}

/** One action of a menu. With `checked` it is a toggle and shows a check mark. */
export function menuItem(o: {
  title: string;
  onClick: () => void;
  checked?: boolean | undefined;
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
    h('span', { class: s['menu-check'] }, o.checked === true ? icon('check', 's') : null),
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
