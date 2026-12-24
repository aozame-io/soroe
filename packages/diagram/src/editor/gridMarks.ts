/** The lines of the grid behind the drawing, which are never nearer to each other than the eye can tell. */
import { mark, type Mark } from '../canvas/marks';
import type { View } from '../canvas/view';

/** One in four is stronger. */
const WIDE = 4;

const lines = (step: number, count: number, long: number): string =>
  Array.from({ length: count }, (_, i) => {
    const at = String(i * step);
    return `M${at} 0 V${String(long)} M0 ${at} H${String(long)}`;
  }).join(' ');

/** `id` is that of the pattern, which has to be another one for each drawing on a page. */
export function gridMarks({ x, y, scale }: View, size: number, id: string): Mark[] {
  let step = size * scale;
  while (step < 8) step *= 2;
  const wide = step * WIDE;
  const place = {
    x: -((x * scale) % wide),
    y: -((y * scale) % wide),
    width: wide,
    height: wide,
  };
  const pattern = mark('pattern', { id, patternUnits: 'userSpaceOnUse', ...place }, [
    mark('path', { d: lines(step, WIDE, wide), 'data-part': 'grid' }),
    mark('path', { d: lines(wide, 1, wide), 'data-part': 'grid-wide' }),
  ]);
  return [
    mark('defs', {}, [pattern], 'defs'),
    mark('rect', { width: '100%', height: '100%', fill: `url(#${id})` }, [], 'grid'),
  ];
}
