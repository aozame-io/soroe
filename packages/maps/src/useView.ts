/** Zooming and moving the map: with the buttons, the wheel, a drag, and two fingers. */
import { useEffect, useState } from '#jsx';

import type { Box } from './geo/shapes';
import { isSame, limited, middleOf, showing, zoomed } from './zoom';

type Kept = { key: string; box: Box };
type Change = (view: Box) => Box;

const keyOf = ({ x, y, width, height }: Box): string => [x, y, width, height].join(' ');

export type MapView = {
  /** The part of the sheet that is on screen. */
  box: Box;
  isZoomed: boolean;
  zoom: (times: number) => void;
  reset: () => void;
  /** Moves the view, if it has to, until this place of the sheet is in it. */
  show: (place: readonly [number, number]) => void;
};

/** A place on screen as a place on the sheet. */
function placeOf(svg: Element, view: Box, x: number, y: number): [number, number] {
  const rect = svg.getBoundingClientRect();
  const scale = view.width / Math.max(1, rect.width);
  return [view.x + (x - rect.left) * scale, view.y + (y - rect.top) * scale];
}

/** The view moved by a distance on screen. */
function dragged(svg: Element, view: Box, dx: number, dy: number): Box {
  const scale = view.width / Math.max(1, svg.getBoundingClientRect().width);
  return { ...view, x: view.x - dx * scale, y: view.y - dy * scale };
}

type Fingers = { x: number; y: number; apart: number };

/** The middle of the fingers on the map, and how far the first two are apart. */
function fingersOf(touches: TouchList): Fingers {
  const [a, b] = [touches[0], touches[1] ?? touches[0]];
  if (a === undefined || b === undefined) return { x: 0, y: 0, apart: 0 };
  return {
    x: (a.clientX + b.clientX) / 2,
    y: (a.clientY + b.clientY) / 2,
    apart: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
  };
}

/** A drag of the mouse moves the map; the click that ends a drag is not a click on a country. */
function mouse(svg: SVGSVGElement, change: (to: Change) => void): () => void {
  let last: { x: number; y: number } | null = null;
  let moved = 0;
  const move = (event: PointerEvent): void => {
    if (last === null) return;
    const [dx, dy] = [event.clientX - last.x, event.clientY - last.y];
    moved += Math.abs(dx) + Math.abs(dy);
    last = { x: event.clientX, y: event.clientY };
    change((view) => dragged(svg, view, dx, dy));
  };
  const up = (): void => {
    last = null;
  };
  const down = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' || event.button !== 0) return;
    last = { x: event.clientX, y: event.clientY };
    moved = 0;
  };
  const click = (event: MouseEvent): void => {
    if (moved > 6) event.stopPropagation();
    moved = 0;
  };
  svg.addEventListener('pointerdown', down);
  svg.addEventListener('click', click, true);
  globalThis.addEventListener('pointermove', move);
  globalThis.addEventListener('pointerup', up);
  globalThis.addEventListener('pointercancel', up);
  return () => {
    svg.removeEventListener('pointerdown', down);
    svg.removeEventListener('click', click, true);
    globalThis.removeEventListener('pointermove', move);
    globalThis.removeEventListener('pointerup', up);
    globalThis.removeEventListener('pointercancel', up);
  };
}

/**
 * Two fingers zoom and move the map. One finger moves it only while it is zoomed in: on the whole
 * map, one finger scrolls the page, so that a map as wide as the screen does not hold the page. On a
 * globe that turns, one finger turns it (useTurn.ts).
 */
function touch(svg: SVGSVGElement, change: (to: Change) => void, isTurning: boolean): () => void {
  // What is drawn says whether the map is zoomed in: it is there as soon as the picture is
  const isZoomed = (): boolean => svg.dataset['plot'] === 'zoomed';
  let last: Fingers | null = null;
  const start = (event: TouchEvent): void => {
    last = fingersOf(event.touches);
  };
  const move = (event: TouchEvent): void => {
    const now = fingersOf(event.touches);
    const before = last;
    last = now;
    const isTwo = event.touches.length >= 2;
    if (before === null || (!isTwo && (isTurning || !isZoomed()))) return;
    event.preventDefault();
    const times = isTwo && before.apart > 0 ? now.apart / before.apart : 1;
    change((view) =>
      dragged(
        svg,
        zoomed(view, times, placeOf(svg, view, before.x, before.y)),
        now.x - before.x,
        now.y - before.y,
      ),
    );
  };
  const end = (event: TouchEvent): void => {
    last = event.touches.length === 0 ? null : fingersOf(event.touches);
  };
  svg.addEventListener('touchstart', start, { passive: true });
  svg.addEventListener('touchmove', move, { passive: false });
  svg.addEventListener('touchend', end);
  svg.addEventListener('touchcancel', end);
  return () => {
    svg.removeEventListener('touchstart', start);
    svg.removeEventListener('touchmove', move);
    svg.removeEventListener('touchend', end);
    svg.removeEventListener('touchcancel', end);
  };
}

/** The wheel zooms with Ctrl or ⌘ held, which is also what a pinch on a trackpad sends. */
function wheel(svg: SVGSVGElement, change: (to: Change) => void): () => void {
  const turn = (event: WheelEvent): void => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const times = Math.exp(-event.deltaY * 0.01);
    change((view) => zoomed(view, times, placeOf(svg, view, event.clientX, event.clientY)));
  };
  svg.addEventListener('wheel', turn, { passive: false });
  return () => svg.removeEventListener('wheel', turn);
}

/**
 * The view of a map whose frame is `frame`. With `isOn`, the wheel, a drag and two fingers on the
 * map (`svgRef`) change it, up to `most` times closer. A new frame starts again from the whole frame.
 */
export function useView(
  frame: Box,
  most: number,
  isOn: boolean,
  svgRef: { current: SVGSVGElement | null },
  /** A drag turns the map instead of moving it. */
  isTurning = false,
): MapView {
  const [kept, setKept] = useState<Kept | null>(null);
  const key = keyOf(frame);
  const box = kept?.key === key ? kept.box : frame;
  const isZoomed = !isSame(box, frame);

  const change = (to: Change): void =>
    setKept((before) => ({
      key,
      box: limited(to(before?.key === key ? before.box : frame), frame, most),
    }));

  useEffect(() => {
    const svg = svgRef.current;
    if (svg === null || !isOn) return undefined;
    const apply = (to: Change): void =>
      setKept((before) => ({
        key,
        box: limited(to(before?.key === key ? before.box : frame), frame, most),
      }));
    const stops = [touch(svg, apply, isTurning), wheel(svg, apply)];
    if (!isTurning) stops.push(mouse(svg, apply));
    return () => {
      stops.forEach((stop) => {
        stop();
      });
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- the frame is in `key`; the ref is the same object every time
  }, [key, most, isOn, isTurning]);

  return {
    box,
    isZoomed,
    zoom: (times) => change((view) => zoomed(view, times, middleOf(view))),
    reset: () => setKept(null),
    show: (place) => change((view) => showing(view, place)),
  };
}
