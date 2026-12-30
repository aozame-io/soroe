/**
 * The highlight overlay without a mouse: Tab reaches the highlighted elements that have a menu,
 * Enter or Space opens it, and Escape closes it and gives the focus back.
 */
import type { Box, Point } from './highlightBoxes';

const LABEL_LENGTH = 80;

/** What a screen reader says for the outline: the start tag of the element, as the menu shows it. */
export function boxLabel(element: Element): string {
  const html = element.outerHTML;
  return html.length > LABEL_LENGTH ? `${html.slice(0, LABEL_LENGTH)}…` : html;
}

/** An outline with a menu is a button that Tab reaches; one without a menu is only a picture. */
export function markBox(el: HTMLElement, box: Box): void {
  if (box.menu === undefined) {
    ['tabindex', 'role', 'aria-haspopup', 'aria-label'].forEach((name) => {
      el.removeAttribute(name);
    });
    return;
  }
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.setAttribute('aria-haspopup', 'dialog');
  el.setAttribute('aria-label', boxLabel(box.element));
}

/** Where the menu opens for a box that was chosen with the keyboard: under its middle. */
export function pointUnder(box: Box): Point {
  const { left, width, bottom } = box.element.getBoundingClientRect();
  return { x: left + width / 2 + window.scrollX, y: bottom + window.scrollY };
}

/** Runs `draw`, which builds the menu anew, and keeps the focus on the button at the same place. */
export function keepMenuFocus(menu: HTMLElement, draw: () => void): void {
  const buttons = (): HTMLElement[] => [...menu.querySelectorAll('button')];
  const active = document.activeElement;
  const inside = menu.contains(active);
  const at = active instanceof HTMLElement ? buttons().indexOf(active) : -1;
  draw();
  if (!inside || menu.style.display === 'none') return;
  const now = buttons();
  (now[Math.min(Math.max(at, 0), now.length - 1)] ?? menu).focus();
}
