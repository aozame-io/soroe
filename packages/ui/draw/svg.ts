/** A drawing as a picture of its own: to lay over the photo in an export, a mail, a print. */
import { HALO, WIDE } from './area';
import { haloOf } from './look';
import { pathOf, type Point, type Shape, textSize } from './shapes';

/** As in ./look.ts, so that the text stands where it was written. */
const LINE_HEIGHT = 1.3;
const HALO_OF_TEXT = 0.15;

const NAMED: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const safe = (text: unknown): string => String(text).replaceAll(/[&<>"]/gu, (c) => NAMED[c] ?? c);

/** A drawing may come from what others saved: only its types say that a number is one. */
const number = (value: unknown): number => {
  const read = Number(value);
  return Number.isFinite(read) ? read : 0;
};
/** A name, `#…` or `rgb(…)`. A `url(…)` would have the picture load something; the escapes of CSS can hide one. */
const colorOf = (value: unknown): string => {
  const color = String(value);
  return /^[\w\s#%(),./+-]+$/u.test(color) && !/url/iu.test(color) ? color : '#000000';
};

function cleaned(shape: Shape): Shape {
  const place = ({ x, y }: Point): Point => ({ x: number(x), y: number(y) });
  const style = { color: colorOf(shape.color), width: number(shape.width) };
  if (shape.kind !== 'text') return { ...shape, ...style, points: shape.points.map(place) };
  const [from, to] = shape.points;
  return { ...shape, ...style, points: [place(from), place(to)] };
}

function drawn(given: Shape): string {
  const shape = cleaned(given);
  const { color } = shape;
  const halo = haloOf(color);
  if (shape.kind !== 'text') {
    const d = pathOf(shape);
    const path = (stroke: string, width: number): string =>
      `<path d="${d}" stroke="${stroke}" stroke-width="${String(width)}"/>`;
    return path(halo, shape.width + HALO) + path(color, shape.width);
  }
  const [{ x, y }] = shape.points;
  const size = textSize(shape.width);
  const lines = safe(shape.text)
    .split('\n')
    .map((line, i) => {
      const middle = (y + (i + 0.5) * size * LINE_HEIGHT).toFixed(1);
      return `<tspan x="${String(x)}" y="${middle}">${line}</tspan>`;
    })
    .join('');
  return `<text xml:space="preserve" font-size="${String(size)}" fill="${color}" stroke="${halo}" stroke-width="${(size * HALO_OF_TEXT).toFixed(1)}">${lines}</text>`;
}

/**
 * The shapes of a drawing over an area as an SVG picture, as wide as `width` pixels and as high as
 * `height`: the size of the photo it was drawn on.
 */
export function drawingSvg(
  shapes: readonly Shape[],
  size: { width: number; height: number },
): string {
  const width = number(size.width);
  const height = number(size.height);
  const high = number((height / width) * WIDE);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(WIDE)} ${high.toFixed(1)}" fill="none" stroke-linecap="round" stroke-linejoin="round" font-family="system-ui, sans-serif" font-weight="600" dominant-baseline="central" paint-order="stroke">${shapes.map(drawn).join('')}</svg>`;
}
