/** Opens a dialog of the UI (`Dialog` of the design system). */
import { render, type ComponentChildren } from '#preact';

/** Draws the dialog and opens it. It is on the page only while it is open. */
export function openModal(view: (close: () => void) => ComponentChildren): void {
  const host = document.createElement('div');
  let dialog: HTMLDialogElement | null = null;
  render(
    view(() => dialog?.close()),
    host,
  );
  document.body.append(host);
  dialog = host.querySelector('dialog');
  dialog?.addEventListener('close', () => {
    render(null, host);
    host.remove();
  });
  dialog?.showModal();
}
