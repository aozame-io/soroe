/** Toolbar building blocks, also for addons (exported from `@soroe/soroe/manager`). */
import { cx, h, toggleClass, valueOf, type Attrs, type Child } from './dom';
import { icon, type IconRef } from './icons';
import { menuBody, menuCheckbox, menuDetails } from './menu';

import s from './toolbar.module.css';

/** A button of a bar, for what `toolButton` has no argument for. Pressed or open, it is highlighted. */
export const tool = (attrs: Attrs, ...content: Child[]): HTMLButtonElement =>
  h('button', { type: 'button', ...attrs, class: cx(s['tool'], attrs['class']) }, ...content);

/** Highlights a tool that has no `aria-pressed`: one that opens a menu, while something in it is on. */
export const setToolActive = (el: Element, active: boolean): void =>
  toggleClass(el, s['is-active'], active);

export function toolButton(
  name: IconRef,
  title: string,
  onClick: () => void,
  active = false,
  disabled = false,
): HTMLButtonElement {
  return tool(
    {
      title,
      'aria-label': title,
      'aria-pressed': String(active),
      disabled,
      onClick,
    },
    icon(name, 'l'),
  );
}

export const toolSeparator = (): HTMLElement => h('span', { class: s['sep'] });

export type SelectItem = { value: string; title: string };

/** The box around a `<select>` of the toolbar, for one that `toolSelect` has no argument for. */
export const toolField = (title: string, ...children: Child[]): HTMLElement =>
  h('label', { class: s['select'], title }, ...children);

/** A compact `<select>` for the toolbar. `value` is matched against the items' values. */
export function toolSelect(o: {
  label: string;
  items: readonly SelectItem[];
  value: string | undefined;
  onChange: (value: string) => void;
  prefix?: Node | null;
  disabled?: boolean;
}): HTMLElement {
  return toolField(
    o.label,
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
