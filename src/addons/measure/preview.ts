/**
 * Measure addon (preview): while the `measureEnabled` global is on, hovering an element in the
 * canvas draws its margin (orange), border (yellow), padding (green) and content (blue) boxes
 * with their sizes, like the browser's inspector.
 */
import { definePreviewAddon } from '../../addon';
import type { PreviewApi } from '../../previewApi';
import { MEASURE_GLOBAL } from './shared';

const COLORS = {
  margin: 'rgb(246 178 107 / 55%)',
  border: 'rgb(255 229 153 / 65%)',
  padding: 'rgb(147 196 125 / 55%)',
  content: 'rgb(111 168 220 / 55%)',
};

type Sides = { top: number; right: number; bottom: number; left: number };

function sides(
  cs: CSSStyleDeclaration,
  prefix: 'margin' | 'padding' | 'border',
  suffix = '',
): Sides {
  const read = (side: string): number =>
    Number.parseFloat(cs.getPropertyValue(`${prefix}-${side}${suffix}`)) || 0;
  return { top: read('top'), right: read('right'), bottom: read('bottom'), left: read('left') };
}

const px = (n: number): string => `${Math.round(n * 100) / 100}`;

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

function describe(target: Element, m: Sides, p: Sides, b: Sides): string {
  const r = target.getBoundingClientRect();
  const fmt = (s: Sides): string =>
    s.top === s.right && s.right === s.bottom && s.bottom === s.left
      ? px(s.top)
      : `${px(s.top)} ${px(s.right)} ${px(s.bottom)} ${px(s.left)}`;
  const tag = target.tagName.toLowerCase();
  return [
    `${tag}  ${px(r.width)} × ${px(r.height)}`,
    `margin ${fmt(m)}  border ${fmt(b)}  padding ${fmt(p)}`,
  ].join('\n');
}

function createOverlay(): { el: HTMLElement; draw: (target: Element | null) => void } {
  const el = document.createElement('div');
  el.dataset['soroeMeasure'] = '';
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
    background: 'rgb(29 35 48 / 90%)',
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
    label.textContent = describe(target, m, p, b);
    const below = r.bottom + m.bottom + 4;
    label.style.left = `${Math.max(4, r.left)}px`;
    label.style.top =
      below + 40 < innerHeight ? `${below}px` : `${Math.max(4, r.top - m.top - 44)}px`;
    el.append(margin, border, padding, content, label);
  };
  return { el, draw };
}

function createMeasure() {
  let overlay: ReturnType<typeof createOverlay> | undefined;
  let last: Element | null = null;
  const onMove = (e: PointerEvent): void => {
    const target = document.elementFromPoint(e.clientX, e.clientY);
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
      overlay = createOverlay();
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

export default definePreviewAddon({
  initialGlobals: { [MEASURE_GLOBAL]: false },
  setup(api: PreviewApi) {
    const measure = createMeasure();
    api.onStoryRendered((ctx) => {
      if (ctx.globals[MEASURE_GLOBAL] === true && ctx.viewMode === 'story') measure.enable();
      else measure.disable();
    });
    api.onStoryCleanup(() => {
      measure.disable();
    });
  },
});
