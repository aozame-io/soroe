/** Real devices for the viewport tool. Their sizes are in the design system, whose `DeviceFrame` has them too. */
import { type Device, devices } from '#ui/devices';

import type { Viewport } from './addons';

/** What the viewports of Storybook call the devices of a group. */
function typeOf(group: Device['group']): 'desktop' | 'tablet' | 'mobile' {
  if (group === 'Laptops' || group === 'Monitors') return 'desktop';
  return group === 'iPad' || group === 'Other tablets' ? 'tablet' : 'mobile';
}

/** The devices as `parameters.viewport.options` takes them. */
export const DEVICE_VIEWPORTS: Record<string, Viewport> = Object.fromEntries(
  devices.map(({ id, name, group, width, height }) => {
    const styles = { width: `${String(width)}px`, height: `${String(height)}px` };
    return [id, { name, styles, type: typeOf(group), group }];
  }),
);
