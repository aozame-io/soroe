/**
 * The map on the page, without a framework: it opens the engine, knows where the map is, and keeps what
 * lies over it (pins, a bubble, where you are) in its place at every step of a move. The components draw
 * those, each with `data-at`, and are told only when there are others to draw.
 */
import { MapError, type OpenMap } from './engine';
import { groupsIn, groupsOf, NEAR, type PinGroup } from './groups';
import { circleSize, isSamePicture, isSameView, readAt, sizeOf } from './placing';
import {
  boundsOf,
  isPoint,
  placeIn,
  rounded,
  shifted,
  viewOf,
  worldOf,
  type GeoPoint,
  type MapView,
  type WorldPoint,
} from './point';
import type { Stage, StageOptions, StageState } from './stageTypes';

/** A single place is shown this near: the streets around it. */
export const STREET = 16;
/** Pins that are to stay apart do so up to this many in sight: each is an element of the page. */
const MOST = 500;
/** Between what has to be in sight and the edge of the map. */
const MARGIN = 56;
const EDGE = 8;

/** How far something has to go to be between the edges. Too long for that, its start is what counts. */
const past = (from: number, to: number, start: number, end: number): number => {
  if (from < start + EDGE) return from - start - EDGE;
  return to > end - EDGE ? Math.min(to - end + EDGE, from - start - EDGE) : 0;
};

