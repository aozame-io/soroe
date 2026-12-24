/** Lanes: containers with a title, on top of them or on their left side. */
import type { Shape } from '../model';
import { lengthOf, type Params } from './form';

/** The number of the form that says that the title is on the left side. A file says it by the way the text runs. */
export const ON_SIDE = 'onSide';
const TITLE = 23;
/** The same of a table that does not say how large its title is. */
const TABLE_TITLE = 40;
/** Tables and their rows are lanes too: a title, and room for others. */
const LANES: ReadonlySet<string> = new Set(['swimlane', 'table', 'tableRow']);

export const isLane = (shape: Shape): boolean => LANES.has(shape.shape);
export const hasSideTitle = (shape: Shape): boolean => isLane(shape) && shape.textLook.sideways;

/** The numbers that a shape is drawn by. */
export function paramsOf(shape: Shape): Params {
  const params =
    shape.shape === 'table' ? { startSize: TABLE_TITLE, ...shape.params } : shape.params;
  return hasSideTitle(shape) ? { ...params, [ON_SIDE]: 1 } : params;
}

/** How high the title is, or how wide when it is on the side. */
export const titleOf = (width: number, height: number, params: Params): number =>
  lengthOf(params, 'startSize', TITLE, params[ON_SIDE] === 1 ? width : height);

/** How round the corners of a lane are: they follow the title, so that a large lane has no large corners. */
export function laneRadius(width: number, height: number, params: Params): number {
  const title = titleOf(width, height, params);
  const part = Math.min(50, Math.max(0, params['arcSize'] ?? 15)) / 100;
  return Math.min(title / 2, title * part * 3);
}

/** A lane that is folded is as large as its title. */
export function foldedSize(shape: Shape): { width: number; height: number } {
  const { width, height } = shape.box;
  if (!isLane(shape)) return { width, height: Math.min(height, 40) };
  const title = titleOf(width, height, paramsOf(shape));
  return hasSideTitle(shape) ? { width: title, height } : { width, height: title };
}
