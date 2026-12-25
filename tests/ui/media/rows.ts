/** A layout for rows that scroll sideways: happy-dom lays nothing out, so each child of a row is 100 wide here. */
import { beforeEach } from 'bun:test';

import { one } from '../../stage';

const WIDE = 100;
/** How far each row was scrolled. happy-dom lays nothing out, so the rows get a layout here: each child is 100 wide. */
export const scrolled = new Map<Element, number>();
/** What the device says about motion. */
export const motion = { less: false };

/** Call it once in a test file, after `setupDom()`. */
export function setupRows(): void {
  beforeEach(() => {
    scrolled.clear();
    motion.less = false;
    HTMLElement.prototype.getBoundingClientRect = function rect(this: HTMLElement) {
      const row = this.parentElement;
      const at = row === null ? 0 : [...row.children].indexOf(this);
      const left = row !== null && scrolled.has(row) ? at * WIDE - (scrolled.get(row) ?? 0) : 0;
      return new DOMRect(left, 0, WIDE, WIDE);
    };
    HTMLElement.prototype.scrollBy = function scrollBy(
      this: HTMLElement,
      to?: ScrollToOptions | number,
    ) {
      const left = typeof to === 'object' ? (to.left ?? 0) : 0;
      scrolled.set(this, (scrolled.get(this) ?? 0) + left);
      this.dispatchEvent(new Event('scroll'));
    };
    globalThis.matchMedia = ((query: string) => ({
      matches: motion.less,
      media: query,
    })) as typeof matchMedia;
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });
}

/** Gives the row that matches its layout, and returns it. */
export function laidOut(selector: string): HTMLElement {
  const row = one(selector);
  scrolled.set(row, 0);
  return row;
}
