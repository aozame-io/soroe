/**
 * `@soroe/soroe/viewport`: the device lists Storybook exports from `storybook/viewport`, to use in
 * `parameters.viewport.options`.
 *
 *   import { INITIAL_VIEWPORTS } from '@soroe/soroe/viewport';
 *   parameters: { viewport: { options: INITIAL_VIEWPORTS } }
 */
import type { DeviceName, Viewport } from './shared/viewport/options';

export { MINIMAL_VIEWPORTS, type DeviceName, type Viewport } from './shared/viewport/options';
/** Soroe's own, longer list: the devices of the default menu. */
export { DEVICE_VIEWPORTS } from './shared/viewport/devices';

/** All that Storybook's list has are iPhones, iPads and phones with Android. */
const nameOf = (name: string): DeviceName => {
  if (name.startsWith('iPhone')) return 'iphone';
  return name.startsWith('iPad') ? 'ipad' : 'android';
};

const device = (
  name: string,
  width: number,
  height: number,
  type: 'mobile' | 'tablet',
): Viewport => ({
  name,
  styles: { width: `${String(width)}px`, height: `${String(height)}px` },
  type,
  device: nameOf(name),
});

/** Real devices, with the ids and sizes of Storybook's list. Soroe adds what the browser says it is. */
export const INITIAL_VIEWPORTS = {
  iphone5: device('iPhone 5', 320, 568, 'mobile'),
  iphone6: device('iPhone 6', 375, 667, 'mobile'),
  iphone6p: device('iPhone 6 Plus', 414, 736, 'mobile'),
  iphone8p: device('iPhone 8 Plus', 414, 736, 'mobile'),
  iphonex: device('iPhone X', 375, 812, 'mobile'),
  iphonexr: device('iPhone XR', 414, 896, 'mobile'),
  iphonexsmax: device('iPhone XS Max', 414, 896, 'mobile'),
  iphonese2: device('iPhone SE (2nd generation)', 375, 667, 'mobile'),
  iphone12mini: device('iPhone 12 mini', 375, 812, 'mobile'),
  iphone12: device('iPhone 12', 390, 844, 'mobile'),
  iphone12promax: device('iPhone 12 Pro Max', 428, 926, 'mobile'),
  iphoneSE3: device('iPhone SE 3rd generation', 375, 667, 'mobile'),
  iphone13: device('iPhone 13', 390, 844, 'mobile'),
  iphone13pro: device('iPhone 13 Pro', 390, 844, 'mobile'),
  iphone13promax: device('iPhone 13 Pro Max', 428, 926, 'mobile'),
  iphone14: device('iPhone 14', 390, 844, 'mobile'),
  iphone14pro: device('iPhone 14 Pro', 393, 852, 'mobile'),
  iphone14promax: device('iPhone 14 Pro Max', 430, 932, 'mobile'),
  ipad: device('iPad', 768, 1024, 'tablet'),
  ipad10p: device('iPad Pro 10.5-in', 834, 1112, 'tablet'),
  ipad11p: device('iPad Pro 11-in', 834, 1194, 'tablet'),
  ipad12p: device('iPad Pro 12.9-in', 1024, 1366, 'tablet'),
  galaxys5: device('Galaxy S5', 360, 640, 'mobile'),
  galaxys9: device('Galaxy S9', 360, 740, 'mobile'),
  nexus5x: device('Nexus 5X', 412, 660, 'mobile'),
  nexus6p: device('Nexus 6P', 412, 732, 'mobile'),
  pixel: device('Pixel', 540, 960, 'mobile'),
  pixelxl: device('Pixel XL', 720, 1280, 'mobile'),
} satisfies Record<string, Viewport>;
