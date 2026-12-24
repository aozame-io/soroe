/** The device that is drawn around the preview (#ui/deviceShape): which one a viewport is, and how large. */
import {
  type DeviceKind,
  deviceKind,
  type DeviceShape,
  deviceShape,
  deviceSize,
  hasStrip,
} from '#ui/deviceShape';

import type { Parameters } from '../../../types';
import { type Viewport, viewportOptions } from '../../addons';
import type { Size } from './viewportSize';

/** A size of one's own looks like what it is about; a phone stays the phone it was made from. */
function customKind(from: Viewport | undefined, size: Size): DeviceKind {
  const kind = deviceKind(size);
  if (kind !== 'punch' || from === undefined) return kind;
  const before = deviceKind(size, from);
  return hasStrip(before) || before === 'home' ? before : kind;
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
    ? deviceKind(screen, options[value])
    : customKind(options[picked ?? ''], screen);
  return deviceShape(kind, screen);
}

/** How far the device has to shrink to be seen whole in `room`; never larger than life. */
export function fitScale(shape: DeviceShape, room: Size): number {
  const { w, h } = deviceSize(shape);
  return Math.max(0.05, Math.min(1, room.w / w, room.h / h));
}
