/** The signs of flowcharts that are more than a simple figure (forms.ts has the others). */
import { box, cut, ink, lengthOf, type Form } from './form';
import { closed, CLOSE, curve, jump, line, open } from './path';

export const FLOW_FORMS = {
  document: {
    outline(w, h, params) {
      const wave = Math.min(params['size'] ?? 0.3, 1) * h;
      const foot = h - wave / 2;
      return [
        jump(0, 0),
        line(w, 0),
        line(w, foot),
        curve(w * 0.75, foot - wave * 0.75, w * 0.6, foot - wave * 0.2, w / 2, foot),
        curve(w * 0.4, foot + wave * 0.4, w * 0.2, h + wave * 0.15, 0, foot),
        CLOSE,
      ];
    },
    inside: (w, h, params) => ({
      x: 0,
      y: 0,
      width: w,
      height: h * (1 - Math.min(params['size'] ?? 0.3, 1)),
    }),
  },
  process: {
    outline: box,
    on(w, h, params) {
      const bar = cut(params, w, 0.1, 20);
      return [ink(open([bar, 0], [bar, h])), ink(open([w - bar, 0], [w - bar, h]))];
    },
    inside(w, h, params) {
      const bar = cut(params, w, 0.1, 20);
      return { x: bar, y: 0, width: w - 2 * bar, height: h };
    },
  },
  internalStorage: {
    outline: box,
    on(w, h, params) {
      const [x, y] = [lengthOf(params, 'dx', 20, w), lengthOf(params, 'dy', 20, h)];
      return [ink(open([x, 0], [x, h])), ink(open([0, y], [w, y]))];
    },
    inside(w, h, params) {
      const [x, y] = [lengthOf(params, 'dx', 20, w), lengthOf(params, 'dy', 20, h)];
      return { x, y, width: w - x, height: h - y };
    },
  },
  dataStorage: {
    outline(w, h, params) {
      const bow = cut(params, w, 0.1, 20, 1);
      return [
        jump(bow, 0),
        line(w, 0),
        curve(w - bow * 1.33, h * 0.25, w - bow * 1.33, h * 0.75, w, h),
        line(bow, h),
        curve(-bow / 3, h * 0.75, -bow / 3, h * 0.25, bow, 0),
        CLOSE,
      ];
    },
  },
  manualInput: {
    outline(w, h, params) {
      const slope = lengthOf(params, 'size', 30, h);
      return closed([0, slope], [w, 0], [w, h], [0, h]);
    },
    inside(w, h, params) {
      const slope = lengthOf(params, 'size', 30, h);
      return { x: 0, y: slope, width: w, height: h - slope };
    },
  },
  offPageConnector: {
    outline(w, h, params) {
      const tip = Math.min(params['size'] ?? 0.375, 1) * h;
      return closed([0, 0], [w, 0], [w, h - tip], [w / 2, h], [0, h - tip]);
    },
  },
  delay: {
    outline(w, h) {
      const bow = Math.min(w, h / 2);
      return [
        jump(0, 0),
        line(w - bow, 0),
        curve(w + bow / 3, 0, w + bow / 3, h, w - bow, h),
        line(0, h),
        CLOSE,
      ];
    },
  },
  tape: {
    outline(w, h, params) {
      const wave = Math.min(params['size'] ?? 0.4, 1) * h;
      const [top, foot] = [wave / 2, h - wave / 2];
      return [
        jump(0, top),
        curve(w * 0.2, top + wave * 0.6, w * 0.35, top + wave * 0.6, w / 2, top),
        curve(w * 0.65, top - wave * 0.6, w * 0.8, top - wave * 0.6, w, top),
        line(w, foot),
        curve(w * 0.8, foot - wave * 0.6, w * 0.65, foot - wave * 0.6, w / 2, foot),
        curve(w * 0.35, foot + wave * 0.6, w * 0.2, foot + wave * 0.6, 0, foot),
        CLOSE,
      ];
    },
  },
  note: {
    outline(w, h, params) {
      const fold = lengthOf(params, 'size', 30, Math.min(w, h));
      return closed([0, 0], [w - fold, 0], [w, fold], [w, h], [0, h]);
    },
    on(w, h, params) {
      const fold = lengthOf(params, 'size', 30, Math.min(w, h));
      return [{ path: closed([w - fold, 0], [w - fold, fold], [w, fold]), as: 'shade' }];
    },
  },
  card: {
    outline(w, h, params) {
      const corner = lengthOf(params, 'size', 30, Math.min(w, h));
      return closed([corner, 0], [w, 0], [w, h], [0, h], [0, corner]);
    },
  },
} as const satisfies Record<string, Form>;
