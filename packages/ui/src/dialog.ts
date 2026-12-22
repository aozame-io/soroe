import { cx, h, type Child } from './dom';

import s from './dialog.module.css';

/**
 * A modal dialog. It is on the page only while it is open: `openDialog` adds it, and closing it
 * (Escape, or `dialog.close()`) removes it again.
 */
export function dialog(
  o: { title: string; description?: Child; wide?: boolean; id?: string },
  ...children: Child[]
): HTMLDialogElement {
  const el = h(
    'dialog',
    {
      class: cx(s['dialog'], o.wide === true && s['is-wide']),
      id: o.id,
      'aria-label': o.title,
      onClose: () => el.remove(),
    },
    h('h2', null, o.title),
    o.description === undefined ? null : h('p', null, o.description),
    ...children,
  );
  return el;
}

export function openDialog(el: HTMLDialogElement): void {
  document.body.append(el);
  el.showModal();
}

/** The buttons at the end of a dialog: the one that goes on is last. */
export const dialogActions = (...buttons: Child[]): HTMLElement =>
  h('div', { class: s['dialog-actions'] }, ...buttons);
