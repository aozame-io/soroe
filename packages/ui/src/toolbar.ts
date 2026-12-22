/** Toolbar building blocks, also for addons (exported from `@soroe/soroe/manager`). */
import { cx, h, valueOf } from './dom';
import { icon, type IconRef } from './icons';
import { menuBody, menuCheckbox, menuDetails } from './menu';

import s from './toolbar.module.css';

export function toolButton(
  name: IconRef,
  title: string,
  onClick: () => void,
  active = false,
  disabled = false,
): HTMLButtonElement {
  return h(
    'button',
    {
      class: cx(s['tool'], active && s['is-active']),
      type: 'button',
      title,
      'aria-label': title,
      'aria-pressed': String(active),
      disabled,
      onClick,
    },
    icon(name),
  );
}

export const toolSeparator = (): HTMLElement => h('span', { class: s['sep'] });

export type SelectItem = { value: string; title: string };

/** A compact `<select>` for the toolbar. `value` is matched against the items' values. */
export function toolSelect(o: {
  label: string;
  items: readonly SelectItem[];
  value: string | undefined;
  onChange: (value: string) => void;
  prefix?: Node | null;
  disabled?: boolean;
}): HTMLElement {
  return h(
    'label',
    { class: s['select'], title: o.label },
    o.prefix ?? null,
    h(
      'select',
      {
        'aria-label': o.label,
        disabled: o.disabled === true,
        onChange: (e) => {
          o.onChange(valueOf(e));
        },
      },
      o.items.map((it) =>
        h('option', { value: it.value, selected: it.value === o.value }, it.title),
      ),
    ),
  );
}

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
      onClick: (e) => {
        if (o.disabled === true) e.preventDefault();
      },
    },
    icon(o.icon),
  );
  const items = o.items.map((it) =>
    menuCheckbox({
      title: it.title,
      checked: it.checked,
      onChange: (checked) => o.onToggle(it.id, checked),
    }),
  );
  return menuDetails(summary, menuBody({ role: 'group', label: o.label }, items, o.footer ?? null));
}
