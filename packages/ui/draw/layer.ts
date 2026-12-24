/**
 * The drawing over the page. Each shape remembers the element below it and moves along with it: when
 * the page or a part of it scrolls, and when another size of the canvas moves the element.
 *
 * The layer is in a shadow root, which the styles of the page do not reach, and in the top layer, so
 * that a dialog of the page does not cover it. `!important` in `:host` wins over the page's own rules.
 */
import { canvasScale } from '../page/scale';
import type { Surface } from './board';
import { drawShape, LOOK } from './look';
import { aim, type Offset, type Point, type Shape } from './shapes';

const STYLES = `
:host {
  all: initial !important;
  position: absolute !important; inset: 0 auto auto 0 !important; z-index: 2147483645 !important;
  display: block !important; width: 0 !important; height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important;
  overflow: visible !important; background: none !important; pointer-events: none !important; forced-color-adjust: none !important;
}
${LOOK}
/* Over one part of it and what sticks there (5), below the menus (20) */
:host([data-within]) { position: fixed !important; z-index: 10 !important; }
`;

/** From the window to the page: a drawing scrolls with it. */
const toPage = ({ x, y }: Point): Point => ({ x: x + window.scrollX, y: y + window.scrollY });
/** As large on the screen when the page is shown smaller. */
const sized = (n: number): number => n / canvasScale();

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
 * own page of a catalog). The layer is then a child of that part's parent, not in the top layer.
 */
export function createLayer(within?: HTMLElement): Surface {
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

  /** Puts the layer above everything, also above what the page opened since. */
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
    root,
    hands: within === undefined ? 'page' : 'part',
    sized,
    /** A stroke that goes on beside the part to draw on ends at its edge. */
    at(p) {
      if (within === undefined) return toPage(p);
      const { left, top, right, bottom } = within.getBoundingClientRect();
      return toPage({
        x: Math.max(left, Math.min(right, p.x)),
        y: Math.max(top, Math.min(bottom, p.y)),
      });
    },
    raise,
    show() {
      if (watching !== undefined) return;
      watch();
      raise();
    },
    hide() {
      watching?.abort();
      watching = undefined;
      cancelAnimationFrame(frame);
      host.remove();
    },
    draw(shapes, draft) {
      const wanted = new Set(draft === undefined ? shapes : [...shapes, draft]);
      for (const [shape, picture] of drawn) {
        if (wanted.has(shape)) continue;
        picture.remove();
        drawn.delete(shape);
      }
      for (const shape of wanted) {
        const picture = drawn.get(shape) ?? drawShape(shape, sized(2));
        drawn.set(shape, picture);
        if (shape !== draft && !anchors.has(shape)) anchors.set(shape, anchorTo(shape));
        if (!picture.isConnected) board.append(picture);
      }
      place();
    },
    offsetOf: (shape) => anchors.get(shape)?.offset ?? { x: 0, y: 0 },
  };
}
