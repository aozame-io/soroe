/** Real devices for the viewport tool. Their sizes are in the design system, whose `DeviceFrame` has them too. */
import { devices, deviceType } from '#ui/devices';

import type { Viewport } from './addons';

/** The devices as `parameters.viewport.options` takes them. */
export const DEVICE_VIEWPORTS: Record<string, Viewport> = Object.fromEntries(
  devices.map(({ id, name, group, width, height }) => {
    const styles = { width: `${String(width)}px`, height: `${String(height)}px` };
    return [id, { name, styles, type: deviceType(group), group }];
  }),
);
