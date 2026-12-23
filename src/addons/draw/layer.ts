/**
 * The drawing over the page. Each shape remembers the element below it and moves along with it: when
 * the page or a part of it scrolls, and when another size of the canvas moves the element.
 *
 * The layer is in a shadow root, which the styles of the story do not reach, and in the top layer, so
 * that a dialog of the story does not cover it. `!important` in `:host` wins over the page's own rules.
 */
import { canvasScale } from '../measure/overlay';
import { aim, type Offset, pathOf, type Point, type Shape, textSize } from './shapes';

const SVG = 'http://www.w3.org/2000/svg';

const STYLES = `
:host {
  all: initial !important;
  position: absolute !important; inset: 0 auto auto 0 !important; z-index: 2147483645 !important;
  display: block !important; width: 0 !important; height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important;
  overflow: visible !important; background: none !important; pointer-events: none !important; forced-color-adjust: none !important;
}
.glass {
  position: fixed; inset: 0; pointer-events: auto; touch-action: none; cursor: crosshair;
  user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
}
.glass[hidden] { display: none; }
/* In the catalog's own page: over one part of it and what sticks there (5), below the menus (20) */
:host([data-within]) { position: fixed !important; z-index: 10 !important; }
.glass[data-tool='text'] { cursor: text; }
.glass:is([data-tool='laser'], [data-tool='eraser']) { cursor: none; }
svg { position: absolute; left: 0; top: 0; width: 1px; height: 1px; overflow: visible; }
path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
.text {
  position: absolute; margin: 0; padding: 0; border: 0; outline: 0; background: none;
  font-family: system-ui, sans-serif; font-weight: 600; line-height: 1.3; letter-spacing: normal;
  white-space: pre; paint-order: stroke fill; -webkit-text-stroke-width: 0.15em;
}
textarea.text {
  box-sizing: content-box; overflow: hidden; resize: none; pointer-events: auto;
  user-select: text; -webkit-user-select: text; border-radius: 2px;
}
`;

/** A line around the color, so that it can be seen on a page of the same color. */
const haloOf = (color: string): string =>
  color === '#ffffff' ? 'rgb(0 0 0 / 55%)' : 'rgb(255 255 255 / 80%)';

export function svgElement(tag: string, attributes: Record<string, string | number>): SVGElement {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, String(value));
  return el;
}

/** The look of a text, of one that is written as of one that is done. */
export function styleText(el: HTMLElement, { x, y }: Point, color: string, width: number): void {
  Object.assign(el.style, {
    left: `${String(x)}px`,
    top: `${String(y)}px`,
    fontSize: `${String(textSize(width))}px`,
    color,
    webkitTextStrokeColor: haloOf(color),
  });
}

function draw(shape: Shape): HTMLElement | SVGElement {
  if (shape.kind === 'text') {
    const el = document.createElement('div');
    el.className = 'text';
    el.textContent = shape.text;
    styleText(el, shape.points[0], shape.color, shape.width);
    return el;
  }
  const { color, width } = shape;
  const d = pathOf(shape);
  const svg = svgElement('svg', {});
  svg.append(
    svgElement('path', { d, stroke: haloOf(color), 'stroke-width': width + 2 / canvasScale() }),
    svgElement('path', { d, stroke: color, 'stroke-width': width }),
  );
  return svg;
}

/** Where a shape was drawn: over which element, and where that was on the page. */
type Anchor = { el: Element; across: number; x: number; top: number; offset: Offset };

/** The dialog that makes the rest of the page inert, if one is open: the layer has to be in it. */
function home(): Element {
  try {
    return [...document.querySelectorAll('dialog:modal')].at(-1) ?? document.documentElement;
  } catch {
    return document.documentElement; // the browser does not know `:modal`
  }
}

/**
 * `within`: the part of the page to draw on, for a page that has more on it than what is drawn on (the
 * catalog's own). The layer is then a child of that part's parent, not in the top layer.
 */
