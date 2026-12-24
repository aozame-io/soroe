/** The signs of UML. */
import { box, ink, lengthOf, type Form, type Params } from './form';
import { closed, ellipse, jump, line, open, type Path } from './path';

/** The number of the form that says that the tab of a folder is on its right. A file has a word for it. */
export const TAB_ON_RIGHT = 'tabOnRight';

function plugs(w: number, h: number, params: Params) {
  const [wide, high] = [
    lengthOf(params, 'jettyWidth', 20, w),
    lengthOf(params, 'jettyHeight', 10, h / 4),
  ];
  const upper = Math.min(high, h - high);
  return { wide, high, upper, lower: Math.min(upper + 2 * high, h - high), x: wide / 2 };
}
const tab = (w: number, h: number, params: Params): { wide: number; high: number } => ({
  wide: lengthOf(params, 'tabWidth', 60, w),
  high: lengthOf(params, 'tabHeight', 20, h),
});
const tag = (w: number, h: number, params: Params): { wide: number; high: number } => ({
  wide: lengthOf(params, 'width', 60, w),
  high: lengthOf(params, 'height', 30, h),
});
/** How high the head of a lifeline is. */
export const headOf = (h: number, params: Params): number => lengthOf(params, 'size', 40, h);

function dashed(x: number, from: number, to: number): Path {
  // However long it is, it has not more than some hundred dashes
  const step = Math.max(8, (to - from) / 200);
  const count = Math.max(0, Math.ceil((to - from) / step));
  return Array.from({ length: count }, (_, i) => from + i * step).flatMap((y) => [
    jump(x, y),
    line(x, Math.min(to, y + step / 2)),
  ]);
}

export const UML_FORMS = {
  module: {
    outline(w, h, params) {
      const { high, upper, lower, x } = plugs(w, h, params);
      return closed(
        [x, 0],
        [w, 0],
        [w, h],
        [x, h],
        [x, lower + high],
        [0, lower + high],
        [0, lower],
        [x, lower],
        [x, upper + high],
        [0, upper + high],
        [0, upper],
        [x, upper],
      );
    },
    on(w, h, params) {
      const { wide, high, upper, lower, x } = plugs(w, h, params);
      return [upper, lower].map((y) =>
        ink(open([x, y], [wide, y], [wide, y + high], [x, y + high])),
      );
    },
    inside(w, h, params) {
      const { wide } = plugs(w, h, params);
      return { x: wide, y: 0, width: w - wide, height: h };
    },
  },
  folder: {
    outline(w, h, params) {
      const { wide, high } = tab(w, h, params);
      return params[TAB_ON_RIGHT] === 1
        ? closed([w - wide, 0], [w, 0], [w, h], [0, h], [0, high], [w - wide, high])
        : closed([0, 0], [wide, 0], [wide, high], [w, high], [w, h], [0, h]);
    },
    on(w, h, params) {
      const { wide, high } = tab(w, h, params);
      return [
        ink(
          params[TAB_ON_RIGHT] === 1
            ? open([w - wide, high], [w, high])
            : open([0, high], [wide, high]),
        ),
      ];
    },
    inside(w, h, params) {
      const { high } = tab(w, h, params);
      return { x: 0, y: high, width: w, height: h - high };
    },
  },
  umlFrame: {
    outline: box,
    on(w, h, params) {
      const { wide, high } = tag(w, h, params);
      const bevel = Math.min(10, wide, high);
      return [
        ink(box(w, h)),
        {
          path: closed([0, 0], [wide, 0], [wide, high - bevel], [wide - bevel, high], [0, high]),
          as: 'paper',
        },
      ];
    },
    inside(w, h, params) {
      const { wide, high } = tag(w, h, params);
      return { x: 0, y: 0, width: wide, height: high };
    },
  },
  umlLifeline: {
    outline: box,
    // Around the head, and from there down to its foot: in one stroke
    edge(w, h, params) {
      const head = headOf(h, params);
      const [x, y] = [w / 2, head];
      return open([x, h], [x, y], [0, y], [0, 0], [w, 0], [w, y], [x, y]);
    },
    on(w, h, params) {
      const head = headOf(h, params);
      return [{ path: box(w, head), as: 'paper' }, ink(dashed(w / 2, head, h))];
    },
    inside: (w, h, params) => ({ x: 0, y: 0, width: w, height: headOf(h, params) }),
  },
  umlBoundary: {
    outline: (w, h) => ellipse(w / 6, 0, (w * 5) / 6, h),
    on: (w, h) => [ink(open([0, h / 4], [0, (h * 3) / 4])), ink(open([0, h / 2], [w / 6, h / 2]))],
    inside: (w, h) => ({ x: w / 6, y: 0, width: (w * 5) / 6, height: h }),
  },
  umlControl: {
    outline: (w, h) => ellipse(0, h / 8, w, (h * 7) / 8),
    on: (w, h) => [ink(open([w * 0.625, 0], [w * 0.4, h / 8], [w * 0.625, h / 4]))],
    inside: (w, h) => ({ x: 0, y: h / 8, width: w, height: (h * 7) / 8 }),
  },
  umlEntity: {
    outline: (w, h) => ellipse(0, 0, w, h),
    on: (w, h) => [ink(open([w / 8, h], [(w * 7) / 8, h]))],
  },
  umlDestroy: {
    outline: box,
    on: (w, h) => [ink(open([0, 0], [w, h])), ink(open([w, 0], [0, h]))],
  },
} as const satisfies Record<string, Form>;
