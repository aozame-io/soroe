import { cx, h, type Attrs, type Child } from './dom';
import { icon, type IconRef } from './icons';

import s from './button.module.css';

type Click = (event: Event) => void;

export type ButtonOptions = {
  label: Child;
  icon?: IconRef | undefined;
  /** Says more than the label does; shown as a tooltip. */
  title?: string | undefined;
  onClick?: Click | undefined;
  disabled?: boolean | undefined;
  type?: 'button' | 'submit' | undefined;
  class?: string | undefined;
};

const content = (o: { icon?: IconRef | undefined; label: Child }): Child[] => [
  o.icon === undefined ? null : icon(o.icon, 's'),
  o.label,
];

/** A button with a label: the action of a panel, a dialog or an empty state. */
export function button(o: ButtonOptions): HTMLButtonElement {
  return h(
    'button',
    {
      class: cx(s['btn'], o.class),
      type: o.type ?? 'button',
      title: o.title,
      disabled: o.disabled,
      onClick: o.onClick,
    },
    ...content(o),
  );
}

/** A link that looks like a button. It opens in a new tab: links in the UI lead out of the catalog. */
export function buttonLink(o: {
  label: Child;
  href: string;
  icon?: IconRef | undefined;
  class?: string | undefined;
}): HTMLAnchorElement {
  const attrs: Attrs = {
    class: cx(s['btn'], o.class),
    href: o.href,
    target: '_blank',
    rel: 'noreferrer',
  };
  return h('a', attrs, ...content(o));
}

/** A small icon-only button inside a row or a table. `label` is its accessible name and tooltip. */
export function iconButton(o: {
  icon: IconRef;
  label: string;
  onClick?: Click | undefined;
  disabled?: boolean | undefined;
  class?: string | undefined;
}): HTMLButtonElement {
  return h(
    'button',
    {
      class: cx(s['icon-btn'], o.class),
      type: 'button',
      title: o.label,
      'aria-label': o.label,
      disabled: o.disabled,
      onClick: o.onClick,
    },
    icon(o.icon),
  );
}
