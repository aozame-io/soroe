/** The device that is drawn around the preview (`#ui/devices`): which one a viewport is, and how large. */
import {
  type DeviceAngle,
  type DeviceKind,
  deviceKind,
  type DeviceShape,
  deviceShape,
} from '#ui/devices';

import type { Parameters } from '../../../shared/types';
import { type Viewport, viewportOptions } from '../../../shared/viewport/options';
import type { Size } from './viewportSize';

export const FRONT: DeviceAngle = { x: 0, y: 0 };

export const isFront = ({ x, y }: DeviceAngle): boolean => x === 0 && y === 0;

const PHONES: ReadonlySet<DeviceKind> = new Set(['island', 'notch', 'punch', 'home']);

/** Najimu's names for the sides. */
const sidesOf = ({ w, h }: Size): { width: number; height: number } => ({ width: w, height: h });

/** A size of one's own looks like what it is about; a phone stays the phone it was made from. */
function customKind(from: Viewport | undefined, size: Size): DeviceKind {
  const kind = deviceKind(sidesOf(size));
  if (kind !== 'punch' || from === undefined) return kind;
  const before = deviceKind(sidesOf(size), from);
  return PHONES.has(before) ? before : kind;
}

/**
 * The device for the viewport `value` at the size it has on screen. `picked` is the last one chosen
 * from the menu, where a size of one's own started.
 */
export function viewportDevice(
  value: string,
  picked: string | undefined,
  screen: Size,
  parameters: Parameters,
): DeviceShape {
  const options = viewportOptions(parameters);
  const kind = Object.hasOwn(options, value)
    ? deviceKind(sidesOf(screen), options[value])
    : customKind(options[picked ?? ''], screen);
  return deviceShape(kind, sidesOf(screen));
}

/** How far a device or a bare screen has to shrink to be seen whole in `room`; never larger than life. */
export function fitScale(shape: Pick<DeviceShape, 'width' | 'height'>, room: Size): number {
  return Math.max(0.05, Math.min(1, room.w / shape.width, room.h / shape.height));
}
