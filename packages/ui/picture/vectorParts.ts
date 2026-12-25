/** Small parts of the vector export (./vector.ts): numbers, colors, text escaping and rounded boxes. */
import type { Skipped } from './skipped';

export type Box = { x: number; y: number; w: number; h: number };

/** What the writers of one picture share. */
export type Sheet = {
  /** Where the picture's left top corner is on the page. */
  left: number;
  top: number;
  defs: string[];
  /** Images to put in as data URLs once the walk is over (`href="\u0000n\u0000"`). */
  images: string[];
  /** What could not be drawn. */
  skipped: Set<Skipped>;
  nextId: () => string;
};

export const n = (value: number): string => String(Math.round(value * 100) / 100);

export const esc = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    // oxlint-disable-next-line no-control-regex -- XML 1.0 refuses these characters
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/gu, '');

export const px = (value: string): number => Number.parseFloat(value) || 0;

export type Paint = { color: string; opacity: number };

let pen: CanvasRenderingContext2D | null | undefined;
const paints = new Map<string, Paint | undefined>();

/**
 * A CSS color as `#rrggbb` and an opacity, which every SVG reader knows (a computed color may be
 * `oklch(…)` or `color(srgb …)`). Nothing for a color that paints nothing.
 */
export function paintOf(css: string): Paint | undefined {
  if (paints.has(css)) return paints.get(css);
  pen ??= document.createElement('canvas').getContext('2d');
  let paint: Paint | undefined;
  if (pen !== null) {
    pen.fillStyle = '#000';
    pen.fillStyle = css;
    const text = pen.fillStyle;
    const parts = /^rgba?\((?<list>[^)]+)\)$/u.exec(text)?.groups?.['list']?.split(',').map(Number);
    if (text.startsWith('#')) paint = { color: text, opacity: 1 };
    else if (parts !== undefined) {
      const [r = 0, g = 0, b = 0, a = 1] = parts;
      const hex = [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
      paint = { color: `#${hex}`, opacity: a };
    }
  }
  if (paint?.opacity === 0) paint = undefined;
  paints.set(css, paint);
  return paint;
}

export const fill = (paint: Paint): string =>
  `fill="${paint.color}"${paint.opacity < 1 ? ` fill-opacity="${n(paint.opacity)}"` : ''}`;

export const stroke = (paint: Paint, width: number): string =>
  `fill="none" stroke="${paint.color}" stroke-width="${n(width)}"${
    paint.opacity < 1 ? ` stroke-opacity="${n(paint.opacity)}"` : ''
  }`;

/** Splits `a, fn(b, c), d` at the commas (or spaces) that are outside brackets. */
export function splitTop(text: string, at: ',' | ' '): string[] {
  const parts: string[] = [];
  let depth = 0;
  let part = '';
  text.split('').forEach((ch) => {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (ch === at && depth === 0) {
      if (part.trim() !== '') parts.push(part.trim());
      part = '';
    } else part += ch;
  });
  if (part.trim() !== '') parts.push(part.trim());
  return parts;
}

/** The four corners, clockwise from the left top one, each as its horizontal and vertical radius. */
export type Radii = [number, number][];

const size = (part: string, of: number): number =>
  part.endsWith('%') ? (px(part) / 100) * of : px(part);

/** The corner radii of an element's border box, made smaller where two of them would overlap (as CSS does). */
export function radiiOf(cs: CSSStyleDeclaration, { w, h }: Box): Radii {
  const corners = [
    cs.borderTopLeftRadius,
    cs.borderTopRightRadius,
    cs.borderBottomRightRadius,
    cs.borderBottomLeftRadius,
  ].map((value): [number, number] => {
    const [a = '0', b = a] = value.split(' ');
    return [size(a, w), size(b, h)];
  });
  const [tl = [0, 0], tr = [0, 0], br = [0, 0], bl = [0, 0]] = corners;
  const sums = [
    [tl[0] + tr[0], w],
    [bl[0] + br[0], w],
    [tl[1] + bl[1], h],
    [tr[1] + br[1], h],
  ];
  const scale = Math.min(1, ...sums.map(([sum = 0, side = 0]) => (sum > 0 ? side / sum : 1)));
  return corners.map(([a, b]): [number, number] => [a * scale, b * scale]);
}

/** The radii of a box that lies `by` inside (or, negative, outside) the one with `radii`. */
export const inset = (radii: Radii, by: number): Radii =>
  radii.map(([a, b]): [number, number] => [
    a === 0 ? 0 : Math.max(0, a - by),
    b === 0 ? 0 : Math.max(0, b - by),
  ]);

export const grow = ({ x, y, w, h }: Box, by: number): Box => ({
  x: x - by,
  y: y - by,
  w: Math.max(0, w + by * 2),
  h: Math.max(0, h + by * 2),
});

/** A box with rounded corners as an SVG element without its closing `/>`: a `<rect` where that is enough. */
export function shape({ x, y, w, h }: Box, radii: Radii): string {
  const [tl = [0, 0], tr = [0, 0], br = [0, 0], bl = [0, 0]] = radii;
  const same = radii.every(([a, b]) => a === tl[0] && b === tl[1]);
  if (same) {
    const round = tl[0] > 0 ? ` rx="${n(tl[0])}" ry="${n(tl[1])}"` : '';
    return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${round}`;
  }
  const arc = ([a, b]: [number, number], toX: number, toY: number): string =>
    a > 0 && b > 0 ? `A${n(a)} ${n(b)} 0 0 1 ${n(toX)} ${n(toY)}` : `L${n(toX)} ${n(toY)}`;
  const d = [
    `M${n(x + tl[0])} ${n(y)}`,
    `L${n(x + w - tr[0])} ${n(y)}`,
    arc(tr, x + w, y + tr[1]),
    `L${n(x + w)} ${n(y + h - br[1])}`,
    arc(br, x + w - br[0], y + h),
    `L${n(x + bl[0])} ${n(y + h)}`,
    arc(bl, x, y + h - bl[1]),
    `L${n(x)} ${n(y + tl[1])}`,
    arc(tl, x + tl[0], y),
    'Z',
  ].join('');
  return `<path d="${d}"`;
}

/** An image of the page, to be read and put in as a data URL (`loadImages`). */
export function imageRef(sheet: Sheet, url: string): string {
  let at = sheet.images.indexOf(url);
  if (at === -1) at = sheet.images.push(url) - 1;
  return `\u0000${String(at)}\u0000`;
}
