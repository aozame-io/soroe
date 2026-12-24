/**
 * The device drawn around a screen: which kind it is, and how much room it takes. The shapes are
 * Soroe's own simple ones (../jsx/deviceArt.tsx), not those of a product. A device never covers what is
 * on its screen and never changes its size: the camera of a phone sits in a strip of its own above it.
 *
 * All numbers are CSS pixels of the device, before it is scaled.
 */
export type Size = { w: number; h: number };

export type DeviceKind =
  /** A phone by what is above its screen: a pill, a notch, a round camera, or a home button below. */
  'island' | 'notch' | 'punch' | 'home' | 'tablet' | 'laptop' | 'monitor';

export type Insets = { top: number; right: number; bottom: number; left: number };

export type DeviceShape = {
  kind: DeviceKind;
  /** What the device goes around. */
  screen: Size;
  /** A phone or a tablet on its side: drawn upright, then turned to the left. */
  isTurned: boolean;
  /** What the device takes on each side of the screen, as it is seen. */
  insets: Insets;
  /** Corners of the screen, clockwise from the top left. */
  corners: [number, number, number, number];
};

/** A box with round corners, from the top of the device. */
export type Slab = { x: number; w: number; h: number; round: number; depth: number };

const NOTCH = /^iPhone (?:X|11|12|13|14(?: Plus)?$|16e|17e)/u;
const HOME = /^iPhone (?:[5-8]|SE)/u;

/** Up to this width a device is a phone; up to the next, a tablet. For sizes without a type. */
const PHONE_WIDTH = 600;
const TABLET_WIDTH = 1100;

/** What is known of a device besides its size. */
export type DeviceAbout = {
  name?: string | undefined;
  type?: string | undefined;
  group?: string | undefined;
};

/** What a screen of this size is drawn as. */
export function deviceKind(size: Size, { name = '', type, group }: DeviceAbout = {}): DeviceKind {
  if (HOME.test(name)) return 'home';
  if (NOTCH.test(name)) return 'notch';
  if (name.startsWith('iPhone')) return 'island';
  const isWide = size.w >= size.h;
  if (group === 'Laptops') return isWide ? 'laptop' : 'monitor';
  const short = Math.min(size.w, size.h);
  // An open foldable is a phone by its type, but it has the shape of a tablet
  if (type === 'mobile') return short < PHONE_WIDTH ? 'punch' : 'tablet';
  if (type === 'tablet') return 'tablet';
  if (type === 'desktop') return 'monitor';
  if (short < PHONE_WIDTH) return 'punch';
  return short < TABLET_WIDTH && !(isWide && size.w > 1.5 * size.h) ? 'tablet' : 'monitor';
}

/** The keyboard half of a laptop and the foot of a monitor, below the screen. */
export const LAPTOP = { side: 18, top: 24, below: 22, base: 28, overhang: 0.08 };
export const MONITOR = { side: 18, below: 18, stand: 0.16 };

const around = (side: number, top: number, bottom: number, round: number) => ({
  top,
  right: side,
  bottom,
  left: side,
  round,
});

const HANDHELD = {
  island: around(16, 66, 14, 46),
  notch: around(18, 56, 16, 36),
  punch: around(14, 52, 14, 30),
  home: around(18, 90, 90, 0),
  tablet: around(30, 30, 30, 16),
};

/** The room around an upright screen, and the radius of the screen's corners. */
function upright(kind: DeviceKind, { w, h }: Size): Insets & { round: number } {
  if (kind === 'laptop') {
    const side = LAPTOP.side + Math.round(w * LAPTOP.overhang);
    return around(side, LAPTOP.top, LAPTOP.below + LAPTOP.base, 0);
  }
  if (kind === 'monitor')
    return around(MONITOR.side, MONITOR.side, MONITOR.below + Math.round(h * MONITOR.stand), 0);
  return HANDHELD[kind];
}

/** Phones with a camera strip above the screen: the screen is only rounded at the other end. */
export const hasStrip = (kind: DeviceKind): boolean =>
  kind === 'island' || kind === 'notch' || kind === 'punch';

/** `screen` as it is seen: a phone or a tablet that is wider than high lies on its side. */
export function deviceShape(kind: DeviceKind, screen: Size): DeviceShape {
  const isTurned = kind !== 'laptop' && kind !== 'monitor' && screen.w > screen.h;
  const u = upright(kind, isTurned ? { w: screen.h, h: screen.w } : screen);
  const top = hasStrip(kind) ? 0 : u.round;
  return {
    kind,
    screen,
    isTurned,
    // On its side, what was above the screen is on the left
    insets: isTurned
      ? { top: u.right, right: u.bottom, bottom: u.left, left: u.top }
      : { top: u.top, right: u.right, bottom: u.bottom, left: u.left },
    corners: isTurned ? [top, u.round, u.round, top] : [top, top, u.round, u.round],
  };
}

/** The part of a device that has a thickness: the lid of a laptop, a monitor without its foot. */
export function slab({ kind, screen, insets, corners }: DeviceShape): Slab {
  const w = screen.w + insets.left + insets.right;
  const h = screen.h + insets.top + insets.bottom;
  if (kind === 'laptop') {
    const x = insets.left - LAPTOP.side;
    return { x, w: screen.w + 2 * LAPTOP.side, h: h - LAPTOP.base, round: 20, depth: 14 };
  }
  if (kind === 'monitor')
    return { x: 0, w, h: insets.top + screen.h + MONITOR.below, round: 14, depth: 40 };
  const round = kind === 'home' ? 52 : corners[2] + Math.min(insets.right, insets.bottom);
  return { x: 0, w, h, round, depth: kind === 'tablet' ? 16 : 24 };
}

/** The whole device, with what is around the screen. */
export const deviceSize = ({ screen, insets }: DeviceShape): Size => ({
  w: screen.w + insets.left + insets.right,
  h: screen.h + insets.top + insets.bottom,
});
