/** What the pictures of devices are drawn with. */
import type { Size } from '../canvas/view';
import type { Part } from './form';
import { curve, ellipse, jump, open, roundedCorners, type Path } from './path';

export type Device = {
  readonly size: Size;
  /** What a line ends at is the box; this is only what is filled first. */
  readonly body: Path;
  readonly on?: readonly Part[];
};

export const box = (x: number, y: number, width: number, height: number, radius = 4): Path =>
  roundedCorners(
    [
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height },
    ],
    radius,
  );
export const ring = (x: number, y: number, radius: number): Path =>
  ellipse(x - radius, y - radius, radius * 2, radius * 2);
export const paper = (...paths: Path[]): Part[] => paths.map((path) => ({ path, as: 'paper' }));
export const shade = (...paths: Path[]): Part[] => paths.map((path) => ({ path, as: 'shade' }));
export const ink = (...paths: Path[]): Part[] => paths.map((path) => ({ path, as: 'ink' }));
export const solid = (...paths: Path[]): Part[] => paths.map((path) => ({ path, as: 'solid' }));
export const row = (count: number, from: number, step: number): number[] =>
  Array.from({ length: count }, (_, i) => from + step * i);
export const size = (width: number, height: number): Size => ({ width, height });

/** An arc that opens to the right by default; the way waves go out. */
export const wave = (x: number, y: number, radius: number, way: 1 | -1): Path => [
  jump(x + way * radius * 0.7, y - radius * 0.7),
  curve(
    x + way * radius * 1.1,
    y - radius * 0.3,
    x + way * radius * 1.1,
    y + radius * 0.3,
    x + way * radius * 0.7,
    y + radius * 0.7,
  ),
];
export const arrow = (x: number, y: number, width: number): Path[] => [
  open([x, y], [x + width, y]),
  open(
    [x + width - Math.sign(width) * 5, y - 4],
    [x + width, y],
    [x + width - Math.sign(width) * 5, y + 4],
  ),
];

export const screen = (x: number, y: number, width: number, height: number): Part[] =>
  shade(box(x, y, width, height, 2));
