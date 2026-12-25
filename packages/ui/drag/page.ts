/** Reads the lists, the items and the places of an area from the page. */
import { restingBox, type Point } from './boxes';
import type { DragPlace } from './move';
import { AREA, HANDLE, ITEM, LIST, PLACE } from './names';

export const attribute = (el: Element | null | undefined, name: string): string =>
  el?.getAttribute(`data-${name}`) ?? '';

/** The elements that match and belong to this area, not to one inside of it. */
export const allIn = (root: HTMLElement, selector: string): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(selector)].filter((el) => el.closest(AREA) === root);

export const listsIn = (root: HTMLElement): HTMLElement[] => [
  ...(root.matches(LIST) ? [root] : []),
  ...allIn(root, LIST),
];
export const listOf = (item: Element): HTMLElement | null =>
  item.parentElement?.closest<HTMLElement>(LIST) ?? null;
export const itemsOf = (list: Element): HTMLElement[] =>
  [...list.querySelectorAll<HTMLElement>(ITEM)].filter((item) => listOf(item) === list);
export const itemWith = (root: HTMLElement, id: string): HTMLElement | undefined =>
  allIn(root, ITEM).find((item) => attribute(item, 'drag-item') === id);
/** The items with these ids. In one go: to look for each by itself takes too long with a thousand. */
export function itemsWith(root: HTMLElement, ids: readonly string[]): HTMLElement[] {
  const known = new Map(allIn(root, ITEM).map((item) => [attribute(item, 'drag-item'), item]));
  return ids.flatMap((id) => known.get(id) ?? []);
}
/**
 * The ids of the selected items that can move, in their order on the page. One that is in another of
 * them is left out: it goes along in that one.
 */
export function selectedIn(root: HTMLElement, selected: ReadonlySet<string>): string[] {
  const taken = new Set<Element>();
  allIn(root, ITEM).forEach((item) => {
    if (item.dataset['dragLocked'] !== undefined) return;
    if (!selected.has(attribute(item, 'drag-item'))) return;
    let around = item.parentElement?.closest(ITEM) ?? null;
    // oxlint-disable-next-line no-restricted-syntax -- walks outward from item to item
    while (around !== null && !taken.has(around))
      around = around.parentElement?.closest(ITEM) ?? null;
    if (around === null) taken.add(item);
  });
  return [...taken].map((item) => attribute(item, 'drag-item'));
}
export const handleOf = (item: Element): HTMLElement | undefined =>
  [...item.querySelectorAll<HTMLElement>(HANDLE)].find((handle) => handle.closest(ITEM) === item);

/** The page, or the shadow tree that the area is in: only it knows the focus and what a point is over. */
export const scopeOf = (root: Element): Document | ShadowRoot => {
  const scope = root.getRootNode();
  return scope instanceof ShadowRoot ? scope : document;
};

export const isRtl = (el: Element): boolean => getComputedStyle(el).direction === 'rtl';

/** What the items of a list stand in: the list, or a box in it. `items` for who has them already. */
export const boxOf = (list: Element, items = itemsOf(list)): Element =>
  items.find((item) => item.dataset['dragging'] === undefined)?.parentElement ?? list;

/** Whether the items stand beside each other, as the CSS says: also with one item, or none. */
export function isInRows(list: Element, items?: HTMLElement[]): boolean {
  const { display, flexDirection, gridTemplateColumns } = getComputedStyle(boxOf(list, items));
  if (display.endsWith('flex')) return !flexDirection.startsWith('column');
  if (display.endsWith('grid')) return gridTemplateColumns.trim().split(/\s+/u).length > 1;
  return display === 'table-row';
}
export const isGrid = (list: Element): boolean =>
  getComputedStyle(boxOf(list)).display.endsWith('grid');
/**
 * The list that a point beside all of them belongs to. A list goes on in its own direction: below a
 * short column is that column, and not the long one next to it.
 */
export function nearestOf(
  lists: readonly HTMLElement[],
  { x, y }: Point,
  itemsIn: (list: HTMLElement) => HTMLElement[],
): HTMLElement | undefined {
  let nearest: { list: HTMLElement; aside: number; along: number } | undefined;
  lists.forEach((list) => {
    const { left, right, top, bottom } = list.getBoundingClientRect();
    const [across, down] = [Math.max(left - x, x - right, 0), Math.max(top - y, y - bottom, 0)];
    const [aside, along] = isInRows(list, itemsIn(list)) ? [down, across] : [across, down];
    if (
      nearest === undefined ||
      aside < nearest.aside ||
      (aside === nearest.aside && along < nearest.along)
    )
      nearest = { list, aside, along };
  });
  return nearest?.list;
}
/** The parts of a table cannot leave it, nor make room. */
export const isInTable = (list: Element): boolean =>
  getComputedStyle(boxOf(list)).display.startsWith('table');

/** What someone presses for itself, and does not drag its item by. */
const PRESSED =
  'a, button, input, select, summary, textarea, label, [contenteditable], [role="button"]';

/** What can be pressed in an item, in its order. */
export const pressedIn = (item: Element): HTMLElement[] => [
  ...item.querySelectorAll<HTMLElement>(PRESSED),
];

export type Taken = { item: HTMLElement; byHandle: boolean };

/** The item that a press on `target` takes: by its handle, or by itself where it has none. */
export function takenAt(root: HTMLElement, target: EventTarget | null): Taken | undefined {
  if (!(target instanceof Element) || target.closest(AREA) !== root) return undefined;
  const handle = target.closest(HANDLE);
  const item = (handle ?? target).closest<HTMLElement>(ITEM);
  if (item === null || item.dataset['dragLocked'] !== undefined) return undefined;
  if (handle !== null) return { item, byHandle: true };
  const pressed = target.closest(PRESSED);
  const isPressed = pressed !== null && pressed !== item && item.contains(pressed);
  return isPressed || handleOf(item) !== undefined ? undefined : { item, byHandle: false };
}

export function titleOf(item: Element): string {
  const own = attribute(item, 'drag-title') || attribute(handleOf(item), 'drag-title');
  return own || item.textContent.trim();
}
export const labelOf = (el: Element): string =>
  attribute(el, 'drag-label') || (el.getAttribute('aria-label') ?? '');

/** Where an item is, among those that stay when `ids` move. */
export function placeOf(item: HTMLElement, ids: readonly string[]): DragPlace | undefined {
  const list = listOf(item);
  if (list === null) return undefined;
  const items = itemsOf(list);
  const before = items.slice(0, items.indexOf(item));
  const taken = new Set(ids);
  const staying = before.filter((one) => !taken.has(attribute(one, 'drag-item')));
  return { list: attribute(list, 'drag-list'), index: staying.length };
}

/** Whether a point is in the middle half of a place in an item: nearer its edges, it is beside it. */
export function isInMiddle(place: Element, { y }: Point): boolean {
  const { top, bottom } = restingBox(place);
  const edge = (bottom - top) / 4;
  return y >= top + edge && y <= bottom - edge;
}
export const isInItem = (place: Element): boolean => {
  const item = place.closest(ITEM);
  return item !== null && listOf(item) !== null;
};
export const isPlace = (el: Element): boolean => el.matches(PLACE);
export const isList = (el: Element): boolean => el.matches(LIST);
