/** Turning a round map: with one finger or the mouse, and to a place that is clicked or in focus. */
import { useEffect, useRef, useState } from '#jsx';

import { discOf, placeAt, type MapProjection } from './geo/project';
import { rolling } from './rolling';
import { wrap } from './view';

type Middle = { lon: number; lat: number };
type Kept = Middle & { key: string };
type Place = readonly [lon: number, lat: number];

export type MapTurn = {
  /** The place that is in the middle now. */
  middle: Middle;
  /** Turns the globe until this place of the sheet is in its middle. */
  face: (at: readonly [x: number, y: number]) => void;
};

const kept = (lon: number, lat: number): Middle => ({
  lon: wrap(lon),
  lat: Math.max(-90, Math.min(90, lat)),
});

/** How many pixels a unit of the sheet is on screen, from the part of the sheet that is drawn. */
function scaleOf(svg: SVGSVGElement): number {
  const width = Number(svg.getAttribute('viewBox')?.split(' ')[2]);
  return Math.max(1, svg.getBoundingClientRect().width) / (width || 1);
}

/** The place of the sheet at a point on screen. */
function sheetAt(svg: SVGSVGElement, x: number, y: number): [number, number] {
  const [left = 0, top = 0] = (svg.getAttribute('viewBox') ?? '').split(' ').map(Number);
  const rect = svg.getBoundingClientRect();
  const scale = scaleOf(svg);
  return [left + (x - rect.left) / scale, top + (y - rect.top) / scale];
}

/** A press that moves less than this is a click. */
const CLICK = 6;

/** Turns with a drag of the mouse or of one finger; it rolls on a little when it is let go. */
function drags(
  svg: SVGSVGElement,
  /** Degrees for a unit of the sheet, in the middle of the disc. */
  degrees: number,
  roll: ReturnType<typeof rolling>,
): () => void {
  let last: { id: number; x: number; y: number } | null = null;
  let moved = 0;
  const down = (event: PointerEvent): void => {
    roll.stop();
    // A second finger is for zooming
    last =
      last === null && event.button === 0
        ? { id: event.pointerId, x: event.clientX, y: event.clientY }
        : null;
    moved = 0;
  };
  const move = (event: PointerEvent): void => {
    if (last === null || last.id !== event.pointerId) return;
    const [dx, dy] = [event.clientX - last.x, event.clientY - last.y];
    if (moved <= CLICK) {
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved <= CLICK) return;
      // On the whole globe a finger that goes up or down scrolls the page: the browser takes it from here
      const isScroll = event.pointerType === 'touch' && svg.dataset['plot'] !== 'zoomed';
      if (isScroll && Math.abs(dy) > Math.abs(dx)) {
        last = null;
        return;
      }
      // From here the drag is the globe's, also when the country under the finger goes behind it
      svg.setPointerCapture(event.pointerId);
    }
    last = { id: last.id, x: event.clientX, y: event.clientY };
    const per = degrees / scaleOf(svg);
    roll.by(-dx * per, dy * per, event.timeStamp);
  };
  const up = (event: PointerEvent): void => {
    if (last !== null && moved > CLICK) roll.letGo(event.timeStamp);
    last = null;
  };
  const cancel = (): void => {
    last = null;
  };
  // The click that ends a drag is not a click on a country
  const click = (event: MouseEvent): void => {
    if (moved > CLICK) event.stopPropagation();
    moved = 0;
  };
  svg.addEventListener('pointerdown', down);
  svg.addEventListener('click', click, true);
  globalThis.addEventListener('pointermove', move);
  globalThis.addEventListener('pointerup', up);
  globalThis.addEventListener('pointercancel', cancel);
  return () => {
    svg.removeEventListener('pointerdown', down);
    svg.removeEventListener('click', click, true);
    globalThis.removeEventListener('pointermove', move);
    globalThis.removeEventListener('pointerup', up);
    globalThis.removeEventListener('pointercancel', cancel);
  };
}

/**
 * What is in the middle of a round map: `start`, until the map is turned. Another `start` begins
 * again from there. On a map that is not round, or with `isOn` false, it is always `start`.
 */
export function useTurn(
  start: Middle,
  projection: MapProjection,
  isOn: boolean,
  svgRef: { current: SVGSVGElement | null },
): MapTurn {
  const [turned, setTurned] = useState<Kept | null>(null);
  const key = `${projection} ${start.lon} ${start.lat}`;
  const middle = isOn && turned?.key === key ? turned : start;
  const rollRef = useRef<ReturnType<typeof rolling> | null>(null);

  useEffect(() => {
    const [svg, disc] = [svgRef.current, discOf(projection)];
    if (svg === null || disc === undefined || !isOn) return undefined;
    const from = (before: Kept | null): Middle => (before?.key === key ? before : start);
    const roll = rolling(
      (lon, lat) =>
        setTurned((before) => {
          const now = from(before);
          return { key, ...kept(now.lon + lon, now.lat + lat) };
        }),
      ([lon, lat], part) =>
        setTurned((before) => {
          const now = from(before);
          // The short way around
          const [dx, dy] = [wrap(lon - now.lon), lat - now.lat];
          return { key, ...kept(now.lon + dx * part, now.lat + dy * part) };
        }),
    );
    rollRef.current = roll;
    // A place near the middle moves by this much of the radius for a radian
    const near = disc.far(0.001, 1) / 0.001;
    const stop = drags(svg, 180 / Math.PI / (disc.radius * near), roll);
    // A click does what a drag does, for those who cannot drag
    const click = (event: MouseEvent): void => {
      const at = placeAt(projection, middleRef.current, sheetAt(svg, event.clientX, event.clientY));
      if (at !== null) roll.to(at);
    };
    svg.addEventListener('click', click);
    return () => {
      stop();
      roll.stop();
      svg.removeEventListener('click', click);
      rollRef.current = null;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `start` is in `key`; the refs are the same objects every time
  }, [key, isOn]);

  const middleRef = useRef(middle);
  useEffect(() => {
    middleRef.current = middle;
  });

  return {
    middle,
    face: (at) => {
      const place: Place | null = placeAt(projection, middle, at);
      if (place !== null) rollRef.current?.to(place);
    },
  };
}
