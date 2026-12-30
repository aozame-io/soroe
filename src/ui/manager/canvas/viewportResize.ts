/**
 * The preview at a size of its own, as in Storybook: drag its edges or its corner, move them with the
 * arrow keys, or type the numbers. The size is the `viewport` global (`390-844`), so it is in the URL.
 * Soroe adds the ratio that can be kept.
 */
import { jsx, render } from '#preact';
import type { DeviceAngle } from '#ui/devices';

import { viewportGlobal, viewportOptions } from '../../../shared/viewport/options';
import type { App } from '../app';
import { comparing } from '../review/compareStatus';
import { feature, globalOf, state } from '../state';
import { DeviceTurnPad } from '../toolbar/deviceTools';
import { canvas, frameWrap, viewportBar, viewportHandles } from '../ui';
import {
  deviceAngle,
  drawDevice,
  isFramed,
  setAngle,
  setDragging,
  setFramed,
  shownZoom,
  sizeAt,
  sizeCanvas,
  watchCanvas,
} from './canvasSize';
import { FRONT, isFront } from './deviceFrame';
import { ViewportBar, ViewportHandles } from './viewportFrame';
import { fitSize, ratioOf, type Side, type Size, turnedRatio } from './viewportSize';

const STEP = 10;
const BIG_STEP = 50;

let app: App | undefined;
/** What is on screen: during a drag it is ahead of the global. */
let shown: Size | undefined;
let isDragged = false;
/** The last size picked from the menu, to go back to. */
let lastPicked: string | undefined;
/** The ratio that is kept, and the size it belongs to: another size from elsewhere ends it. */
let kept: { id: string; ratio: number; size: Size } | undefined;

/** A drag on the device turns it. */
let turning = false;

/** The viewport that the user's zoom belongs to: `''` for none, `free` for any size of one's own. */
let zoomed = '';
/** The zoom that the toolbar shows. */
let told = 1;

const current = (): ReturnType<typeof viewportGlobal> =>
  viewportGlobal({ viewport: globalOf('viewport').value });

const sameSize = (a: Size, b: Size): boolean => a.w === b.w && a.h === b.h;

function draw(): void {
  drawDevice();
  const size = feature('viewport') ? shown : undefined;
  if (size === undefined) {
    render(null, viewportBar);
    render(null, viewportHandles);
    return;
  }
  const angle = deviceAngle();
  const { locked } = globalOf('viewport');
  const { value = '' } = current();
  const options = viewportOptions(state.parameters);
  const fixed = Object.hasOwn(options, value);
  const back = lastPicked === undefined || lastPicked === value ? undefined : options[lastPicked];
  render(
    jsx(ViewportBar, {
      size,
      fixed,
      locked,
      ratio: kept?.id ?? '',
      onSize: resize,
      onRatio: keepRatio,
      onRotate: rotate,
      device: {
        framed: isFramed(),
        onFramed: () => {
          setFramed(!isFramed());
          showViewport(shown);
        },
        canTurn: angle !== undefined,
        turning,
        onTurning: () => {
          turning = !turning;
          draw();
        },
        angle: angle ?? FRONT,
        onAngle: turnTo,
      },
      back: locked ? undefined : back?.name,
      onBack: () => setGlobal(lastPicked, current().isRotated),
    }),
    viewportBar,
  );
  if (angle !== undefined && turning) {
    render(jsx(DeviceTurnPad, { angle, onAngle: turnTo }), viewportHandles);
    return;
  }
  // A device has the size it has: `Custom size` is what sets it free.
  // Side by side there are two previews, scaled to fit: the fields size both.
  // Seen at an angle, an edge is not where the pointer would pull it
  render(
    fixed || locked || comparing() === 'side' || (angle !== undefined && !isFront(angle))
      ? null
      : jsx(ViewportHandles, { size, onDrag: startDrag, onStep: step }),
    viewportHandles,
  );
}

/** Another viewport starts from the scale at which it fits; one turned into a custom size keeps its own. */
function keepZoom(size: Size | undefined, value = ''): void {
  const now =
    size === undefined
      ? ''
      : Object.hasOwn(viewportOptions(state.parameters), value)
        ? value
        : 'free';
  if (now !== zoomed && (now !== 'free' || zoomed === '')) state.zoom = undefined;
  zoomed = now;
}

function tellZoom(): void {
  if (told === shownZoom()) return;
  told = shownZoom();
  app?.renderToolbar();
}

/** Shows the preview at `size`, or as large as the canvas. */
export function showViewport(size: Size | undefined): void {
  // The canvas can come back as another device meanwhile; the end of the drag sets the global
  if (isDragged) return;
  shown = size;
  const { value } = current();
  keepZoom(size, value);
  if (value === undefined) lastPicked = undefined;
  else if (Object.hasOwn(viewportOptions(state.parameters), value)) lastPicked = value;
  if (kept !== undefined && (size === undefined || !sameSize(size, kept.size))) kept = undefined;
  sizeCanvas(size, lastPicked);
  draw();
  tellZoom();
}

/** Whether the preview has a size, which can be made to fit, instead of filling the canvas. */
export const hasSize = (): boolean => shown !== undefined;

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
  const edge = frameWrap.getBoundingClientRect();
  const grab = { x: e.clientX - edge.right, y: e.clientY - edge.bottom };
  const top = edge.top - canvas.getBoundingClientRect().top + canvas.scrollTop;
  const before = shown;
  setDragging(true);
  isDragged = true;
  const drag = new AbortController();
  const { signal } = drag;
  const move = (ev: PointerEvent): void => {
    const at = sizeAt(ev.clientX - grab.x, ev.clientY - grab.y, top);
    shown = fitted({ w: side === 'h' ? before.w : at.w, h: side === 'w' ? before.h : at.h }, side);
    sizeCanvas(shown, lastPicked);
    draw();
    keepInView(handle, side);
  };
  const end = (): void => {
    drag.abort();
    setDragging(false);
    isDragged = false;
    if (shown !== undefined && !sameSize(shown, before)) commit(shown);
  };
  handle.addEventListener('pointermove', move, { signal });
  handle.addEventListener('pointerup', end, { signal });
  handle.addEventListener('pointercancel', end, { signal });
}

function turnTo(angle: DeviceAngle): void {
  setAngle(angle);
  draw();
}

/** A size to start from by hand: what the canvas shows now, a little smaller so that its edges show. */
export function freeSize(): string {
  const { w, h } = shown ?? { w: canvas.clientWidth - 80, h: canvas.clientHeight - 120 };
  const size = fitSize({ w, h }, 'both');
  return current().isRotated ? `${size.h}-${size.w}` : `${size.w}-${size.h}`;
}

export function listenToViewport(manager: App): void {
  app = manager;
  watchCanvas(() => {
    if (shown !== undefined) showViewport(shown);
  });
}
