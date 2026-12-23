/**
 * Where a color lies on each shape to choose it in, and the color at a place. Places go from 0 to 1
 * across the square that holds the shape: `x` to the right, `y` down.
 */
import { hexOf, type Hsv } from './color';

export type Point = { x: number; y: number };
export type Shape = 'plane' | 'disc' | 'triangle' | 'ring';

const unit = (n: number): number => Math.min(Math.max(n, 0), 1);
const RADIANS = Math.PI / 180;

/** How much of the width the ring of hues takes on each side, and the middle of it. */
const RING = 0.12;
const RING_MIDDLE = 0.5 - RING / 2;

/** The corners of the triangle: all of the hue at the top, white and black below. */
const HUE: Point = { x: 0.5, y: 0 };
const WHITE: Point = { x: 0.5 - Math.sqrt(3) / 4, y: 0.75 };
const BLACK: Point = { x: 0.5 + Math.sqrt(3) / 4, y: 0.75 };

/** The hue that a place points to from the middle: 0 at the top, then clockwise. */
const hueAt = ({ x, y }: Point): number => (Math.atan2(x - 0.5, 0.5 - y) / RADIANS + 360) % 360;
const around = (hue: number, radius: number): Point => ({
  x: 0.5 + radius * Math.sin(hue * RADIANS),
  y: 0.5 - radius * Math.cos(hue * RADIANS),
});

export function pointOf(shape: Shape, { h, s, v }: Hsv): Point {
  if (shape === 'plane') return { x: s / 100, y: 1 - v / 100 };
  if (shape === 'disc') return around(h, s / 200);
  if (shape === 'ring') return around(h, RING_MIDDLE);
  const [hue, white, black] = [(v / 100) * (s / 100), (v / 100) * (1 - s / 100), 1 - v / 100];
  return {
    x: hue * HUE.x + white * WHITE.x + black * BLACK.x,
    y: hue * HUE.y + white * WHITE.y + black * BLACK.y,
  };
}

/** How much of each corner is in a place, brought into the triangle: hue, white, black. */
function shares({ x, y }: Point): [number, number, number] {
  const whole = (WHITE.y - BLACK.y) * (HUE.x - BLACK.x) + (BLACK.x - WHITE.x) * (HUE.y - BLACK.y);
  const hue = ((WHITE.y - BLACK.y) * (x - BLACK.x) + (BLACK.x - WHITE.x) * (y - BLACK.y)) / whole;
  const white = ((BLACK.y - HUE.y) * (x - BLACK.x) + (HUE.x - BLACK.x) * (y - BLACK.y)) / whole;
  const inside = [Math.max(hue, 0), Math.max(white, 0), Math.max(1 - hue - white, 0)] as const;
  const sum = inside[0] + inside[1] + inside[2];
  return [inside[0] / sum, inside[1] / sum, inside[2] / sum];
}

/**
 * The color at a place. What the shape does not say stays as it was: the brightness on the disc, the
 * hue in the triangle, and the saturation at its black corner, where every saturation is black.
 */
export function colorAt(shape: Shape, point: Point, was: Hsv): Hsv {
  if (shape === 'plane') return { ...was, s: unit(point.x) * 100, v: (1 - unit(point.y)) * 100 };
  if (shape === 'ring') return { ...was, h: hueAt(point) };
  if (shape === 'disc') {
    const radius = Math.hypot(point.x - 0.5, point.y - 0.5);
    // The middle is white for every hue
    return { ...was, h: radius === 0 ? was.h : hueAt(point), s: unit(radius * 2) * 100 };
  }
  const [hue, white] = shares(point);
  const v = hue + white;
  return { ...was, s: v === 0 ? was.s : (hue / v) * 100, v: v * 100 };
}

/** Whether a place is on the ring, with some room around it for a finger. */
export function isOnRing({ x, y }: Point): boolean {
  const radius = Math.hypot(x - 0.5, y - 0.5);
  return radius >= 0.5 - RING - 0.02 && radius <= 0.52;
}

const FULL = ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ff0000'];
const HUES = `conic-gradient(${FULL.join(', ')})`;
const EIGHTHS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

/** The picture of a shape as a CSS `background`, for the hue and the brightness of a color. */
export function faceOf(shape: Shape, { h, v }: Hsv): string {
  const full = hexOf({ h, s: 100, v: 100 });
  if (shape === 'ring') return HUES;
  if (shape === 'plane') {
    return `linear-gradient(to top, #000000, transparent), linear-gradient(to right, #ffffff, ${full})`;
  }
  if (shape === 'disc') {
    const dark = `rgb(0 0 0 / ${String(Number((1 - v / 100).toFixed(3)))})`;
    return `linear-gradient(${dark}, ${dark}), radial-gradient(closest-side, #ffffff, transparent), ${HUES}`;
  }
  // From the black corner, the colors of the side across fan out; then it darkens toward the corner
  const fan = EIGHTHS.map((eighth) => {
    const s = eighth / 8;
    const angle = Math.atan2((Math.sqrt(3) / 2) * s, 1 - s / 2) / RADIANS;
    return `${hexOf({ h, s: s * 100, v: 100 })} ${angle.toFixed(2)}deg`;
  });
  const at = `${(BLACK.x * 100).toFixed(2)}% ${String(BLACK.y * 100)}%`;
  return `linear-gradient(300deg, #000000 13.4%, transparent 68.3%), conic-gradient(from 270deg at ${at}, ${fan.join(', ')})`;
}
