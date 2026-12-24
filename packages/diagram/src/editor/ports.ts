/** The places of a shape that a line can be fixed to, and what a line that is being drawn would end at. */
import { distance, type Point } from '../canvas/geometry';
import { pointOnGrid } from '../canvas/grid';
import type { Scene } from '../draw/scene';
import { fixedOn } from '../lines/edge';
import { endAt, endOn, type End } from '../model';
import type { Placed } from '../shapes/place';
import { headOf } from '../shapes/umlForms';
import { shapeAt } from './picking';

const PORTS: readonly Point[] = [
  { x: 0.5, y: 0 },
  { x: 1, y: 0.5 },
  { x: 0.5, y: 1 },
  { x: 0, y: 0.5 },
];
export const portsOf = (placed: Placed): { part: Point; point: Point }[] =>
  PORTS.map((part) => ({ part, point: fixedOn(placed, part) }));

/** On a lifeline the height of a message says when it is sent, so it stays where it was let go. */
function heightOn({ shape, box, rotation }: Placed, { y }: Point): Point | undefined {
  if (shape.shape !== 'umlLifeline' || rotation !== 0) return undefined;
  const down = y - box.y;
  return down > headOf(box.height, shape.params) && down < box.height
    ? { x: 0.5, y: down / box.height }
    : undefined;
}

export type Aim = {
  readonly end: End;
  /** The shape that the line would end at. */
  readonly over: Placed | undefined;
};
/**
 * What a point of the sheet means as the end of a line: a fixed place of a shape when it is `near` one,
 * the shape itself anywhere else on it, and a free point beside it.
 */
export function aimAt(
  scene: Scene,
  point: Point,
  { near, grid, without }: { near: number; grid: number; without?: string | undefined },
): Aim {
  const over = shapeAt(scene, point, without);
  if (over === undefined) return { end: endOn(pointOnGrid(point, grid)), over };
  const port = portsOf(over).find((one) => distance(one.point, point) <= near);
  return {
    end: endAt(over.shape.id, port?.part ?? heightOn(over, pointOnGrid(point, grid))),
    over,
  };
}
