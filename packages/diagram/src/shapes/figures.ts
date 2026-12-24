/** Figures that belong to no kind of diagram, and wide arrows. */
import { ink, lengthOf, type Form, type Params } from './form';
import { closed, curve, jump, line, open, type Path } from './path';

const part = (params: Params, name: string, standard: number): number =>
  Math.min(1, Math.max(0, params[name] ?? standard));

/** The points of a star, from the top around, in a box that it fills. */
function star(w: number, h: number): Path {
  const spots = Array.from({ length: 10 }, (_, i): [number, number] => {
    const [turn, far] = [(Math.PI * i) / 5, i % 2 === 0 ? 1 : 0.382];
    return [Math.sin(turn) * far, -Math.cos(turn) * far];
  });
  // The lowest points of a star in a circle are higher than the circle is
  const [wide, high] = [2 * Math.sin((Math.PI * 2) / 5), 1 + Math.cos(Math.PI / 5)];
  return closed(...spots.map(([x, y]) => [w / 2 + (x / wide) * w, ((y + 1) / high) * h] as const));
}

export const FIGURES = {
  star: {
    outline: star,
    inside: (w, h) => ({ x: w * 0.25, y: h * 0.35, width: w * 0.5, height: h * 0.4 }),
  },
  cross: {
    outline(w, h, params) {
      const arm = Math.min(w, h) * part(params, 'size', 0.2);
      const [x, y] = [(w - arm) / 2, (h - arm) / 2];
      return closed(
        [x, 0],
        [w - x, 0],
        [w - x, y],
        [w, y],
        [w, h - y],
        [w - x, h - y],
        [w - x, h],
        [x, h],
        [x, h - y],
        [0, h - y],
        [0, y],
        [x, y],
      );
    },
  },
  corner: {
    outline(w, h, params) {
      const [x, y] = [lengthOf(params, 'dx', 20, w), lengthOf(params, 'dy', 20, h)];
      return closed([0, 0], [w, 0], [w, y], [x, y], [x, h], [0, h]);
    },
    inside: (w, h, params) => ({ x: 0, y: 0, width: w, height: lengthOf(params, 'dy', 20, h) }),
  },
  tee: {
    outline(w, h, params) {
      const [wide, y] = [lengthOf(params, 'dx', 20, w), lengthOf(params, 'dy', 20, h)];
      const x = (w - wide) / 2;
      return closed([0, 0], [w, 0], [w, y], [w - x, y], [w - x, h], [x, h], [x, y], [0, y]);
    },
    inside: (w, h, params) => ({ x: 0, y: 0, width: w, height: lengthOf(params, 'dy', 20, h) }),
  },
  curlyBracket: {
    outline: (w, h) => closed([0, 0], [w, 0], [w, h], [0, h]),
    on(w, h, params) {
      const x = w * part(params, 'size', 0.5);
      const bow = Math.min(x, w - x, h / 4);
      return [
        ink([
          jump(w, 0),
          line(x + bow, 0),
          curve(x + bow / 2, 0, x, bow / 2, x, bow),
          line(x, h / 2 - bow),
          curve(x, h / 2 - bow / 2, x - bow / 2, h / 2, x - bow, h / 2),
          line(0, h / 2),
          line(x - bow, h / 2),
          curve(x - bow / 2, h / 2, x, h / 2 + bow / 2, x, h / 2 + bow),
          line(x, h - bow),
          curve(x, h - bow / 2, x + bow / 2, h, x + bow, h),
          line(w, h),
        ]),
      ];
    },
  },
  message: {
    outline: (w, h) => closed([0, 0], [w, 0], [w, h], [0, h]),
    on: (w, h) => [ink(open([0, 0], [w / 2, h / 2], [w, 0]))],
  },
  singleArrow: {
    outline(w, h, params) {
      const y = (h * (1 - part(params, 'arrowWidth', 0.3))) / 2;
      const x = w * (1 - part(params, 'arrowSize', 0.2));
      return closed([0, y], [x, y], [x, 0], [w, h / 2], [x, h], [x, h - y], [0, h - y]);
    },
  },
  doubleArrow: {
    outline(w, h, params) {
      const y = (h * (1 - part(params, 'arrowWidth', 0.3))) / 2;
      const x = w * Math.min(0.5, part(params, 'arrowSize', 0.2));
      return closed(
        [0, h / 2],
        [x, 0],
        [x, y],
        [w - x, y],
        [w - x, 0],
        [w, h / 2],
        [w - x, h],
        [w - x, h - y],
        [x, h - y],
        [x, h],
      );
    },
  },
} as const satisfies Record<string, Form>;
