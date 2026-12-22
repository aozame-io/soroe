import { cx, h, type Attrs, type Child } from './dom';
import { icon, type IconRef } from './icons';

import s from './button.module.css';

/** A button with a label: the action of a panel, a dialog or an empty state. An icon goes before the label. */
export const button = (attrs: Attrs, ...content: Child[]): HTMLButtonElement =>
  h('button', { type: 'button', ...attrs, class: cx(s['btn'], attrs['class']) }, ...content);

/** A link that looks like a button. It opens in a new tab: links in the UI lead out of the catalog. */
export const buttonLink = (
  attrs: Attrs & { href: string },
  ...content: Child[]
): HTMLAnchorElement =>
  h(
    'a',
    { target: '_blank', rel: 'noreferrer', ...attrs, class: cx(s['btn'], attrs['class']) },
    ...content,
  );

/** A small icon-only button inside a row or a table. `label` is its accessible name and tooltip. */
export const iconButton = (name: IconRef, label: string, attrs: Attrs = {}): HTMLButtonElement =>
  h(
    'button',
    {
      type: 'button',
      title: label,
      'aria-label': label,
      ...attrs,
      class: cx(s['icon-btn'], attrs['class']),
    },
    icon(name),
  );
