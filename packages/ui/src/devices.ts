/**
 * Real devices, for `DeviceFrame` and for the viewport tool of the catalog: the size of the whole
 * screen in CSS pixels, upright for phones and tablets. A browser's own bars take some of it.
 *
 * Checked in December 2026 against several lists that agree on them: Apple's table of screen sizes in
 * points, the devices of Chrome DevTools and Playwright, and the panel's pixels divided by its
 * density. Where the lists differ, Chrome DevTools wins; a device without an agreed size is left out.
 * An id that Storybook's `INITIAL_VIEWPORTS` has means the same device here.
 */
import { deviceKind, type DeviceKind } from './deviceShape';

/** In the order of a menu. */
const DEVICE_GROUPS = [
  'iPhone',
  'Android phones',
  'Foldables',
  'iPad',
  'Other tablets',
  'Laptops',
  'Monitors',
] as const;
export type DeviceGroup = (typeof DEVICE_GROUPS)[number];

type Row = readonly [id: string, name: string, width: number, height: number];

const ROWS = {
  iPhone: [
    ['iphone18promax', 'iPhone 18 Pro Max', 440, 956],
    ['iphone18pro', 'iPhone 18 Pro', 402, 874],
    ['iphoneair', 'iPhone Air', 420, 912],
    ['iphone17promax', 'iPhone 17 Pro Max', 440, 956],
    ['iphone17pro', 'iPhone 17 Pro', 402, 874],
    ['iphone17', 'iPhone 17', 402, 874],
    ['iphone17e', 'iPhone 17e', 390, 844],
    ['iphone16promax', 'iPhone 16 Pro Max', 440, 956],
    ['iphone16pro', 'iPhone 16 Pro', 402, 874],
    ['iphone16plus', 'iPhone 16 Plus', 430, 932],
    ['iphone16', 'iPhone 16', 393, 852],
    ['iphone16e', 'iPhone 16e', 390, 844],
    ['iphone15promax', 'iPhone 15 Pro Max', 430, 932],
    ['iphone15pro', 'iPhone 15 Pro', 393, 852],
    ['iphone15plus', 'iPhone 15 Plus', 430, 932],
    ['iphone15', 'iPhone 15', 393, 852],
    ['iphone14promax', 'iPhone 14 Pro Max', 430, 932],
    ['iphone14pro', 'iPhone 14 Pro', 393, 852],
    ['iphone14plus', 'iPhone 14 Plus', 428, 926],
    ['iphone14', 'iPhone 14', 390, 844],
    ['iphone13promax', 'iPhone 13 Pro Max', 428, 926],
    ['iphone13pro', 'iPhone 13 Pro', 390, 844],
    ['iphone13', 'iPhone 13', 390, 844],
    ['iphone13mini', 'iPhone 13 mini', 375, 812],
    ['iphone12', 'iPhone 12', 390, 844],
    ['iphone11', 'iPhone 11', 414, 896],
    ['iphoneSE3', 'iPhone SE (3rd generation)', 375, 667],
  ],
  'Android phones': [
    ['pixel11proxl', 'Pixel 11 Pro XL', 448, 997],
    ['pixel11pro', 'Pixel 11 Pro', 427, 952],
    ['pixel11', 'Pixel 11', 412, 924],
    ['pixel10proxl', 'Pixel 10 Pro XL', 448, 997],
    ['pixel10pro', 'Pixel 10 Pro', 427, 952],
    ['pixel10', 'Pixel 10', 412, 924],
    ['pixel9pro', 'Pixel 9 Pro', 427, 952],
    ['pixel9', 'Pixel 9', 412, 924],
    ['pixel8pro', 'Pixel 8 Pro', 448, 997],
    ['pixel8', 'Pixel 8', 412, 915],
    ['pixel8a', 'Pixel 8a', 412, 915],
    ['pixel7', 'Pixel 7', 412, 915],
    ['galaxys26ultra', 'Galaxy S26 Ultra', 412, 891],
    ['galaxys26', 'Galaxy S26', 360, 780],
    ['galaxys25', 'Galaxy S25', 360, 780],
    ['galaxys24ultra', 'Galaxy S24 Ultra', 384, 832],
    ['galaxys24', 'Galaxy S24', 360, 780],
    ['galaxys22', 'Galaxy S22', 360, 780],
    ['galaxys21', 'Galaxy S21', 360, 800],
    ['galaxya55', 'Galaxy A55', 360, 800],
    ['galaxya51', 'Galaxy A51', 412, 914],
  ],
  Foldables: [
    ['galaxyzflip7', 'Galaxy Z Flip 7', 360, 840],
    ['galaxyzflip6', 'Galaxy Z Flip 6', 360, 880],
    ['galaxyzfold6', 'Galaxy Z Fold 6', 412, 968],
    ['galaxyzfold6open', 'Galaxy Z Fold 6 (open)', 744, 860],
    ['galaxyzfold5', 'Galaxy Z Fold 5', 344, 882],
    ['galaxyzfold5open', 'Galaxy Z Fold 5 (open)', 690, 829],
    ['pixel9profold', 'Pixel 9 Pro Fold', 412, 922],
    ['pixel9profoldopen', 'Pixel 9 Pro Fold (open)', 836, 842],
  ],
  iPad: [
    ['ipadpro13', 'iPad Pro 13-inch', 1032, 1376],
    ['ipad12p', 'iPad Pro 12.9-inch', 1024, 1366],
    ['ipadpro11m4', 'iPad Pro 11-inch (M4, M5)', 834, 1210],
    ['ipad11p', 'iPad Pro 11-inch (to 2022)', 834, 1194],
    ['ipadair13', 'iPad Air 13-inch', 1024, 1366],
    ['ipadair11', 'iPad Air 11-inch', 820, 1180],
    ['ipad11', 'iPad 11-inch', 820, 1180],
    ['ipad102', 'iPad 10.2-inch', 810, 1080],
    ['ipadmini83', 'iPad mini 8.3-inch', 744, 1133],
  ],
  'Other tablets': [
    ['galaxytabs7', 'Galaxy Tab S7', 800, 1280],
    ['galaxytabs4', 'Galaxy Tab S4', 712, 1138],
    ['surfacepro10', 'Surface Pro 10', 960, 1440],
    ['surfacepro7', 'Surface Pro 7', 912, 1368],
  ],
  Laptops: [
    ['macbookpro16', 'MacBook Pro 16-inch', 1728, 1117],
    ['macbookpro14', 'MacBook Pro 14-inch', 1512, 982],
    ['macbookair15', 'MacBook Air 15-inch', 1710, 1107],
    ['macbookair13', 'MacBook Air 13-inch', 1470, 956],
    ['laptopfhd125', 'Laptop, Full HD at 125%', 1536, 864],
    ['laptopwxgaplus', 'Laptop, WXGA+', 1440, 900],
    ['laptophd', 'Laptop, HD', 1366, 768],
    ['laptopwxga', 'Laptop, WXGA', 1280, 800],
  ],
  Monitors: [
    ['monitorhdplus', 'HD+', 1600, 900],
    ['monitorfhd', 'Full HD', 1920, 1080],
    ['studiodisplay', 'Studio Display', 2560, 1440],
    ['monitorqhd', 'QHD', 2560, 1440],
    ['monitoruwqhd', 'UWQHD', 3440, 1440],
    ['monitor4k', '4K UHD', 3840, 2160],
  ],
} as const satisfies Record<DeviceGroup, readonly Row[]>;

/** The id of a device in the list: `iphone18pro`. */
export type DeviceId = (typeof ROWS)[DeviceGroup][number][0];

export type Device = {
  id: DeviceId;
  /** Its name in the shops: `iPhone 18 Pro`. */
  name: string;
  group: DeviceGroup;
  /** What it is drawn as. */
  kind: DeviceKind;
  /** The whole screen in CSS pixels, upright for phones and tablets. */
  width: number;
  height: number;
};

/** What the viewports of Storybook call the devices of a group. */
export const deviceType = (group: DeviceGroup): 'desktop' | 'tablet' | 'mobile' => {
  if (group === 'Laptops' || group === 'Monitors') return 'desktop';
  return group === 'iPad' || group === 'Other tablets' ? 'tablet' : 'mobile';
};

/** All of them, the devices of a group beside each other and the newest first. */
export const devices: readonly Device[] = DEVICE_GROUPS.flatMap((group) =>
  ROWS[group].map(([id, name, width, height]) => ({
    id,
    name,
    group,
    kind: deviceKind({ w: width, h: height }, { name, group, type: deviceType(group) }),
    width,
    height,
  })),
);
