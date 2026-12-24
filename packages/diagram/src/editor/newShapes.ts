/** The shapes that are offered: how large a new one is, and what it is made from. */
import type { Box } from '../canvas/geometry';
import type { Size } from '../canvas/view';
import { newShape } from '../file/fresh';
import type { Shape } from '../model';
import type { Params } from '../shapes/form';
import { ON_SIDE } from '../shapes/lanes';
import { DEVICES } from '../shapes/networkForms';
import { BPMN_SHAPES, paramsFor } from './bpmnShapes';

const SIZES: Readonly<Record<string, Size>> = {
  ellipse: { width: 120, height: 80 },
  doubleEllipse: { width: 120, height: 80 },
  rhombus: { width: 80, height: 80 },
  triangle: { width: 60, height: 80 },
  hexagon: { width: 120, height: 80 },
  cylinder: { width: 60, height: 80 },
  cloud: { width: 120, height: 80 },
  document: { width: 120, height: 80 },
  internalStorage: { width: 80, height: 80 },
  dataStorage: { width: 100, height: 80 },
  offPageConnector: { width: 80, height: 80 },
  delay: { width: 80, height: 40 },
  tape: { width: 120, height: 100 },
  note: { width: 80, height: 100 },
  card: { width: 80, height: 100 },
  cube: { width: 120, height: 80 },
  callout: { width: 120, height: 80 },
  person: { width: 30, height: 60 },
  text: { width: 60, height: 30 },
  line: { width: 160, height: 10 },
  swimlane: { width: 200, height: 200 },
  swimlaneOnSide: { width: 320, height: 120 },
  table: { width: 180, height: 120 },
  titledTable: { width: 180, height: 150 },
  laneTable: { width: 280, height: 240 },
  umlClass: { width: 120, height: 80 },
  terminator: { width: 120, height: 40 },
  multiDocument: { width: 120, height: 80 },
  display: { width: 120, height: 60 },
  orEllipse: { width: 60, height: 60 },
  sumEllipse: { width: 60, height: 60 },
  collate: { width: 60, height: 60 },
  sortShape: { width: 80, height: 80 },
  star: { width: 80, height: 80 },
  cross: { width: 80, height: 80 },
  corner: { width: 80, height: 80 },
  tee: { width: 80, height: 80 },
  curlyBracket: { width: 20, height: 120 },
  message: { width: 60, height: 40 },
  singleArrow: { width: 100, height: 60 },
  doubleArrow: { width: 100, height: 60 },
  module: { width: 120, height: 60 },
  folder: { width: 120, height: 80 },
  umlFrame: { width: 300, height: 200 },
  umlLifeline: { width: 100, height: 300 },
  umlBoundary: { width: 100, height: 80 },
  umlControl: { width: 70, height: 80 },
  umlEntity: { width: 80, height: 80 },
  umlDestroy: { width: 30, height: 30 },
};
const STANDARD: Size = { width: 120, height: 60 };
export const sizeOf = (shape: string): Size =>
  SIZES[shape] ?? BPMN_SHAPES[shape]?.size ?? DEVICES[shape]?.size ?? STANDARD;

/** Offered under a name of their own, though they are another form with its title elsewhere. */
export const LANE_ON_SIDE = 'swimlaneOnSide';
const ROUNDED = 'roundedRectangle';
const FORM_OF: Readonly<Record<string, string>> = {
  [LANE_ON_SIDE]: 'swimlane',
  [ROUNDED]: 'rectangle',
};
export const isRounded = (shape: string): boolean => shape === ROUNDED;
export const formNameOf = (shape: string): string =>
  FORM_OF[shape] ?? BPMN_SHAPES[shape]?.form ?? shape;
const ROUND = paramsFor({ rectStyle: 'rounded' });
/** The numbers to draw the small picture of a shape by, on which details have to be larger. */
export function iconParams(shape: string): Params {
  const bpmn = BPMN_SHAPES[shape];
  // So small, the sign of a task is all that can be seen of it
  if (bpmn !== undefined) return { ...bpmn.params, ...ROUND, markerSize: 40, size: 14 };
  if (shape === 'process') return { size: 0.15 };
  if (shape === LANE_ON_SIDE) return { startSize: 70, [ON_SIDE]: 1 };
  if (shape === 'umlLifeline') return { size: 90 };
  if (shape === 'umlFrame') return { width: 140, height: 90 };
  if (shape === 'module') return { jettyWidth: 36, jettyHeight: 14 };
  return formNameOf(shape) === 'swimlane' ? { startSize: 60 } : {};
}

export function freshShape(shape: string, layer: string, box: Box): Shape {
  const thing = newShape(formNameOf(shape), layer, box);
  const bpmn = BPMN_SHAPES[shape];
  if (bpmn !== undefined) return { ...thing, params: { ...thing.params, ...bpmn.params } };
  if (isRounded(shape)) return { ...thing, look: { ...thing.look, rounded: true } };
  return shape === LANE_ON_SIDE
    ? { ...thing, textLook: { ...thing.textLook, sideways: true } }
    : thing;
}
