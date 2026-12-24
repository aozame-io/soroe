/**
 * How dice come onto the tray: thrown in from an edge, they jump, roll and come to rest on the side
 * that was rolled before. A die rolls as far as it moves, on its corners and edges and never through
 * the table. Only sums, nothing of a page.
 */
import type { DiceRoll } from './dice';
import {
  diceSolid,
  heightOf,
  seenAt,
  seenFaces,
  turnedBy,
  type SeenFace,
  type SolidSides,
  type Turned,
  type Vec,
} from './diceSolids';

/** One thing on the tray. A die of 100 sides is two of them. */
export type Piece = {
  sides: SolidSides;
  /** The side that is up, from 1 on. */
  value: number;
  /** What is written on a side. */
  nameOf: (value: number) => string;
};

const TENS = (value: number): string => `${String(value % 10)}0`;
const ONES = (value: number): string => String(value % 10);

export const piecesOf = (dice: DiceRoll['dice']): Piece[] =>
  dice.flatMap(({ sides, value }): Piece[] =>
    sides === 100
      ? [
          { sides: 10, value: Math.floor(value / 10) % 10 || 10, nameOf: TENS },
          { sides: 10, value: value % 10 || 10, nameOf: ONES },
        ]
      : [{ sides, value, nameOf: String }],
  );

/** The place of one die, in the units of the picture. */
const CELL = 100;

export type Tray = { width: number; height: number; places: { x: number; y: number }[] };

/** The tray for so many pieces: where each comes to rest. There is always room to roll beside them. */
export function trayFor(count: number): Tray {
  const columns = count <= 5 ? count : Math.min(7, Math.ceil(Math.sqrt(count * 2)));
  const rows = Math.ceil(count / columns);
  const width = Math.max(4, columns + 0.6) * CELL;
  const height = (rows + 0.7) * CELL;
  const places = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const inRow = Math.min(columns, count - row * columns);
    return {
      x: width / 2 + ((i % columns) - (inRow - 1) / 2) * CELL,
      y: (row + 0.92) * CELL,
    };
  });
  return { width, height, places };
}

/** How one piece is thrown. */
export type Throw = {
  /** Which way it goes, in radians: 0 is to the right, a quarter turn is towards the reader. */
  way: number;
  /** How it lies in the end, in radians: a little askew. */
  askew: number;
  /** How long it takes, in ms. */
  time: number;
};

const between = (from: number, to: number): number => from + Math.random() * (to - from);

/** A throw for each piece. Without `way` they come from the side of the reader. */
export function throwsFor(count: number, way = between(-2.5, -0.65)): Throw[] {
  return Array.from({ length: count }, () => ({
    way: way + between(-0.16, 0.16),
    askew: between(-0.3, 0.3),
    time: between(1050, 1450),
  }));
}

/** When it hits the table, as parts of the whole time, and how high it jumps before the next hit. */
const HITS = [
  { at: 0, until: 0.2, high: 0 },
  { at: 0.2, until: 0.42, high: 52 },
  { at: 0.42, until: 0.57, high: 20 },
  { at: 0.57, until: 0.66, high: 6 },
];
/** How high over the table it comes in. */
const THROWN_FROM = 130;

function jump(part: number): number {
  const hit = HITS.find(({ until }) => part < until);
  if (hit === undefined) return 0;
  const t = (part - hit.at) / (hit.until - hit.at);
  return hit.at === 0 ? THROWN_FROM * (1 - t * t) : 4 * hit.high * t * (1 - t);
}

/** Shorter, a die would only tip over. */
const LEAST_WAY = 230;
/** How far it moves for one radian of its turn. */
const ROLLS = 33;

export type SeenDie = { faces: SeenFace[]; shadow: { transform: string; opacity: string } };

/** How a piece looks after so many ms. From `time` on it lies still. */
export function dieAt(
  { sides, value }: Pick<Piece, 'sides' | 'value'>,
  { x, y }: { x: number; y: number },
  { way, askew, time }: Throw,
  ms: number,
  tray: Pick<Tray, 'width' | 'height'>,
): SeenDie {
  const solid = diceSolid(sides);
  const up: Vec = [0, 0, 1];
  const rest = turnedBy(solid.resting[value - 1] ?? solid.resting[0] ?? IDENTITY, up, askew);
  const part = ms >= time ? 1 : Math.max(0, ms / time);
  const [dx, dy] = [Math.cos(way), Math.sin(way)];
  // From just outside of the tray, whichever edge that is, and far enough to roll
  const fromSide = (dx > 0 ? x : tray.width - x) / Math.max(Math.abs(dx), 0.001);
  const fromEnd = (dy > 0 ? y : tray.height - y) / Math.max(Math.abs(dy), 0.001);
  const whole = Math.max(LEAST_WAY, Math.min(fromSide, fromEnd) + 60);
  const left = whole * (1 - part) ** 1.7;
  const m = left === 0 ? rest : turnedBy(rest, [-dy, dx, 0], -left / ROLLS);
  const high = jump(part);
  const [px, py] = [x - dx * left, y - dy * left];
  // The table is seen at an angle, and `y` is where the die stands on the picture
  const ground = py / seenAt([0, 1, 0])[1];
  const middle: Vec = [px, ground, high + heightOf(solid, m)];
  return {
    faces: seenFaces(solid, m, middle),
    shadow: {
      transform: `translate(${(px + 5 + high * 0.35).toFixed(2)} ${(py + 2 + high * 0.2).toFixed(2)})`,
      opacity: (0.2 - high * 0.001).toFixed(3),
    },
  };
}

const IDENTITY: Turned = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
