/** How what lies over the map says where it belongs, and what is the same map and the same view. */
import type { MapPicture } from './engine';
import {
  metersPerPixel,
  placeIn,
  type GeoPoint,
  type MapSize,
  type MapView,
  type WorldPoint,
} from './point';
import type { StageState } from './stageTypes';

export const sizeOf = (element: Element): MapSize => ({
  width: element.clientWidth,
  height: element.clientHeight,
});

/** `data-at` of what lies over the map: its place on the flat world. */
export const atOf = ({ x, y }: WorldPoint): string => `${x} ${y}`;

/** The place at the time of the draw. The stage keeps it right from then on. */
export function translateOf(at: WorldPoint, { view, size }: StageState): string {
  const [x, y] = placeIn(at, view, size);
  return `${x}px ${y}px`;
}

export function readAt(element: HTMLElement): WorldPoint {
  const [x = 0, y = 0] = (element.dataset['at'] ?? '').split(' ').map(Number);
  return { x, y };
}

/** How wide a circle of so many meters is. 0 when it would be far larger than the map: it tells nothing then. */
export function circleSize(meters: number, at: GeoPoint, view: MapView, size: MapSize): number {
  const wide = (2 * meters) / metersPerPixel(at.latitude, view.zoom);
  return wide > 8 * Math.max(size.width, size.height) ? 0 : wide;
}

/**
 * Going where the map is already would be told as a move, to an app that may draw anew for it and send the
 * map there again, and so on.
 */
export const isSameView = (a: MapView, b: MapView): boolean =>
  Math.abs(a.center.latitude - b.center.latitude) < 1e-7 &&
  Math.abs(a.center.longitude - b.center.longitude) < 1e-7 &&
  Math.abs(a.zoom - b.zoom) < 1e-5;

/** The same map, also when the app writes it anew each time it draws. A style is compared as an object. */
export function isSamePicture(a: MapPicture, b: MapPicture): boolean {
  if ('style' in a || 'style' in b) return 'style' in a && 'style' in b && a.style === b.style;
  const { credit: _a, ...from } = a;
  const { credit: _b, ...to } = b;
  return JSON.stringify(from) === JSON.stringify(to);
}
