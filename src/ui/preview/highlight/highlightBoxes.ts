/** Pure parts of the highlight overlay: options, which highlight wins an element, box geometry. */
import type {
  ClickEventDetails,
  HighlightMenuItem,
  HighlightOptions,
  HIGHLIGHT,
  REMOVE_HIGHLIGHT,
  RESET_HIGHLIGHT,
  SCROLL_INTO_VIEW,
} from '../../../highlightApi';

/** What came on the channel, for the highlights to take when they are read. */
export type HighlightEvent = {
  event:
    | typeof HIGHLIGHT
    | typeof REMOVE_HIGHLIGHT
    | typeof RESET_HIGHLIGHT
    | typeof SCROLL_INTO_VIEW;
  args: unknown[];
};

export type Highlight = {
  id: string;
  priority: number;
  selectors: string[];
  styles: Record<string, string>;
  hoverStyles: Record<string, string>;
  focusStyles: Record<string, string>;
  keyframes: string | undefined;
  menu: HighlightMenuItem[][] | undefined;
};

export type Box = Highlight & {
  element: Element;
  fixed: boolean;
  top: number;
  left: number;
  width: number;
  height: number;
};

export type Point = { x: number; y: number };

/** Page coordinates of a mouse event (`pageX` is the same, but not every DOM implements it). */
export const pagePoint = (e: MouseEvent): Point => ({
  x: e.clientX + window.scrollX,
  y: e.clientY + window.scrollY,
});

/** Hit areas are at least this big, so tiny elements can still be clicked (as in Storybook). */
const MIN_TOUCH_AREA_SIZE = 28;
export const MAX_Z_INDEX = 2_147_483_647;
const DEFAULT_STYLES = { outline: '2px dashed #029cfd' };

function stringRecord(value: unknown): Record<string, string> {
  if (typeof value !== 'object' || value === null) return {};
  return Object.fromEntries(
    Object.entries(value).filter((e): e is [string, string] => typeof e[1] === 'string'),
  );
}

function menuOf(menu: HighlightOptions['menu']): HighlightMenuItem[][] | undefined {
  if (!Array.isArray(menu)) return undefined;
  const groups: HighlightMenuItem[][] = [];
  const loose: HighlightMenuItem[] = [];
  menu.forEach((item: HighlightMenuItem | HighlightMenuItem[]) => {
    if (Array.isArray(item)) groups.push(item);
    else loose.push(item);
  });
  return loose.length > 0 ? [...groups, loose] : groups;
}

/** Fills in Storybook's defaults; `undefined` when the payload has no usable `id`. */
export function normalizeOptions(options: unknown): Highlight | undefined {
  if (typeof options !== 'object' || options === null) return undefined;
  const o: Partial<Record<keyof HighlightOptions, unknown>> = options;
  if (typeof o.id !== 'string' || o.id === '') return undefined;
  const selectors = Array.isArray(o.selectors)
    ? o.selectors.filter((s): s is string => typeof s === 'string')
    : [];
  return {
    id: o.id,
    priority: typeof o.priority === 'number' ? o.priority : 0,
    selectors,
    styles: o.styles === undefined ? DEFAULT_STYLES : stringRecord(o.styles),
    hoverStyles: stringRecord(o.hoverStyles),
    focusStyles: stringRecord(o.focusStyles),
    keyframes: typeof o.keyframes === 'string' ? o.keyframes : undefined,
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 中身の形は Storybook と同じく送る側の約束
    menu: menuOf(o.menu as HighlightOptions['menu']),
  };
}

function query(root: ParentNode, selector: string): Element[] {
  try {
    return [...root.querySelectorAll(selector)];
  } catch {
    console.warn(`[soroe] highlight: invalid selector ${selector}`);
    return [];
  }
}

/**
 * Elements to outline, each with the highlight that wins it (higher priority, later on ties).
 * Matches anywhere in the page (portals), but never the catalog's own elements.
 */
export function mapElements(
  highlights: Iterable<Highlight>,
  doc: Document = document,
): Map<Element, Highlight> {
  const own = '[id^="storybook-"], [id^="storybook-"] *, [class^="soroe-"], [class^="soroe-"] *';
  const root = doc.querySelector('#storybook-root');
  const map = new Map<Element, Highlight>();
  [...highlights].forEach((highlight) => {
    highlight.selectors.forEach((selector) => {
      const found = [
        ...query(doc, `:is(${selector}):not(${own})`),
        ...(root === null ? [] : query(root, selector)),
      ];
      found.forEach((element) => {
        const existing = map.get(element);
        if (existing === undefined || existing.priority <= highlight.priority) {
          const selectors = [...new Set([...(existing?.selectors ?? []), selector])];
          map.set(element, { ...highlight, selectors });
        }
      });
    });
  });
  return map;
}

/** Page coordinates of each element; bigger boxes first so smaller ones sit on top. */
export function mapBoxes(elements: Map<Element, Highlight>): Box[] {
  const boxes: Box[] = [];
  elements.forEach((highlight, element) => {
    const { top, left, width, height } = element.getBoundingClientRect();
    const fixed = getComputedStyle(element).position === 'fixed';
    boxes.push({
      ...highlight,
      element,
      fixed,
      top: fixed ? top : top + window.scrollY,
      left: fixed ? left : left + window.scrollX,
      width,
      height,
    });
  });
  return boxes.toSorted((x, y) => y.width * y.height - x.width * x.height);
}

/** Whether a page point falls on the box (or its minimum touch area). */
export function isTargeted(box: Box, point: Point): boolean {
  const x = box.fixed ? point.x - window.scrollX : point.x;
  const y = box.fixed ? point.y - window.scrollY : point.y;
  const padX = Math.max(0, (MIN_TOUCH_AREA_SIZE - box.width) / 2);
  const padY = Math.max(0, (MIN_TOUCH_AREA_SIZE - box.height) / 2);
  return (
    x >= box.left - padX &&
    x <= box.left + box.width + padX &&
    y >= box.top - padY &&
    y <= box.top + box.height + padY
  );
}

/** Menu groups that apply to the box (items without `selectors` apply to all). */
export function menuFor(box: Box): HighlightMenuItem[][] {
  return (box.menu ?? [])
    .map((group) =>
      group.filter(
        (item) =>
          item.selectors === undefined || item.selectors.some((s) => box.selectors.includes(s)),
      ),
    )
    .filter((group) => group.length > 0);
}

export function eventDetails(box: Box): ClickEventDetails {
  return {
    top: box.top,
    left: box.left,
    width: box.width,
    height: box.height,
    selectors: box.selectors,
    element: { localName: box.element.localName, tagName: box.element.tagName },
  };
}

/** `outlineWidth` → `outline-width`, so styles can be set with `setProperty`. */
export function cssName(property: string): string {
  return property.startsWith('--')
    ? property
    : property.replaceAll(/[A-Z]/gu, (c) => `-${c.toLowerCase()}`);
}
