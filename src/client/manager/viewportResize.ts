/**
 * The preview at a size of its own, as in Storybook: drag its edges or its corner, move them with the
 * arrow keys, or type the numbers. The size is the `viewport` global (`390-844`), so it is in the URL.
 * Soroe adds the ratio that can be kept.
 */
import { jsx, render } from '#preact';
import { toggleClass } from '#ui';

import { viewportGlobal, viewportOptions } from '../addons';
import type { App } from './app';
import { comparing } from './compareSource';
import { feature, globalOf, state } from './state';
import { canvas, frameWrap, viewportBar, viewportHandles } from './ui';
import { ViewportBar, ViewportHandles } from './viewportFrame';
import { fitSize, ratioOf, type Side, type Size, turnedRatio } from './viewportSize';

import s from './shell.module.css';

const STEP = 10;
const BIG_STEP = 50;

let app: App | undefined;
/** What is on screen: during a drag it is ahead of the global. */
let shown: Size | undefined;
/** The last size picked from the menu, to go back to. */
let lastPicked: string | undefined;
/** The ratio that is kept, and the size it belongs to: another size from elsewhere ends it. */
let kept: { id: string; ratio: number; size: Size } | undefined;

const current = (): ReturnType<typeof viewportGlobal> =>
  viewportGlobal({ viewport: globalOf('viewport').value });

const sameSize = (a: Size, b: Size): boolean => a.w === b.w && a.h === b.h;

/** The width inside the padding; unlimited where nothing is laid out. */
function roomFor(el: HTMLElement): number {
  const { paddingLeft, paddingRight } = getComputedStyle(el);
  const room =
    el.clientWidth - (Number.parseFloat(paddingLeft) || 0) - (Number.parseFloat(paddingRight) || 0);
  return room > 0 ? room : Number.POSITIVE_INFINITY;
}

function sizeCanvas(size: Size | undefined): void {
  const zoom = state.viewMode === 'docs' ? 1 : state.zoom;
  const side = comparing() === 'side';
  const columns = side ? 2 : 1;
  let scale = zoom;
  let width: string;
  let height: string;
  toggleClass(canvas, s['is-fixed'], size !== undefined);
  if (size === undefined) {
    // Side by side, each frame keeps the width of the whole canvas and is drawn at half the size, so
    // that media queries see the same width as without the comparison
    scale = zoom / columns;
    width = `${100 / zoom}%`;
    height = `${100 / scale}%`;
    frameWrap.style.width = '';
    frameWrap.style.height = '';
  } else {
    if (side) scale *= Math.min(1, roomFor(canvas) / (size.w * columns));
    width = `${size.w}px`;
    height = `${size.h}px`;
    frameWrap.style.width = `${size.w * scale * columns}px`;
    frameWrap.style.height = `${size.h * scale}px`;
  }
  toggleClass(frameWrap, s['is-side'], side);
  for (const frame of frameWrap.querySelectorAll('iframe')) {
    frame.style.width = width;
    frame.style.height = height;
    frame.style.transform = scale === 1 ? '' : `scale(${scale})`;
  }
}

function draw(): void {
  const size = feature('viewport') ? shown : undefined;
  if (size === undefined) {
    render(null, viewportBar);
    render(null, viewportHandles);
    return;
  }
  const { locked } = globalOf('viewport');
  const { value = '' } = current();
  const options = viewportOptions(state.parameters);
  if (Object.hasOwn(options, value)) lastPicked = value;
  const back = lastPicked === undefined || lastPicked === value ? undefined : options[lastPicked];
  render(
    jsx(ViewportBar, {
      size,
      locked,
      ratio: kept?.id ?? '',
      onSize: resize,
      onRatio: keepRatio,
      onRotate: rotate,
      back: locked ? undefined : back?.name,
      onBack: () => setGlobal(lastPicked, current().isRotated),
    }),
    viewportBar,
  );
  // Side by side there are two previews, scaled to fit: the fields size both
  render(
    locked || comparing() === 'side'
      ? null
      : jsx(ViewportHandles, { size, onDrag: startDrag, onStep: step }),
    viewportHandles,
  );
}

/** Shows the preview at `size`, or as large as the canvas. */
export function showViewport(size: Size | undefined): void {
  shown = size;
  if (kept !== undefined && (size === undefined || !sameSize(size, kept.size))) kept = undefined;
  sizeCanvas(size);
  draw();
}

const setGlobal = (value: string | undefined, isRotated: boolean): void =>
  app?.setGlobals({ viewport: { value, isRotated } });

