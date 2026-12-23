/** A button of the sidebar with a box that opens below it (./sidebarMenu.tsx, ./tagFilterPanel.tsx). */
import { render, type ComponentChildren } from '#preact';
import { menuAnchor } from '#ui';
import { menuItemForKey } from '#ui/keys';

/** What gets the focus in an open box. */
const FIRST = ':is([role="menu"], [role="dialog"]) :is(button, input, a)';

/**
 * `view` draws the button and the box, open or not. A click elsewhere, Escape and leaving it with Tab
 * close the box. Returns the
 * element for the page, and what draws it again.
 */
export function popup(
  className: string | undefined,
  view: (open: boolean, setOpen: (open: boolean) => void) => ComponentChildren,
): { el: HTMLElement; draw: () => void } {
  const el = menuAnchor({ class: className });
  let open = false;
  const draw = (): void => render(view(open, setOpen), el);
  const setOpen = (next: boolean): void => {
    const hadFocus = el.contains(document.activeElement);
    open = next;
    draw();
    // Into the box, and back to the button before what was picked runs
    if (open) el.querySelector<HTMLElement>(FIRST)?.focus();
    else if (hadFocus) el.querySelector('button')?.focus();
  };
  el.addEventListener('keydown', (e) => {
    if (!open) return;
    const menu = el.querySelector('[role="menu"]');
    const item = menu === null ? undefined : menuItemForKey(menu, e);
    if (e.key === 'Escape') setOpen(false);
    else if (item === undefined) {
      // Tab leaves a menu from its button on
      if (e.key === 'Tab' && menu !== null) setOpen(false);
      return;
    } else {
      item.focus();
    }
    e.preventDefault();
    e.stopPropagation();
  });
  el.addEventListener('focusout', (e) => {
    if (open && e.relatedTarget instanceof Node && !el.contains(e.relatedTarget)) setOpen(false);
  });
  document.addEventListener('pointerdown', (e) => {
    if (open && e.target instanceof Node && !el.contains(e.target)) setOpen(false);
  });
  // A press in the canvas is an event of its document, not of this one: the window loses the focus
  globalThis.addEventListener('blur', () => {
    if (open) setOpen(false);
  });
  draw();
  return { el, draw };
}
