/** Where on the page a story is drawn: for its screenshots, and for the page that embeds it. */

/** Soroe's own elements in <body>: a docs page, the error display, highlights. */
const OWN = new Set(['docs-root', 'error-display', 'storybook-highlights-root']);

/** What the story put next to its root: dialogs, menus and toasts rendered into <body> (portals). */
export const besideRoot = (root: Element): Element[] =>
  [...document.body.children].filter((el) => el !== root && !OWN.has(el.id));

/** Boxes of `el` and what is in it. Text only for screen readers (cut to 1px) takes no room. */
export function boxesIn(el: Element): DOMRect[] {
  const box = el.getBoundingClientRect();
  if (box.width === 1 && box.height === 1) return [];
  return [box, ...[...el.children].flatMap((child) => boxesIn(child))];
}

/** Whether a box can be seen by scrolling: not one moved out over the left or top edge. */
export const reachable = (r: DOMRect): boolean =>
  r.width > 0 &&
  r.height > 0 &&
  r.right + globalThis.scrollX > 0 &&
  r.bottom + globalThis.scrollY > 0;

/** The box around all of them. */
export const around = (rects: DOMRect[]) => ({
  left: Math.min(...rects.map((r) => r.left)),
  top: Math.min(...rects.map((r) => r.top)),
  right: Math.max(...rects.map((r) => r.right)),
  bottom: Math.max(...rects.map((r) => r.bottom)),
});
