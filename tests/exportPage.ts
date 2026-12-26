/**
 * A page for the tests of the export addon (happy-dom): happy-dom lays nothing out and paints nothing, so
 * the tests say where each element is and how it looks, as a browser would report it.
 *
 * - `place(el, [x, y, w, h])` is the element's box; `look(el, {...})` its computed style.
 * - Letters are 10 wide and 13 high (10 above the baseline), one after the other from the left top corner
 *   of their parent's box. A line feed starts a new line 20 below; a tab is white space the page collapsed.
 * - Colors are read as a canvas reads them: `#rrggbb`, or `rgba(r, g, b, a)` when see-through.
 */
import { beforeAll } from 'bun:test';

import { setupDom } from './dom';

setupDom('<div id="storybook-root"></div><div id="docs-root" hidden></div>');

type Look = Record<string, string>;

const DEFAULTS: Look = {
  display: 'block',
  visibility: 'visible',
  opacity: '1',
  position: 'static',
  zIndex: 'auto',
  transform: 'none',
  overflowX: 'visible',
  overflow: 'visible',
  contentVisibility: 'visible',
  backgroundColor: 'rgba(0, 0, 0, 0)',
  backgroundImage: 'none',
  backgroundSize: 'auto',
  boxShadow: 'none',
  outlineStyle: 'none',
  outlineWidth: '0px',
  outlineColor: 'rgb(0, 0, 0)',
  outlineOffset: '0px',
  writingMode: 'horizontal-tb',
  whiteSpace: 'normal',
  color: 'rgb(0, 0, 0)',
  webkitTextFillColor: '',
  fontFamily: 'Inter, sans-serif',
  fontSize: '16px',
  fontWeight: '400',
  fontStyle: 'normal',
  letterSpacing: 'normal',
  lineHeight: '20px',
  textDecorationLine: 'none',
  textTransform: 'none',
  textShadow: 'none',
  listStyleType: 'disc',
  listStylePosition: 'outside',
  objectFit: 'fill',
  accentColor: 'auto',
  appearance: 'auto',
  content: 'none',
  fill: 'rgb(0, 0, 0)',
  stroke: 'none',
};
['Top', 'Right', 'Bottom', 'Left'].forEach((side) => {
  DEFAULTS[`border${side}Width`] = '0px';
  DEFAULTS[`border${side}Style`] = 'none';
  DEFAULTS[`border${side}Color`] = 'rgb(0, 0, 0)';
  DEFAULTS[`padding${side}`] = '0px';
});
['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].forEach((corner) => {
  DEFAULTS[`border${corner}Radius`] = '0px';
});

const looks = new WeakMap<Element, Record<string, Look>>();

const camel = (name: string): string =>
  name.replaceAll(/-(?<c>[a-z])/gu, (_, c: string) => c.toUpperCase());
const kebab = (name: string): string => name.replaceAll(/[A-Z]/gu, (c) => `-${c.toLowerCase()}`);

/** The computed style of `el`, or of its `::before` / `::after` / `::placeholder`. */
export function look(el: Element, style: Look, pseudo = ''): void {
  looks.set(el, { ...looks.get(el), [pseudo]: { ...looks.get(el)?.[pseudo], ...style } });
}

function computed(el: Element, pseudo?: string | null): CSSStyleDeclaration {
  const own = looks.get(el)?.[pseudo ?? ''] ?? {};
  const all: Look = { ...DEFAULTS, ...own };
  const style = {
    ...all,
    getPropertyValue: (name: string) => all[camel(name)] ?? '',
    *[Symbol.iterator]() {
      yield* Object.keys(own).map(kebab);
    },
  };
  return style as unknown as CSSStyleDeclaration;
}

const boxes = new WeakMap<Element, [number, number, number, number]>();
/** happy-dom hands out a <select> as two objects (one wraps the other), so its box is found by its id, too. */
const boxesById = new Map<string, [number, number, number, number]>();

export function place<T extends Element>(el: T, box: [number, number, number, number]): T {
  boxes.set(el, box);
  if (el.id !== '') boxesById.set(el.id, box);
  return el;
}

/** The page itself has a size, as every page with something on it; an element that was not placed has none. */
const unplaced = (el: Element | null): [number, number, number, number] =>
  el === document.documentElement ? [0, 0, 800, 600] : [0, 0, 0, 0];

