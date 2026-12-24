/** A drawing as a picture of its own: to lay over the photo in an export, a mail, a print. */
import { HALO, WIDE } from './area';
import { haloOf } from './look';
import { pathOf, type Shape, textSize } from './shapes';

/** As in ./look.ts, so that the text stands where it was written. */
const LINE_HEIGHT = 1.3;
const HALO_OF_TEXT = 0.15;

const NAMED: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const safe = (text: string): string => text.replaceAll(/[&<>"]/gu, (c) => NAMED[c] ?? c);

function drawn(shape: Shape): string {
  const color = safe(shape.color);
  const halo = haloOf(shape.color);
  if (shape.kind !== 'text') {
    const d = pathOf(shape);
    const path = (stroke: string, width: number): string =>
      `<path d="${d}" stroke="${stroke}" stroke-width="${String(width)}"/>`;
    return path(halo, shape.width + HALO) + path(color, shape.width);
  }
  const [{ x, y }] = shape.points;
  const size = textSize(shape.width);
  const lines = shape.text
    .split('\n')
    .map((line, i) => {
      const middle = (y + (i + 0.5) * size * LINE_HEIGHT).toFixed(1);
      return `<tspan x="${String(x)}" y="${middle}">${safe(line)}</tspan>`;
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
  { width, height }: { width: number; height: number },
): string {
  const high = (height / width) * WIDE;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(WIDE)} ${high.toFixed(1)}" fill="none" stroke-linecap="round" stroke-linejoin="round" font-family="system-ui, sans-serif" font-weight="600" dominant-baseline="central" paint-order="stroke">${shapes.map(drawn).join('')}</svg>`;
}
