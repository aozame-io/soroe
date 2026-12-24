/** The other signs of flowcharts: flowForms.ts has those that are used most. */
import { cut, ink, lengthOf, type Form } from './form';
import { closed, CLOSE, curve, ellipse, jump, line, open, type Path } from './path';

/** A sheet of paper with a wave at its foot, with its corner at a place. */
const sheet = (x: number, y: number, w: number, h: number): Path => [
  jump(x, y),
  line(x + w, y),
  line(x + w, y + h * 0.9),
  curve(x + w * 0.65, y + h * 0.7, x + w * 0.4, y + h * 1.12, x, y + h * 0.95),
  CLOSE,
];

export const FLOW_SIGNS = {
  terminator: {
    outline(w, h) {
      const bow = Math.min(w, h) / 2;
      const by = bow * 0.5523;
      return [
        jump(bow, 0),
        line(w - bow, 0),
        curve(w - bow + by, 0, w, h / 2 - by, w, h / 2),
        curve(w, h / 2 + by, w - bow + by, h, w - bow, h),
        line(bow, h),
        curve(bow - by, h, 0, h / 2 + by, 0, h / 2),
        curve(0, h / 2 - by, bow - by, 0, bow, 0),
        CLOSE,
      ];
    },
  },
  multiDocument: {
    outline(w, h) {
      const [x, y] = [w * 0.05, h * 0.08];
      return closed(
        [0, 2 * y],
        [x, 2 * y],
        [x, y],
        [2 * x, y],
        [2 * x, 0],
        [w, 0],
        [w, h * 0.75],
        [w - x, h * 0.78],
        [w - x, h * 0.83],
        [w - 2 * x, h * 0.86],
        [w - 2 * x, h * 0.9],
        [0, h * 0.95],
      );
    },
    on(w, h) {
      const [x, y] = [w * 0.05, h * 0.08];
      const [wide, high] = [w - 2 * x, h - 2 * y];
      return [2, 1, 0].map((i) => ({
        path: sheet(i * x, (2 - i) * y, wide, high),
        as: 'paper' as const,
      }));
    },
    inside: (w, h) => ({ x: 0, y: h * 0.16, width: w * 0.9, height: h * 0.6 }),
  },
  manualOperation: {
    outline: (w, h) => closed([0, 0], [w, 0], [w * 0.8, h], [w * 0.2, h]),
    inside: (w, h) => ({ x: w * 0.1, y: 0, width: w * 0.8, height: h }),
  },
  display: {
    outline(w, h, params) {
      const side = cut(params, w, 0.25, 20);
      const bow = Math.min(w * 0.2, h / 2);
      return [
        jump(0, h / 2),
        line(side, 0),
        line(w - bow, 0),
        curve(w + bow / 3, 0, w + bow / 3, h, w - bow, h),
        line(side, h),
        CLOSE,
      ];
    },
  },
  loopLimit: {
    outline(w, h, params) {
      const corner = lengthOf(params, 'size', 20, Math.min(w / 2, h));
      return closed([corner, 0], [w - corner, 0], [w, corner], [w, h], [0, h], [0, corner]);
    },
  },
  collate: { outline: (w, h) => closed([0, 0], [w, 0], [0, h], [w, h]) },
  sortShape: {
    outline: (w, h) => closed([w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]),
    on: (w, h) => [ink(open([0, h / 2], [w, h / 2]))],
  },
  orEllipse: {
    outline: (w, h) => ellipse(0, 0, w, h),
    on: (w, h) => [ink(open([0, h / 2], [w, h / 2])), ink(open([w / 2, 0], [w / 2, h]))],
  },
  sumEllipse: {
    outline: (w, h) => ellipse(0, 0, w, h),
    on(w, h) {
      const [x, y] = [w * 0.1464, h * 0.1464];
      return [ink(open([x, y], [w - x, h - y])), ink(open([w - x, y], [x, h - y]))];
    },
  },
} as const satisfies Record<string, Form>;
