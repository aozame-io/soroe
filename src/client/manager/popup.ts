/** A button of the sidebar with a box that opens below it (./sidebarMenu.tsx, ./tagFilterPanel.tsx). */
import { render, type ComponentChildren } from '#preact';
import { menuAnchor } from '#ui';

/**
 * `view` draws the button and the box, open or not. A click elsewhere closes the box. Returns the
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
    open = next;
    draw();
  };
  document.addEventListener('pointerdown', (e) => {
    if (open && e.target instanceof Node && !el.contains(e.target)) setOpen(false);
  });
  draw();
  return { el, draw };
}