export function createStage(host: HTMLElement, over: HTMLElement, options: StageOptions): Stage {
  const { minZoom, maxZoom } = options;
  let places: readonly WorldPoint[] = [];
  let near = NEAR;
  let location: GeoPoint | undefined;
  let { picture } = options;
  let { labels } = options;
  let map: OpenMap | undefined;
  let cancel: (() => void) | undefined;
  /** Somebody chose where the map is: it does not go anywhere by itself any more. */
  let isSettled = options.center !== undefined && options.zoom !== undefined;
  let groups: { zoom: number; near: number; all: PinGroup[] } | undefined;
  let state: StageState = {
    status: 'loading',
    error: undefined,
    credits: undefined,
    hasGap: false,
    groups: [],
    view: { center: { latitude: 0, longitude: 0 }, zoom: 0 },
    size: sizeOf(host),
  };
  let { view } = state;

  /** All the app gave, or the middle it named. Nothing to show is the whole world. */
  const whole = (): MapView => {
    const here = location === undefined ? [] : [worldOf(location)];
    const { size } = state;
    const fit = viewOf([...places, ...here], {
      size,
      padding: Math.min(MARGIN, size.width / 4, size.height / 4),
      maxZoom: Math.min(STREET, maxZoom),
    });
    const center = options.center ?? fit?.center ?? { latitude: 20, longitude: 0 };
    const zoom =
      options.zoom ?? (options.center === undefined ? (fit?.zoom ?? 0) : Math.min(STREET, maxZoom));
    return { center, zoom: Math.min(maxZoom, Math.max(minZoom, zoom)) };
  };

  const grouped = (by: number): PinGroup[] => {
    const zoom = Math.floor(view.zoom);
    if (groups?.zoom !== zoom || groups.near !== by)
      groups = { zoom, near: by, all: groupsOf(places, zoom, by) };
    return groupsIn(groups.all, view, state.size);
  };
  const inSight = (): PinGroup[] => {
    const seen = grouped(near);
    return near === 0 && seen.length > MOST ? grouped(NEAR) : seen;
  };

  const tell = (change: Partial<StageState>): void => {
    state = { ...state, ...change, view };
    options.onState(state);
  };

  const place = (): void => {
    over.querySelectorAll<HTMLElement>('[data-at]').forEach((element) => {
      const [x, y] = placeIn(readAt(element), view, state.size);
      element.style.translate = `${x}px ${y}px`;
      const { meters } = element.dataset;
      if (meters !== undefined && location !== undefined) {
        const wide = circleSize(Number(meters), location, view, state.size);
        element.style.setProperty('--wide', `${wide}px`);
      }
    });
  };

  const look = (next: MapView): void => {
    view = next;
    place();
    const seen = inSight();
    const isSame =
      seen.length === state.groups.length &&
      seen.every(({ key }, index) => key === state.groups[index]?.key);
    if (!isSame) tell({ groups: seen });
  };

  const move = (next: MapView, smooth: boolean): void => {
    const to = { ...next, zoom: Math.min(maxZoom, Math.max(minZoom, next.zoom)) };
    if (isSameView(to, view)) return;
    if (map === undefined) {
      look(to);
      tell({});
    } else map.move(to, { smooth });
  };

  const settleAll = (): void => {
    if (isSettled) return;
    move(whole(), false);
  };

  const goTo = (point: GeoPoint, zoom = view.zoom): void => {
    if (!isPoint(point)) return;
    isSettled = true;
    move({ center: point, zoom }, true);
  };

  const fail = (error: unknown): void => {
    const known = error instanceof MapError ? error : new MapError('map', error);
    cancel?.();
    map = undefined;
    tell({ status: 'error', error: known.kind });
    options.onError(known);
  };

  /** Who pressed the map looks at that place: a pin put there does not send the map elsewhere. */
  const press = (point: GeoPoint): void => {
    isSettled = true;
    options.onPress(point);
  };

  const open = async (): Promise<void> => {
    const asked = picture;
    const gone = new AbortController();
    const isGone = (): boolean => gone.signal.aborted;
    const opening = options.engine.open(host, {
      picture,
      view,
      minZoom,
      maxZoom,
      polite: options.polite,
      labels,
      onView(next, byHand) {
        if (isGone()) return;
        isSettled ||= byHand;
        look(next);
      },
      onRest() {
        if (isGone()) return;
        tell({});
        options.onMove({ ...view, bounds: boundsOf(view, state.size) });
      },
      onPress(point) {
        if (!isGone()) press(point);
      },
      onCredits(credits) {
        if (!isGone()) tell({ credits });
      },
      onError(error) {
        if (!isGone()) fail(error);
      },
      onGap() {
        if (!isGone() && !state.hasGap) tell({ hasGap: true });
      },
    });
    cancel = () => {
      gone.abort();
      opening.cancel();
      host.replaceChildren();
    };
    try {
      const opened = await opening.promise;
      if (isGone()) return;
      map = opened;
      // What changed while it opened
      opened.move(view, { smooth: false });
      if (picture !== asked) opened.setPicture(picture);
      tell({ status: 'ready' });
    } catch (error) {
      if (!isGone()) fail(error);
    }
  };

  const resized = new ResizeObserver(() => {
    const size = sizeOf(host);
    if (size.width === state.size.width && size.height === state.size.height) return;
    tell({ size });
    settleAll();
    look(view);
  });
  resized.observe(host);
  view = whole();
  void open();

  const again = (): void => {
    cancel?.();
    map = undefined;
    tell({ status: 'loading', error: undefined, hasGap: false });
    void open();
  };

  return {
    setPins(next, isGrouped) {
      const by = isGrouped ? NEAR : 0;
      const isSame =
        by === near &&
        next.length === places.length &&
        next.every(({ x, y }, index) => x === places[index]?.x && y === places[index].y);
      if (isSame) return;
      places = next;
      near = by;
      groups = undefined;
      settleAll();
      tell({ groups: inSight() });
    },
    setLocation(next) {
      const before = location;
      location = next !== undefined && isPoint(next) ? next : undefined;
      // The first one, given from the start, is a part of the whole; a later one was asked for
      if (before === undefined && state.status === 'loading' && !isSettled) settleAll();
      else if (location !== undefined) goTo(location, Math.max(view.zoom, STREET - 1));
    },
    setPicture(next) {
      if (isSamePicture(next, picture)) return;
      picture = next;
      if (map === undefined) return;
      tell({ credits: undefined, hasGap: false });
      map.setPicture(next);
    },
    setLabels(next) {
      labels = next;
      map?.setLabels(next);
    },
    goTo,
    spread(members) {
      const own = members.flatMap((index) => places[index] ?? []);
      const [first] = own;
      if (first === undefined || view.zoom >= maxZoom) return false;
      if (own.every(({ x, y }) => x === first.x && y === first.y)) return false;
      const { size } = state;
      const fit = viewOf(own, { size, padding: MARGIN, maxZoom });
      if (fit === undefined) return false;
      isSettled = true;
      // At least one step nearer, so that a press always does something
      move({ center: fit.center, zoom: Math.max(fit.zoom, Math.floor(view.zoom) + 1) }, true);
      return true;
    },
    zoomBy(steps) {
      isSettled = true;
      move({ ...view, zoom: Math.round(view.zoom + steps) }, true);
    },
    reveal(element) {
      const [inner, outer] = [element.getBoundingClientRect(), over.getBoundingClientRect()];
      const x = past(inner.left, inner.right, outer.left, outer.right);
      const y = past(inner.top, inner.bottom, outer.top, outer.bottom);
      if (x !== 0 || y !== 0) move(shifted(view, x, y), true);
    },
    pressMiddle: () => press(rounded(view.center)),
    place,
    now: () => view,
    retry: again,
    destroy() {
      resized.disconnect();
      cancel?.();
      map = undefined;
    },
  };
}
