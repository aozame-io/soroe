/** What is said to screen readers after a move. */

export type DragWords = {
  /** In its own list, whose label comes last: `Milk, 2 of 3`. */
  moved: (title: string, place: number, count: number, list: string) => string;
  /** To another list: `Milk, Doing, 2 of 3`. */
  movedTo: (title: string, list: string, place: number, count: number) => string;
  /** Onto a place without an order: `Milk, Bin`. */
  movedOnto: (title: string, place: string) => string;
  /** In place of the title, for more than one: `3 items`. */
  several: (count: number) => string;
};

export const english: DragWords = {
  moved: (title, place, count) => `${title}, ${place} of ${count}`,
  movedTo: (title, list, place, count) => `${title}, ${list}, ${place} of ${count}`,
  movedOnto: (title, place) => `${title}, ${place}`,
  several: (count) => `${count} items`,
};

const regions = new WeakMap<Element, HTMLElement>();

/** Says something from an element that nobody sees. In the dialog around the area, if there is one. */
export function sayOnPage(root: Element): (text: string) => void {
  const around = root.closest('dialog, [popover]') ?? document.body;
  let region = regions.get(around);
  if (region === undefined || !region.isConnected) {
    region = document.createElement('div');
    region.role = 'status';
    Object.assign(region.style, {
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      clipPath: 'inset(50%)',
      whiteSpace: 'nowrap',
    });
    regions.set(around, region);
    around.append(region);
  }
  const to = region;
  return (text) => {
    to.textContent = text;
  };
}