/** Makes `size` the viewport. The global holds it as it is before the rotation, as in Storybook. */
function commit({ w, h }: Size): void {
  const { isRotated } = current();
  setGlobal(isRotated ? `${h}-${w}` : `${w}-${h}`, isRotated);
}

function fitted(size: Size, side: Side): Size {
  const next = fitSize(size, side, kept?.ratio);
  if (kept !== undefined) kept = { ...kept, size: next };
  return next;
}

/** One side set to a number, by the fields and the keys. */
function resize(side: 'w' | 'h', value: number): void {
  if (shown === undefined) return;
  const next = fitted({ ...shown, [side]: value }, side);
  if (sameSize(next, shown)) draw();
  else commit(next);
}

function rotate(): void {
  if (kept !== undefined)
    kept = {
      id: turnedRatio(kept.id),
      ratio: 1 / kept.ratio,
      size: { w: kept.size.h, h: kept.size.w },
    };
  const { value, isRotated } = current();
  setGlobal(value, !isRotated);
}

/** `''` lets both sides go free, `keep` holds the ratio as it is, `16:9` changes the height to it. */
function keepRatio(id: string): void {
  if (shown === undefined) return;
  if (id === '') {
    kept = undefined;
    draw();
    return;
  }
  kept = { id, ratio: id === 'keep' ? shown.w / shown.h : ratioOf(id), size: shown };
  resize('w', shown.w);
}

function step(side: 'w' | 'h', e: KeyboardEvent): void {
  if (shown === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
  const [less, more] = side === 'w' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
  if (e.key !== less && e.key !== more) return;
  e.preventDefault();
  e.stopPropagation();
  const by = e.shiftKey ? BIG_STEP : STEP;
  resize(side, shown[side] + (e.key === more ? by : -by));
}

/** The size at which the dragged edge is under the pointer. The preview is centered while it fits. */
function sizeAt(x: number, y: number, top: number): Size {
  const area = canvas.getBoundingClientRect();
  const style = getComputedStyle(canvas);
  const left = Number.parseFloat(style.paddingLeft) || 0;
  const room = canvas.clientWidth - left - (Number.parseFloat(style.paddingRight) || 0);
  const fromLeft = x - area.left - left;
  const centered = 2 * fromLeft - room;
  return {
    w: (centered <= room ? centered : fromLeft + canvas.scrollLeft) / state.zoom,
    h: (y - area.top + canvas.scrollTop - top) / state.zoom,
  };
}

/** Scrolls the canvas along with an edge that is dragged out of it, and only that way. */
function keepInView(handle: HTMLElement, side: Side): void {
  const at = handle.getBoundingClientRect();
  const area = canvas.getBoundingClientRect();
  if (side !== 'h') canvas.scrollLeft += Math.max(0, at.right - area.left - canvas.clientWidth);
  if (side !== 'w') canvas.scrollTop += Math.max(0, at.bottom - area.top - canvas.clientHeight);
}

function startDrag(side: Side, e: PointerEvent): void {
  const handle = e.currentTarget;
  if (e.button !== 0 || !(handle instanceof HTMLElement) || shown === undefined) return;
  e.preventDefault();
  handle.setPointerCapture(e.pointerId);
  // The canvas would swallow the pointer
  frameWrap.style.pointerEvents = 'none';
  const edge = frameWrap.getBoundingClientRect();
  const grab = { x: e.clientX - edge.right, y: e.clientY - edge.bottom };
  const top = edge.top - canvas.getBoundingClientRect().top + canvas.scrollTop;
  const before = shown;
  const drag = new AbortController();
  const { signal } = drag;
  const move = (ev: PointerEvent): void => {
    const at = sizeAt(ev.clientX - grab.x, ev.clientY - grab.y, top);
    shown = fitted({ w: side === 'h' ? before.w : at.w, h: side === 'w' ? before.h : at.h }, side);
    sizeCanvas(shown);
    draw();
    keepInView(handle, side);
  };
  const end = (): void => {
    drag.abort();
    frameWrap.style.pointerEvents = '';
    if (shown !== undefined && !sameSize(shown, before)) commit(shown);
  };
  handle.addEventListener('pointermove', move, { signal });
  handle.addEventListener('pointerup', end, { signal });
  handle.addEventListener('pointercancel', end, { signal });
}

/** A size to start from by hand: what the canvas shows now, a little smaller so that its edges show. */
export function freeSize(): string {
  const { w, h } = shown ?? { w: canvas.clientWidth - 80, h: canvas.clientHeight - 120 };
  const size = fitSize({ w, h }, 'both');
  return current().isRotated ? `${size.h}-${size.w}` : `${size.w}-${size.h}`;
}

export function listenToViewport(manager: App): void {
  app = manager;
}
