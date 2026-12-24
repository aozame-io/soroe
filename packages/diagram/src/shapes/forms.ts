/**
 * The forms that can be drawn, each from its size and a few numbers. They are common signs of flowcharts and other
 * diagrams, drawn here from their description; the names of the numbers are those of `.drawio` files, so that a form
 * from there is bent in the same way.
 */
import type { Point } from '../canvas/geometry';
import { BPMN_FORMS } from './bpmnForms';
import { FIGURES } from './figures';
import { FLOW_FORMS } from './flowForms';
import { FLOW_SIGNS } from './flowSigns';
import { box, cut, ink, lengthOf, type Form, type Params } from './form';
import { ON_SIDE, titleOf } from './lanes';
import { NETWORK_FORMS } from './networkForms';
import { closed, CLOSE, curve, ellipse, jump, line, open, roundedCorners, type Path } from './path';
import { UML_FORMS } from './umlForms';

const cylinder: Form = {
  outline(w, h, params) {
    const lid = lengthOf(params, 'size', 15, h / 2);
    return [
      jump(0, lid),
      curve(0, -lid / 3, w, -lid / 3, w, lid),
      line(w, h - lid),
      curve(w, h + lid / 3, 0, h + lid / 3, 0, h - lid),
      CLOSE,
    ];
  },
  on(w, h, params) {
    const lid = lengthOf(params, 'size', 15, h / 2);
    return [ink([jump(0, lid), curve(0, lid * (7 / 3), w, lid * (7 / 3), w, lid)])];
  },
  inside(w, h, params) {
    const lid = lengthOf(params, 'size', 15, h / 2);
    return { x: 0, y: Math.min(lid * 2, h / 2), width: w, height: Math.max(h - lid * 2, h / 2) };
  },
};

const swimlane: Form = {
  outline: box,
  on(w, h, params) {
    const title = titleOf(w, h, params);
    return [
      ink(params[ON_SIDE] === 1 ? open([title, 0], [title, h]) : open([0, title], [w, title])),
    ];
  },
  inside(w, h, params) {
    const title = titleOf(w, h, params);
    const size = params[ON_SIDE] === 1 ? { width: title, height: h } : { width: w, height: title };
    return { x: 0, y: 0, ...size };
  },
};

