/**
 * The overlay of the tools that look at the element under the pointer (Measure, and Inspect of the
 * devtools addon): its margin (orange), border (yellow), padding (green) and content (blue) boxes,
 * like the browser's inspector, with a label next to them.
 */
const COLORS = {
  margin: 'rgb(246 178 107 / 55%)',
  border: 'rgb(255 229 153 / 65%)',
  padding: 'rgb(147 196 125 / 55%)',
  content: 'rgb(111 168 220 / 55%)',
};

export type Sides = { top: number; right: number; bottom: number; left: number };

function sides(
  cs: CSSStyleDeclaration,
  prefix: 'margin' | 'padding' | 'border',
  suffix = '',
): Sides {
  const read = (side: string): number =>
    Number.parseFloat(cs.getPropertyValue(`${prefix}-${side}${suffix}`)) || 0;
  return { top: read('top'), right: read('right'), bottom: read('bottom'), left: read('left') };
}

export const px = (n: number): string => `${Math.round(n * 100) / 100}`;

function box(color: string, width: Sides, fill = false): HTMLDivElement {
  const el = document.createElement('div');
  Object.assign(el.style, {
    position: 'absolute',
    boxSizing: 'border-box',
    borderStyle: 'solid',
    borderColor: color,
    borderWidth: `${width.top}px ${width.right}px ${width.bottom}px ${width.left}px`,
    background: fill ? color : 'transparent',
  });
  return el;
}

function place(el: HTMLElement, x: number, y: number, w: number, h: number): void {
  Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
}

export type BoxSides = { margin: Sides; border: Sides; padding: Sides };

export type HoverOptions = {
  /** `data-*` attribute (camelCase) that marks the overlay. */
  name: string;
  /** What the label says about an element. */
  label: (target: Element, boxes: BoxSides) => string | Node;
};

/** `10` when all sides are equal, else `top right bottom left`. */
export const formatSides = (s: Sides): string =>
  s.top === s.right && s.right === s.bottom && s.bottom === s.left
    ? px(s.top)
    : `${px(s.top)} ${px(s.right)} ${px(s.bottom)} ${px(s.left)}`;

type Overlay = { el: HTMLElement; draw: (target: Element | null) => void };

function createOverlay(options: HoverOptions): Overlay {
  const el = document.createElement('div');
  el.dataset[options.name] = '';
  Object.assign(el.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '2147483646',
    pointerEvents: 'none',
  });
  const label = document.createElement('div');
  Object.assign(label.style, {
    position: 'absolute',
    padding: '3px 6px',
    font: '11px/1.4 ui-monospace, Menlo, monospace',
    color: '#fff',
    whiteSpace: 'pre',
    background: 'rgb(29 35 48 / 95%)',
    borderRadius: '4px',
  });
  const draw = (target: Element | null): void => {
    el.replaceChildren();
    if (target === null) return;
    const cs = getComputedStyle(target);
    const r = target.getBoundingClientRect();
    const m = sides(cs, 'margin');
    const b = sides(cs, 'border', '-width');
    const p = sides(cs, 'padding');
    const margin = box(COLORS.margin, m);
    place(
      margin,
      r.left - m.left,
      r.top - m.top,
      r.width + m.left + m.right,
      r.height + m.top + m.bottom,
    );
    const border = box(COLORS.border, b);
    place(border, r.left, r.top, r.width, r.height);
    const padding = box(COLORS.padding, p);
    place(
      padding,
      r.left + b.left,
      r.top + b.top,
      r.width - b.left - b.right,
      r.height - b.top - b.bottom,
    );
    const content = box(COLORS.content, { top: 0, right: 0, bottom: 0, left: 0 }, true);
    place(
      content,
      r.left + b.left + p.left,
      r.top + b.top + p.top,
      Math.max(0, r.width - b.left - b.right - p.left - p.right),
      Math.max(0, r.height - b.top - b.bottom - p.top - p.bottom),
    );
    label.replaceChildren(options.label(target, { margin: m, border: b, padding: p }));
    el.append(margin, border, padding, content, label);
    const { offsetWidth: width, offsetHeight: height } = label;
    const below = r.bottom + m.bottom + 4;
    const left = Math.max(4, Math.min(r.left, innerWidth - width - 4));
    const top = below + height < innerHeight ? below : Math.max(4, r.top - m.top - height - 4);
    Object.assign(label.style, { left: `${left}px`, top: `${top}px` });
  };
  return { el, draw };
}

/** The element at a point, also inside open shadow roots. */
function elementAt(x: number, y: number): Element | null {
  let found = document.elementFromPoint(x, y);
  while (found?.shadowRoot) {
    const inner = found.shadowRoot.elementFromPoint(x, y);
    if (inner === null || inner === found) break;
    found = inner;
  }
  return found;
}

export type HoverOverlay = { enable: () => void; disable: () => void };

/** Draws the overlay on the element under the pointer while enabled. */
export function createHoverOverlay(options: HoverOptions): HoverOverlay {
  let overlay: Overlay | undefined;
  let last: Element | null = null;
  const onMove = (e: PointerEvent): void => {
    const target = elementAt(e.clientX, e.clientY);
    if (target === last || overlay === undefined) return;
    last = target === document.documentElement || target === document.body ? null : target;
    overlay.draw(last);
  };
  const onLeave = (): void => {
    last = null;
    overlay?.draw(null);
  };
  const redraw = (): void => overlay?.draw(last);
  return {
    enable(): void {
      if (overlay !== undefined) return;
      overlay = createOverlay(options);
      document.body.append(overlay.el);
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerleave', onLeave);
      globalThis.addEventListener('scroll', redraw, true);
    },
    disable(): void {
      overlay?.el.remove();
      overlay = undefined;
      last = null;
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      globalThis.removeEventListener('scroll', redraw, true);
    },
  };
}
