/** What happy-dom lacks for the guides: popovers, sizes, and scrolling. */
import { beforeAll, beforeEach } from 'bun:test';

/** What is shown as a popover now. */
export const shown = new Set<Element>();
/** What the page was scrolled to. */
export const scrolledTo: Element[] = [];

/** happy-dom knows no `:modal`: a dialog that is open is modal here. */
const known = (selector: string): string => selector.replace('dialog:modal', 'dialog[open]');

/** Everything on the page is 100 by 20, at the place its `data-at` says: `left,top`. `hidden` takes no room. */
function boxOf(this: HTMLElement): DOMRect {
  const isHidden = this.closest('[hidden]') !== null;
  const [left = 0, top = 0] = (this.dataset['at'] ?? '0,0').split(',').map(Number);
  return new DOMRect(left, top, isHidden ? 0 : 100, isHidden ? 0 : 20);
}

/** The method of happy-dom that a stand-in goes on to. */
function own(of: object, name: string): (this: unknown, ...args: unknown[]) => unknown {
  const method: unknown = Reflect.get(of, name);
  if (typeof method !== 'function') throw new Error(`no ${name}`);
  return function call(this: unknown, ...args) {
    return Reflect.apply(method, this, args) as unknown;
  };
}

export function setupGuides(): void {
  beforeAll(() => {
    const matches = own(Element.prototype, 'matches');
    const closest = own(Element.prototype, 'closest');
    const querySelectorAll = own(document, 'querySelectorAll');
    Object.defineProperty(document.documentElement, 'clientWidth', { value: innerWidth });
    Object.assign(document, {
      querySelectorAll: (selector: string): unknown =>
        querySelectorAll.call(document, known(selector)),
    });
    Object.assign(Element.prototype, {
      matches(this: Element, selector: string): unknown {
        if (selector === ':popover-open') return shown.has(this);
        return matches.call(this, selector);
      },
      closest(this: Element, selector: string): unknown {
        return closest.call(this, known(selector));
      },
      getBoundingClientRect: boxOf,
      scrollIntoView(this: Element) {
        scrolledTo.push(this);
      },
    });
    Object.assign(HTMLElement.prototype, {
      showPopover(this: HTMLElement) {
        shown.add(this);
      },
      hidePopover(this: HTMLElement) {
        shown.delete(this);
      },
    });
  });
  beforeEach(() => {
    shown.clear();
    scrolledTo.length = 0;
  });
}
