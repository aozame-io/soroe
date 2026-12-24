/** A lane as it is drawn: its title filled, and the rest open, so that a press there means what lies in it. */
import { mark, type Mark } from '../canvas/marks';
import { box, type Params } from '../shapes/form';
import { rounded } from '../shapes/forms';
import { laneRadius, ON_SIDE, paramsOf, titleOf } from '../shapes/lanes';
import { CLOSE, closed, pathText, roundedCorners, type Path } from '../shapes/path';
import { drawnSize, settled, type Placed } from '../shapes/place';

export function titlePath(width: number, height: number, params: Params, radius: number): Path {
  const title = titleOf(width, height, params);
  const isOnSide = params[ON_SIDE] === 1;
  if (title >= (isOnSide ? width : height)) return outlineOf(width, height, radius);
  const corners = isOnSide
    ? ([
        [title, 0],
        [0, 0],
        [0, height],
        [title, height],
      ] as const)
    : ([
        [0, title],
        [0, 0],
        [width, 0],
        [width, title],
      ] as const);
  return partPath(corners, radius);
}
/** What lies below the title, or beside it. */
export function bodyPath(width: number, height: number, params: Params, radius: number): Path {
  const title = titleOf(width, height, params);
  const isOnSide = params[ON_SIDE] === 1;
  if (title === 0) return outlineOf(width, height, radius);
  return partPath(
    isOnSide
      ? [
          [title, 0],
          [width, 0],
          [width, height],
          [title, height],
        ]
      : [
          [0, title],
          [0, height],
          [width, height],
          [width, title],
        ],
    radius,
  );
}
/** Only the two corners at the edge of the lane are round. */
const partPath = (corners: readonly (readonly [number, number])[], radius: number): Path =>
  radius === 0
    ? closed(...corners)
    : [
        ...roundedCorners(
          corners.map(([x, y]) => ({ x, y })),
          radius,
          false,
        ),
        CLOSE,
      ];
export const outlineOf = (width: number, height: number, radius: number): Path =>
  radius === 0 ? box(width, height) : rounded(box(width, height), radius);

type Paint = { readonly fill: string; readonly pen: Mark['attrs']; readonly live: boolean };

export function laneMarks({ shape, box: place }: Placed, { fill, pen, live }: Paint): Mark[] {
  const [width, height] = drawnSize(shape, place);
  const params = paramsOf(shape);
  const radius = shape.look.rounded ? laneRadius(width, height, params) : 0;
  const all = pathText(settled(shape, place, outlineOf(width, height, radius)));
  const title = pathText(settled(shape, place, titlePath(width, height, params, radius)));
  return [
    ...(shape.look.body === undefined
      ? []
      : [
          mark('path', {
            d: pathText(settled(shape, place, bodyPath(width, height, params, radius))),
            fill: shape.look.body,
            'pointer-events': live ? 'none' : undefined,
          }),
        ]),
    mark('path', { d: title, fill, 'pointer-events': live ? 'all' : undefined }),
    mark('path', { d: all, fill: 'none', ...pen, 'pointer-events': live ? 'stroke' : undefined }),
  ];
}
