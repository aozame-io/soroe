/** Links to a place on the same page (`#id`): the page scrolls there, and the focus goes along. */

/** How to scroll: at once for those who asked their system for less motion. */
export const scrollMotion = (): ScrollBehavior =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

/** Without the focus, the next Tab would go on from the link, and a screen reader would say nothing. */
export function jumpTo(target: Element | null): void {
  if (target === null) return;
  target.scrollIntoView({ behavior: scrollMotion(), block: 'start' });
  if (!(target instanceof HTMLElement)) return;
  if (target.tabIndex < 0) target.tabIndex = -1;
  target.focus({ preventScroll: true });
}