export function createLayer(within?: HTMLElement) {
  const host = document.createElement('div');
  host.dataset['soroeDraw'] = '';
  if (within !== undefined) host.dataset['within'] = '';
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = STYLES;
  const glass = document.createElement('div');
  glass.className = 'glass';
  glass.hidden = true;
  /** The shapes. Pictures over the page: a screen reader has nothing to read there. */
  const board = document.createElement('div');
  board.className = 'board';
  board.setAttribute('aria-hidden', 'true');
  root.append(style, glass, board);
  const topLayer = within === undefined && typeof host.showPopover === 'function';
  if (topLayer) host.popover = 'manual';

  const anchors = new WeakMap<Shape, Anchor>();
  const drawn = new Map<Shape, HTMLElement | SVGElement>();
  let watching: AbortController | undefined;
  let frame = 0;

  /** Puts the layer above everything, also above what the story opened since. */
  const raise = (): void => {
    const to = within?.parentElement ?? home();
    if (host.parentNode !== to) to.append(host);
    else if (topLayer && host.matches(':popover-open')) host.hidePopover();
    if (topLayer) host.showPopover();
  };

  const anchorTo = (shape: Shape): Anchor => {
    const { x, y } = aim(shape);
    const found = document
      .elementsFromPoint(x - window.scrollX, y - window.scrollY)
      .find((el) => el !== host);
    const el = found ?? document.documentElement;
    const { left, top, width } = el.getBoundingClientRect();
    const across = width === 0 ? 0 : (x - window.scrollX - left) / width;
    return {
      el,
      across,
      x: left + window.scrollX + across * width,
      top: top + window.scrollY,
      offset: { x: 0, y: 0 },
    };
  };

  /** The glass covers the part to draw on, wherever that is now. */
  const cover = (): void => {
    if (within === undefined) return;
    const { left, top, width, height } = within.getBoundingClientRect();
    Object.assign(glass.style, {
      inset: `${String(top)}px auto auto ${String(left)}px`,
      width: `${String(width)}px`,
      height: `${String(height)}px`,
    });
    // A shape that the page scrolled away does not lie over the toolbar
    const [l, t, r, b] = [left, top, left + width, top + height].map((n) => `${String(n)}px`);
    board.style.clipPath = `polygon(${l} ${t}, ${r} ${t}, ${r} ${b}, ${l} ${b})`;
  };

  const place = (): void => {
    if (watching !== undefined && within === undefined && host.parentNode !== home()) raise();
    cover();
    for (const [shape, picture] of drawn) {
      const anchor = anchors.get(shape);
      if (anchor === undefined) continue; // still being drawn
      const { el } = anchor;
      // An element that was drawn anew is another one: the shape stays where it was last
      if (el.isConnected) {
        const { left, top, width } = el.getBoundingClientRect();
        picture.style.display = el.checkVisibility() ? '' : 'none';
        anchor.offset = {
          x: left + window.scrollX + anchor.across * width - anchor.x,
          y: top + window.scrollY - anchor.top,
        };
      }
      const { x, y } = anchor.offset;
      picture.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  };
  const later = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(place);
  };

  /** Follows what moves the elements. */
  const watch = (): void => {
    watching = new AbortController();
    const { signal } = watching;
    globalThis.addEventListener('scroll', later, { capture: true, passive: true, signal });
    globalThis.addEventListener('resize', later, { signal });
    document.addEventListener('transitionend', later, { capture: true, signal });
    const sizes = new ResizeObserver(later);
    sizes.observe(document.body);
    if (within !== undefined) sizes.observe(within);
    const changes = new MutationObserver(later);
    changes.observe(document.body, { attributes: true, childList: true, subtree: true });
    signal.addEventListener('abort', () => {
      sizes.disconnect();
      changes.disconnect();
    });
  };

  return {
    glass,
    /** For what is not a part of the drawing: the pointer, the field for a text. */
    root,
    raise,
    show(): void {
      if (watching !== undefined) return;
      watch();
      raise();
    },
    hide(): void {
      watching?.abort();
      watching = undefined;
      cancelAnimationFrame(frame);
      host.remove();
    },
    /** Shows these shapes, and `draft`, which is still being drawn. */
    draw(shapes: readonly Shape[], draft?: Shape): void {
      const wanted = new Set(draft === undefined ? shapes : [...shapes, draft]);
      for (const [shape, picture] of drawn) {
        if (wanted.has(shape)) continue;
        picture.remove();
        drawn.delete(shape);
      }
      for (const shape of wanted) {
        const picture = drawn.get(shape) ?? draw(shape);
        drawn.set(shape, picture);
        if (shape !== draft && !anchors.has(shape)) anchors.set(shape, anchorTo(shape));
        if (!picture.isConnected) board.append(picture);
      }
      place();
    },
    /** How far the shape is now from where it was drawn. */
    offsetOf: (shape: Shape): Offset => anchors.get(shape)?.offset ?? { x: 0, y: 0 },
  };
}
