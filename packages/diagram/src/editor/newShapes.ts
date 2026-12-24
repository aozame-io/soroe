/** The shapes that are offered: how large a new one is, and what it is made from. */
import type { Box } from '../canvas/geometry';
import type { Size } from '../canvas/view';
import { newShape } from '../file/fresh';
import type { Shape } from '../model';
import type { Params } from '../shapes/form';
import { ON_SIDE } from '../shapes/lanes';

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
};
const STANDARD: Size = { width: 120, height: 60 };
export const sizeOf = (shape: string): Size => SIZES[shape] ?? STANDARD;

/** Offered under a name of their own, though they are another form with its title elsewhere. */
export const LANE_ON_SIDE = 'swimlaneOnSide';
export const formNameOf = (shape: string): string => (shape === LANE_ON_SIDE ? 'swimlane' : shape);
/** The numbers to draw the small picture of a shape by, on which details have to be larger. */
export function iconParams(shape: string): Params {
  if (shape === 'process') return { size: 0.15 };
  if (shape === LANE_ON_SIDE) return { startSize: 70, [ON_SIDE]: 1 };
  return formNameOf(shape) === 'swimlane' ? { startSize: 60 } : {};
}

export function freshShape(shape: string, layer: string, box: Box): Shape {
  const thing = newShape(formNameOf(shape), layer, box);
  return shape === LANE_ON_SIDE
    ? { ...thing, textLook: { ...thing.textLook, sideways: true } }
    : thing;
}