const rectOf = (el: Element | null): DOMRect => {
  const placed = el === null ? undefined : (boxes.get(el) ?? boxesById.get(el.id));
  const [x, y, w, h] = placed ?? unplaced(el);
  return { x, y, left: x, top: y, right: x + w, bottom: y + h, width: w, height: h } as DOMRect;
};

/** A range of one text node, whose letters stand where the top of this file says. */
function range(): Range {
  let node: Text | undefined;
  let from = 0;
  const letter = {
    setStart: (to: Text, at: number) => {
      node = to;
      from = at;
    },
    setEnd: () => undefined,
    getClientRects: () => {
      const text = node?.data ?? '';
      const ch = text[from];
      if (ch === '\t') return [];
      const before = text.slice(0, from);
      const row = before.replaceAll(/[^\n]/gu, '').length;
      const col = before.slice(before.lastIndexOf('\n') + 1).replaceAll('\t', '').length;
      const { left, top } = rectOf(node?.parentElement ?? null);
      const x = left + col * 10;
      const y = top + row * 20;
      const width = ch === '\n' ? 0 : 10;
      return [{ left: x, right: x + width, top: y, bottom: y + 13, width, height: 13 }];
    },
  };
  return letter as unknown as Range;
}

const hex = (parts: number[]): string =>
  `#${parts.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** A canvas's `fillStyle` reads a color back in one of two forms; one it does not know leaves it as it was. */
function canvasColor(value: string, was: string): string {
  if (/^#[\da-f]{6}$/u.test(value)) return value;
  if (/^#[\da-f]{3}$/u.test(value)) return value.replaceAll(/[\da-f]/gu, (c) => c + c);
  const list = /^rgba?\((?<list>[^)]+)\)$/u.exec(value)?.groups?.['list'];
  if (list === undefined) return was;
  const [r = 0, g = 0, b = 0, a = 1] = list.split(/[\s,/]+/u).map(Number);
  return a === 1 ? hex([r, g, b]) : `rgba(${String(r)}, ${String(g)}, ${String(b)}, ${String(a)})`;
}

/** Set to a list of types to be a browser that writes only those; it writes a PNG for any other. */
export const writes: { types?: string[] } = {};
const canWrite = (type: string): string =>
  writes.types === undefined || writes.types.includes(type) ? type : 'image/png';

/** What was drawn into canvases, for the tests of the pictures. */
export const drawn: unknown[][] = [];

function context(): unknown {
  let color = '#000000';
  return {
    font: '',
    get fillStyle() {
      return color;
    },
    set fillStyle(value: string) {
      color = canvasColor(value, color);
    },
    measureText: () => ({ fontBoundingBoxAscent: 10, fontBoundingBoxDescent: 3 }),
    fillRect: (...args: unknown[]) => drawn.push(['fillRect', color, ...args]),
    drawImage: (_image: unknown, ...args: unknown[]) => drawn.push(['drawImage', ...args]),
  };
}

beforeAll(() => {
  Object.assign(globalThis, { getComputedStyle: computed });
  Element.prototype.getBoundingClientRect = function getBoundingClientRect(this: Element) {
    return rectOf(this);
  };
  document.createRange = range;
  Object.assign(HTMLCanvasElement.prototype, {
    getContext: context,
    toDataURL: () => 'data:image/png;base64,AAAA',
    toBlob(this: HTMLCanvasElement, done: (blob: Blob | null) => void, type: string) {
      done(new Blob([`${String(this.width)}x${String(this.height)}`], { type: canWrite(type) }));
    },
  });
});

export const root = (): HTMLElement => {
  const el = document.querySelector<HTMLElement>('#storybook-root');
  if (el === null) throw new Error('no root');
  return el;
};

/** Puts `html` into the story's root and gives back the elements with the ids `ids`, by their id. */
export function page<const K extends string>(html: string, ...ids: K[]): Record<K, HTMLElement> {
  boxesById.clear();
  root().innerHTML = html;
  const found = {} as Record<K, HTMLElement>;
  ids.forEach((id) => {
    found[id] = find(root(), `#${id}`);
  });
  return found;
}

/** The first element below `from` that matches, which has to be there. */
export function find(from: ParentNode, selector: string): HTMLElement {
  const el = from.querySelector<HTMLElement>(selector);
  if (el === null) throw new Error(`no ${selector}`);
  return el;
}
