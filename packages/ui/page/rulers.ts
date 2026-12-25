import { snapTo, straighten, type Point } from './geometry';
import { createGuides } from './guides';
import { createHint } from './hint';
import { drawGaps, drawMeasured } from './marks';
import { elementAt } from './overlay';
import { RULER_CSS } from './rulerStyles';
import { sayWith, type Say } from './say';
/**
 * What makes Measure a ruler: scales along the canvas, a distance measured by dragging, the gaps
 * between two elements while Alt is held, and guide lines (./guides.ts). Loaded when Measure is
 * first turned on.
 */
import { canvasScale } from './scale';
import { createScales, rulerElement as el } from './scales';

/** A pointer that moved less than this was clicking. */
const DRAG_FROM = 4;
const SNAP = 5;
/** Dragging in these means something else. */
const OWN_DRAG =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [draggable="true"], [role="slider"], [data-soroe-tools]';

export type Rulers = {
  enable: () => void;
  disable: () => void;
  /** Marks on the scales how far the hovered element reaches. */
  shade: (target: Element | null) => void;
};

const inPage = ({ x, y }: Point): Point => ({ x: x + scrollX, y: y + scrollY });
const inWindow = ({ x, y }: Point): Point => ({ x: x - scrollX, y: y - scrollY });
const pointOf = (e: MouseEvent): Point => ({ x: e.clientX, y: e.clientY });
const isPage = (target: Element | null): boolean =>
  target === null || target === document.body || target === document.documentElement;

/** The click that ends a drag is not meant for the story. */
function swallow(e: Event): void {
  e.preventDefault();
  e.stopImmediatePropagation();
}

/** `setPaused(true)` while the boxes of the hovered element would be in the way. */
export function createRulers(setPaused: (paused: boolean) => void, say: Say = sayWith()): Rulers {
  const host = document.createElement('div');
  host.dataset['soroeRuler'] = '';
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = RULER_CSS;
  const marks = el('div', 'marks');
  const scales = createScales();
  let scale = 1;
  let listening: AbortController | undefined;
  /** In the page's pixels, so that it stays with the story when that scrolls. */
  let measured: { from: Point; to: Point } | undefined;
  let start: Point | undefined;
  let dragging = false;
  let hovered: Element | null = null;
  let anchor: Element | null = null;

  const snap = (at: Point): Point => {
    const target = elementAt(at.x, at.y, true);
    if (target === null || isPage(target)) return at;
    const { left, right, top, bottom } = target.getBoundingClientRect();
    const reach = SNAP / scale;
    return { x: snapTo(at.x, [left, right], reach), y: snapTo(at.y, [top, bottom], reach) };
  };

  const hint = createHint(say);
  const guides = createGuides({ scales, scale: () => scale, snap, onAdd: hint.dismiss, say });
  root.append(style, marks, guides.layer, scales.top, scales.left, guides.corner, hint.el);

  const draw = (): void => {
    marks.replaceChildren();
    if (anchor !== null && hovered !== null && anchor !== hovered)
      drawGaps(marks, scale, anchor, hovered);
    else if (measured !== undefined)
      drawMeasured(marks, scale, inWindow(measured.from), inWindow(measured.to));
  };

  const setAnchor = (next: Element | null): void => {
    if (next === anchor) return;
    anchor = next;
    setPaused(next !== null);
  };

  /** Sizes follow the zoom, which changes without an event in this page. */
  const layout = (force = false): void => {
    const next = canvasScale();
    if (!force && next === scale) return;
    scale = next;
    host.style.setProperty('--k', `${String(1 / scale)}px`);
    scales.draw(scale);
    guides.draw();
    draw();
  };

  const onDown = (e: PointerEvent): void => {
    if (e.button !== 0 || e.pointerType === 'touch' || e.composedPath().includes(host)) return;
    const [target] = e.composedPath();
    if (target instanceof Element && target.closest(OWN_DRAG) !== null) return;
    start = pointOf(e);
    if (measured === undefined) return;
    measured = undefined;
    draw();
  };

  const onUp = (): void => {
    start = undefined;
    if (!dragging) return;
    dragging = false;
    setPaused(false);
    globalThis.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => globalThis.removeEventListener('click', swallow, true), 0);
  };

  const onMove = (e: PointerEvent): void => {
    layout();
    const at = pointOf(e);
    scales.point(at);
    if (e.buttons === 0) onUp(); // let go outside the window
    if (start !== undefined) {
      if (!dragging && Math.hypot(at.x - start.x, at.y - start.y) < DRAG_FROM / scale) return;
      if (!dragging) {
        dragging = true;
        setAnchor(null);
        setPaused(true);
        hint.dismiss();
        start = snap(start);
      }
      const to = snap(at);
      measured = { from: inPage(start), to: inPage(e.shiftKey ? straighten(start, to) : to) };
      draw();
      return;
    }
    const target = elementAt(at.x, at.y);
    const next = isPage(target) ? null : target;
    const before = hovered;
    hovered = next;
    if (!e.altKey) {
      if (anchor === null) return;
      setAnchor(null);
    } else if (anchor === null) {
      // The element Alt was pressed on; usually the pointer has not left it yet
      const from = before ?? next;
      if (from === null) return;
      setAnchor(from);
      hint.dismiss();
    } else if (next === before) return;
    draw();
  };

  const whileDragging = (e: Event): void => {
    if (start !== undefined) e.preventDefault();
  };

  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || (measured === undefined && start === undefined)) return;
    e.stopPropagation(); // it takes the measurement away, and nothing else
    onUp();
    measured = undefined;
    draw();
  };

  const onKeyUp = (e: KeyboardEvent): void => {
    if (e.key !== 'Alt' || anchor === null) return;
    e.preventDefault(); // Windows would go to the browser's menu
    setAnchor(null);
    draw();
  };

  const reset = (): void => {
    start = undefined;
    measured = undefined;
    hovered = null;
    if (dragging) setPaused(false);
    dragging = false;
    setAnchor(null);
    draw();
  };

  return {
    shade: (target) => scales.shade(target?.getBoundingClientRect()),
    enable() {
      if (listening !== undefined) return;
      listening = new AbortController();
      const { signal } = listening;
      const capture = { signal, capture: true };
      scales.top.ariaLabel = say('Horizontal ruler: add a vertical guide');
      scales.left.ariaLabel = say('Vertical ruler: add a horizontal guide');
      [scales.top, scales.left].forEach((ruler) => {
        ruler.title = say('Click to add a guide, or drag one out');
      });
      guides.corner.title = say('Remove all guides');
      guides.corner.ariaLabel = guides.corner.title;
      hint.label();
      document.body.append(host);
      layout(true);
      document.addEventListener('pointerdown', onDown, capture);
      document.addEventListener('pointermove', onMove, capture);
      document.addEventListener('pointerup', onUp, capture);
      document.addEventListener('pointercancel', reset, capture);
      document.addEventListener('pointerleave', () => scales.point(undefined), { signal });
      document.addEventListener('selectstart', whileDragging, capture);
      document.addEventListener('dragstart', whileDragging, capture);
      document.addEventListener('keydown', onKey, capture);
      document.addEventListener('keyup', onKeyUp, capture);
      globalThis.addEventListener('scroll', () => layout(true), capture);
      globalThis.addEventListener('resize', () => layout(true), { signal });
    },
    disable() {
      listening?.abort();
      listening = undefined;
      reset();
      host.remove();
    },
  };
}