export const FORMS = {
  rectangle: { outline: box },
  text: { outline: box },
  image: { outline: box },
  group: { outline: box },
  swimlane,
  table: swimlane,
  tableRow: swimlane,
  partialRectangle: { outline: box },
  ellipse: { outline: (w, h) => ellipse(0, 0, w, h) },
  doubleEllipse: {
    outline: (w, h) => ellipse(0, 0, w, h),
    on(w, h) {
      const gap = Math.min(4, w / 5, h / 5);
      return [ink(ellipse(gap, gap, w - 2 * gap, h - 2 * gap))];
    },
  },
  rhombus: { outline: (w, h) => closed([w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]) },
  triangle: {
    outline: (w, h) => closed([0, 0], [w, h / 2], [0, h]),
    inside: (w, h) => ({ x: 0, y: h / 4, width: w * 0.75, height: h / 2 }),
  },
  hexagon: {
    outline(w, h, params) {
      const side = cut(params, w, 0.25, 20);
      return closed([side, 0], [w - side, 0], [w, h / 2], [w - side, h], [side, h], [0, h / 2]);
    },
  },
  parallelogram: {
    outline(w, h, params) {
      const lean = cut(params, w, 0.2, 20, 1);
      return closed([lean, 0], [w, 0], [w - lean, h], [0, h]);
    },
  },
  trapezoid: {
    outline(w, h, params) {
      const lean = cut(params, w, 0.2, 20);
      return closed([lean, 0], [w - lean, 0], [w, h], [0, h]);
    },
  },
  step: {
    outline(w, h, params) {
      const tip = cut(params, w, 0.2, 20, 1);
      return closed([0, 0], [w - tip, 0], [w, h / 2], [w - tip, h], [0, h], [tip, h / 2]);
    },
  },
  cylinder,
  cloud: {
    outline: (w, h) => [
      jump(w * 0.24, h * 0.86),
      curve(w * 0.03, h * 0.94, -w * 0.05, h * 0.55, w * 0.13, h * 0.48),
      curve(-w * 0.01, h * 0.2, w * 0.2, h * 0.02, w * 0.34, h * 0.18),
      curve(w * 0.4, -h * 0.07, w * 0.64, -h * 0.05, w * 0.67, h * 0.14),
      curve(w * 0.86, h * 0.03, w * 0.99, h * 0.22, w * 0.88, h * 0.42),
      curve(w * 1.05, h * 0.55, w * 0.98, h * 0.88, w * 0.76, h * 0.85),
      curve(w * 0.68, h * 1.03, w * 0.35, h * 1.05, w * 0.24, h * 0.86),
      CLOSE,
    ],
    inside: (w, h) => ({ x: w * 0.12, y: h * 0.16, width: w * 0.76, height: h * 0.68 }),
  },
  cube: {
    outline(w, h, params) {
      const deep = lengthOf(params, 'size', 20, Math.min(w, h));
      return closed([0, 0], [w - deep, 0], [w, deep], [w, h], [deep, h], [0, h - deep]);
    },
    on(w, h, params) {
      const deep = lengthOf(params, 'size', 20, Math.min(w, h));
      const sides = closed(
        [0, 0],
        [w - deep, 0],
        [w, deep],
        [deep, deep],
        [deep, h],
        [0, h - deep],
      );
      return [{ path: sides, as: 'shade' }, ink(open([0, 0], [deep, deep]))];
    },
    inside(w, h, params) {
      const deep = lengthOf(params, 'size', 20, Math.min(w, h));
      return { x: deep, y: deep, width: w - deep, height: h - deep };
    },
  },
  callout: {
    outline(w, h, params) {
      const foot = h - lengthOf(params, 'size', 30, h);
      const from = Math.min(1, Math.max(0, params['position'] ?? 0.5)) * w;
      const tip = Math.min(1, Math.max(0, params['position2'] ?? 0.5)) * w;
      const base = lengthOf(params, 'base', 20, w - from);
      return closed(
        [0, 0],
        [w, 0],
        [w, foot],
        [from + base, foot],
        [tip, h],
        [from, foot],
        [0, foot],
      );
    },
    inside: (w, h, params) => ({
      x: 0,
      y: 0,
      width: w,
      height: h - lengthOf(params, 'size', 30, h),
    }),
  },
  person: {
    outline: box,
    on: (w, h) => [
      { path: ellipse(w / 4, 0, w / 2, h / 4), as: 'paper' },
      ink(open([w / 2, h / 4], [w / 2, (h * 2) / 3])),
      ink(open([0, h / 3], [w, h / 3])),
      ink(open([0, h], [w / 2, (h * 2) / 3], [w, h])),
    ],
  },
  line: {
    outline: (w, h) => open([0, h / 2], [w, h / 2]),
  },
  ...FLOW_FORMS,
  ...FLOW_SIGNS,
  ...FIGURES,
  ...UML_FORMS,
  ...BPMN_FORMS,
  ...NETWORK_FORMS,
} as const satisfies Record<string, Form>;

/** Forms whose edge is not drawn: they are only what lies in them. */
export const BARE: ReadonlySet<string> = new Set([
  'person',
  'image',
  'group',
  'curlyBracket',
  'umlFrame',
  'umlLifeline',
  'umlDestroy',
]);
/** Forms that are straight all around, whose corners can be rounded. */
const CORNERED: ReadonlySet<string> = new Set([
  'rectangle',
  'text',
  'swimlane',
  'table',
  'rhombus',
  'triangle',
  'hexagon',
  'parallelogram',
  'trapezoid',
  'step',
  'card',
  'process',
  'internalStorage',
  'callout',
  'loopLimit',
  'manualOperation',
  'star',
  'cross',
  'corner',
  'tee',
  'message',
  'singleArrow',
  'doubleArrow',
]);
export const canRound = (shape: string): boolean =>
  CORNERED.has(shape) || !Object.hasOwn(FORMS, shape);

/** The form of that name; a rectangle for one that we do not know. */
export function formOf(shape: string): Form {
  const known: Readonly<Record<string, Form>> = FORMS;
  return (Object.hasOwn(known, shape) ? known[shape] : undefined) ?? FORMS.rectangle;
}

/** How round the corners are, in the percent of a file: of the shorter side, and at most half of it. */
export function radiusOf(width: number, height: number, params: Params): number {
  const part = Math.min(50, Math.max(0, params['arcSize'] ?? 15)) / 100;
  return Math.min(width, height) * part;
}
export const rounded = (outline: Path, radius: number): Path =>
  roundedCorners(
    outline.flatMap((move): Point[] => (move.by === 'close' ? [] : [move.to])),
    radius,
  );
