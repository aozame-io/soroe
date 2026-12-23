/** Toolbar building blocks, also for addons (exported from `@soroe/soroe/manager`). */
import { cx, h, toggleClass, type Attrs, type Child } from './dom';
import { icon, type IconRef } from './icons';
import { menuBody, menuCheckbox, menuDetails } from './menu';

import s from './toolbar.module.css';

/** A button of a bar, for what `toolButton` has no argument for. Pressed or open, it is highlighted. */
export const tool = (attrs: Attrs, ...content: Child[]): HTMLButtonElement =>
  h('button', { type: 'button', ...attrs, class: cx(s['tool'], attrs['class']) }, ...content);

/** Highlights a tool that has no `aria-pressed`: one that opens a menu, while something in it is on. */
export function setToolActive(el: Element, active: boolean): void {
  toggleClass(el, s['is-active'], active);
  el.toggleAttribute('data-on', active);
}

export function toolButton(
  name: IconRef,
  title: string,
  onClick: () => void,
  pressed = false,
  disabled = false,
): HTMLButtonElement {
  return tool(
    {
      title,
      'aria-label': title,
      'aria-pressed': String(pressed),
      disabled,
      onClick,
    },
    icon(name, 'l'),
  );
}

export const toolSeparator = (): HTMLElement => h('span', { class: s['sep'] });

export type MenuItem = { id: string; title: string; checked: boolean };

/** A toolbar button that opens a list of checkboxes. */
export function toolMenu(o: {
  icon: IconRef;
  label: string;
  items: readonly MenuItem[];
  onToggle: (id: string, checked: boolean) => void;
  footer?: Node | null;
  disabled?: boolean;
}): HTMLElement {
  const active = o.items.some((i) => i.checked);
  const summary = h(
    'summary',
    {
      class: cx(s['tool'], active && s['is-active']),
      title: o.label,
      'aria-label': o.label,
      'aria-disabled': o.disabled === true ? 'true' : null,
      'data-on': active ? '' : null,
      onClick: (e) => {
        if (o.disabled === true) e.preventDefault();
      },
    },
    icon(o.icon, 'l'),
  );
  const items = o.items.map((it) =>
    menuCheckbox({
      title: it.title,
      checked: it.checked,
      onChange: (checked) => o.onToggle(it.id, checked),
    }),
  );
  return menuDetails(
    summary,
    menuBody({ role: 'group', 'aria-label': o.label, class: s['popup'] }, items, o.footer ?? null),
  );
}
