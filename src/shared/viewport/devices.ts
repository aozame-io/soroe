/** Real devices for the viewport tool. Their sizes are in the design system, whose `DeviceFrame` has them too. */
import { type Device, devices } from '#ui/devices';

import type { DeviceName, Viewport } from './options';

/** What the viewports of Storybook call the devices of a group. */
function typeOf(group: Device['group']): 'desktop' | 'tablet' | 'mobile' {
  if (group === 'Laptops' || group === 'Monitors') return 'desktop';
  return group === 'iPad' || group === 'Other tablets' ? 'tablet' : 'mobile';
}

const MAC = /^(?:Mac|Studio Display)/u;

/** What a browser on it says it is. */
function nameOf({ name, group }: Device): DeviceName {
  if (group === 'iPhone') return 'iphone';
  if (group === 'iPad') return 'ipad';
  // An open foldable is still the phone that it is when closed
  if (group === 'Android phones' || group === 'Foldables') return 'android';
  if (group === 'Other tablets')
    return name.startsWith('Surface') ? 'windows-tablet' : 'android-tablet';
  return MAC.test(name) ? 'mac' : 'windows';
}

/** The devices as `parameters.viewport.options` takes them. */
export const DEVICE_VIEWPORTS: Record<string, Viewport> = Object.fromEntries(
  devices.map((device) => {
    const { id, name, group, width, height } = device;
    const styles = { width: `${String(width)}px`, height: `${String(height)}px` };
    return [id, { name, styles, type: typeOf(group), group, device: nameOf(device) }];
  }),
);
