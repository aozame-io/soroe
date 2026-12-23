/**
 * Draw addon on a page without a canvas (the changed stories, the settings): the toolbar is hidden there,
 * so a button in the corner of the page opens the drawing tools.
 */
import s from './bar.module.css';

export type PageButton = { show: (shown: boolean) => void };

/** `create` makes the button anew each time, with the words of the language that is chosen then. */
export function pageDrawButton(page: HTMLElement, create: () => HTMLElement): PageButton {
  let el: HTMLElement | undefined;
  return {
    show(shown) {
      if (!shown) {
        el?.remove();
        el = undefined;
        return;
      }
      if (el === undefined) {
        el = document.createElement('div');
        el.className = s['corner'] ?? '';
        el.append(create());
      }
      const { right, bottom } = page.getBoundingClientRect();
      el.style.right = `${String(innerWidth - right)}px`;
      el.style.bottom = `${String(innerHeight - bottom)}px`;
      if (!el.isConnected) page.parentElement?.append(el);
    },
  };
}

/** Tells when the page is shown, hidden, shows something else or gets another size. */
export function onResize(page: HTMLElement, tell: () => void): void {
  new ResizeObserver(tell).observe(page);
  new MutationObserver(tell).observe(page, { childList: true });
}
