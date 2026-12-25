import { formatColor } from './color';
/**
 * Picks a color by pointing at an element: for browsers without an eyedropper (Firefox, Safari). It
 * reads styles, not pixels, so it cannot see into images and gradients. Loaded when first used.
 */
import { toRgba, type Rgba } from './contrast';
import { elementAt, TOOLS } from './overlay';
import { sayWith, type PageText, type Say } from './say';

/** A color, and what the element it was read from uses it for. */
export type Picked = {
  color: Rgba;
  use: Extract<PageText, `${string} color`>;
};

type At = { x: number; y: number };

function isOverText(el: Element, { x, y }: At): boolean {
  const range = document.createRange();
  return [...el.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .some((node) => {
      range.selectNodeContents(node);
      return [...range.getClientRects()].some(
        (r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom,
      );
    });
}

const visible = (color: string): Rgba | undefined => {
  const rgba = CSS.supports('color', color) ? toRgba(color) : undefined;
  return rgba !== undefined && rgba[3] > 0 ? rgba : undefined;
};

const parentOf = (el: Element): Element | null => {
  const root = el.getRootNode();
  return el.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
};

/** The color an element shows at a point; without a point, that of its text if it has one. */
export function colorAt(el: Element, at?: At): Picked {
  const style = getComputedStyle(el);
  if (el instanceof SVGElement) {
    const fill = visible(style.fill);
    if (fill !== undefined) return { color: fill, use: 'Fill color' };
    const stroke = visible(style.stroke);
    if (stroke !== undefined) return { color: stroke, use: 'Stroke color' };
  }
  const text = visible(style.color);
  const onText = at === undefined ? el.textContent.trim() !== '' : isOverText(el, at);
  if (onText && text !== undefined) return { color: text, use: 'Text color' };
  // oxlint-disable-next-line no-restricted-syntax -- walks outward to the first background
  for (let node: Element | null = el; node !== null; node = parentOf(node)) {
    const color = visible(getComputedStyle(node).backgroundColor);
    if (color !== undefined) return { color, use: 'Background color' };
  }
  return { color: [255, 255, 255, 1], use: 'Background color' };
}

/** The buttons of the tools go on working: they also call this off. */
const isTool = (e: Event): boolean => {
  const [target] = e.composedPath();
  return target instanceof Element && target.closest(TOOLS) !== null;
};

function take(e: Event): void {
  if (isTool(e)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
}

/** Starts pointing. `done` gets what was picked, or nothing on Escape. Returns what stops it. */
export function pointAtColor(
  done: (picked?: Picked, el?: Element) => void,
  say: Say = sayWith(),
): () => void {
  const label = document.createElement('div');
  label.dataset['soroeColorPicker'] = '';
  Object.assign(label.style, {
    position: 'fixed',
    zIndex: '2147483647',
    padding: '4px 8px',
    font: '12px/1.4 ui-monospace, Menlo, monospace',
    color: '#fff',
    whiteSpace: 'pre',
    pointerEvents: 'none',
    background: 'rgb(29 35 48 / 95%)',
    borderRadius: '4px',
  });
  const cursor = document.createElement('style');
  cursor.textContent = '* { cursor: crosshair !important }';
  const stopping = new AbortController();
  const { signal } = stopping;
  let current: { picked: Picked; el: Element } | undefined;

  const stop = (): void => {
    stopping.abort();
    label.remove();
    cursor.remove();
  };
  const finish = (): void => {
    stop();
    done(current?.picked, current?.el);
  };
  const show = (el: Element, at: At | undefined, place: At): void => {
    const picked = colorAt(el, at);
    current = { picked, el };
    const value = formatColor(picked.color, 'HEX');
    const swatch = document.createElement('span');
    Object.assign(swatch.style, {
      display: 'inline-block',
      width: '12px',
      height: '12px',
      marginRight: '6px',
      verticalAlign: '-2px',
      background: value,
      border: '1px solid #fff',
    });
    label.replaceChildren(swatch, `${value}  ${say(picked.use)}`);
    const left = Math.min(place.x + 14, innerWidth - label.offsetWidth - 4);
    const top = Math.min(place.y + 18, innerHeight - label.offsetHeight - 4);
    Object.assign(label.style, { left: `${String(left)}px`, top: `${String(top)}px` });
  };
  const options = { capture: true, signal };

  label.textContent = say('Click to pick a color. Esc cancels.');
  Object.assign(label.style, { left: '8px', top: '8px' });
  document.head.append(cursor);
  document.body.append(label);
  document.addEventListener(
    'pointermove',
    (e) => {
      const at = { x: e.clientX, y: e.clientY };
      const el = elementAt(at.x, at.y);
      if (el !== null) show(el, at, at);
    },
    options,
  );
  document.addEventListener(
    'focusin',
    (e) => {
      const [el] = e.composedPath();
      if (!(el instanceof Element) || isTool(e)) return;
      const { left, bottom } = el.getBoundingClientRect();
      show(el, undefined, { x: left, y: bottom });
    },
    options,
  );
  // The story does not see the click that picks
  (['pointerdown', 'mousedown', 'pointerup', 'mouseup'] as const).forEach((type) => {
    document.addEventListener(type, take, options);
  });
  document.addEventListener(
    'click',
    (e) => {
      if (isTool(e)) return;
      take(e);
      const at = { x: e.clientX, y: e.clientY };
      const el = e.detail === 0 ? null : elementAt(at.x, at.y);
      if (el !== null) show(el, at, at); // a tap comes without a move before it
      finish();
    },
    options,
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' && (e.key !== 'Enter' || isTool(e))) return;
      take(e);
      if (e.key === 'Escape') current = undefined;
      finish();
    },
    options,
  );
  return stop;
}
