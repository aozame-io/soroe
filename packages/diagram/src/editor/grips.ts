/** What is taken hold of over the drawing: a sign with room around it to hit it by. */
import type { Point } from '../canvas/geometry';
import { mark, type Mark } from '../canvas/marks';

export const reachOf = (touch: boolean): number => (touch ? 14 : 8);

export function grip(at: Point, attrs: Mark['attrs'], touch: boolean, shape: Mark): Mark {
  const reach = reachOf(touch);
  return mark('g', attrs, [
    mark('rect', {
      x: at.x - reach,
      y: at.y - reach,
      width: 2 * reach,
      height: 2 * reach,
      fill: 'transparent',
      'pointer-events': 'all',
    }),
    shape,
  ]);
}
