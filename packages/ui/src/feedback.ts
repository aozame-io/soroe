import { cx, h, type Child } from './dom';

import s from './feedback.module.css';

/** Where there is nothing to show: what would be here, and how to get it. */
export const empty = (...children: Child[]): HTMLElement =>
  h('div', { class: s['empty'] }, ...children);

/** Text that only supports the text next to it. */
export const muted = (...children: Child[]): HTMLElement =>
  h('span', { class: s['muted'] }, ...children);

/** What went wrong, in full. With `alert` a screen reader reads it when it appears. */
export function errorBox(
  message: Child,
  o: { alert?: boolean; hidden?: boolean; class?: string | undefined } = {},
): HTMLPreElement {
  return h(
    'pre',
    { class: cx(s['error'], o.class), role: o.alert === true ? 'alert' : null, hidden: o.hidden },
    message,
  );
}
