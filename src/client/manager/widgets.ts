/** Toolbar building blocks shared by the built-in tools and addons (exported from `@soroe/soroe/manager`). */
import { h, icon, valueOf, type IconName } from './dom';

type IconRef = IconName | { svg: string };

export function toolButton(
  name: IconRef,
  title: string,
  onClick: () => void,
  active = false,
  disabled = false,
): HTMLElement {
  return h(
    'button',
    {
      class: `soroe-tool ${active ? 'is-active' : ''}`,
      title,
      'aria-label': title,
      'aria-pressed': String(active),
      disabled,
      onClick,
    },
    icon(name),
  );
}

export const toolSeparator = (): HTMLElement => h('span', { class: 'soroe-sep' });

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
    { class: 'soroe-select', title: o.label },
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

/** A toolbar button that opens a list of checkboxes (`<details>`; closes on outside click). */
export function toolMenu(o: {
  icon: IconRef;
  label: string;
  items: readonly MenuItem[];
  onToggle: (id: string, checked: boolean) => void;
  footer?: Node | null;
  disabled?: boolean;
}): HTMLElement {
  const active = o.items.some((i) => i.checked);
  const details = h(
    'details',
    { class: 'soroe-menu' },
    h(
      'summary',
      {
        class: `soroe-tool ${active ? 'is-active' : ''}`,
        title: o.label,
        'aria-label': o.label,
        'aria-disabled': o.disabled === true ? 'true' : null,
        onClick: (e) => {
          if (o.disabled === true) e.preventDefault();
        },
      },
      icon(o.icon),
    ),
    h(
      'div',
      { class: 'soroe-menu-body', role: 'menu' },
      o.items.map((it) =>
        h(
          'label',
          { class: 'soroe-menu-item' },
          h('input', {
            type: 'checkbox',
            checked: it.checked,
            onChange: (e) => {
              o.onToggle(it.id, e.target instanceof HTMLInputElement && e.target.checked);
            },
          }),
          it.title,
        ),
      ),
      o.footer ?? null,
    ),
  );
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
