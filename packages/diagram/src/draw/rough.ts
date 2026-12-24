/** Ways as a hand draws them: a little beside, and over the same edge twice. */
import type { Point } from '../canvas/geometry';
import { curve, flattened, jump, line, type Path } from '../shapes/path';

/** Numbers from 0 to 1 that are the same each time for the same text: a drawing must not twitch when it is drawn again. */
export function chanceOf(text: string): () => number {
  let state = 0x9e_37_79_b9;
  for (let i = 0; i < text.length; i += 1)
    state = Math.imul(state ^ (text.codePointAt(i) ?? 0), 0x01_00_01_93);
  return () => {
    state = Math.trunc(state + 0x6d_2b_79_f5);
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 0x1_00_00_00_00;
  };
}
export type Hand = { readonly chance: () => number; readonly jiggle: number };

const far = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);
/** A place near the point, up to so far away. */
const near = ({ x, y }: Point, by: number, { chance }: Hand): Point => ({
  x: x + (chance() * 2 - 1) * by,
  y: y + (chance() * 2 - 1) * by,
});

/** One stroke from a point to another, which bends a little on its way. */
function stroke(from: Point, to: Point, hand: Hand): Path[number] {
  const long = far(from, to);
  const by = hand.jiggle * Math.min(1.6, long * 0.03);
  const [one, two] = [1 / 3, 2 / 3].map((part) =>
    near({ x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part }, by, hand),
  );
  if (one === undefined || two === undefined) return line(to.x, to.y);
  return curve(one.x, one.y, two.x, two.y, to.x, to.y);
}

/** Once along the path. Where it closes, the hand comes back beside the place where it began. */
function once(path: Path, hand: Hand): Path {
  const moves: Path[number][] = [];
  /** Where the hand is, and the point of the path that it means. */
  let [now, meant, first] = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ];
  const reach = (to: Point, long: number): Point =>
    near(to, hand.jiggle * Math.min(0.9, long * 0.04), hand);
  for (const move of path) {
    if (move.by === 'jump') {
      now = reach(move.to, 20);
      first = move.to;
      moves.push(jump(now.x, now.y));
    } else if (move.by === 'curve') {
      const long = far(meant, move.to);
      const to = reach(move.to, long);
      const by = hand.jiggle * Math.min(1.6, long * 0.03);
      const [one, two] = [near(move.one, by, hand), near(move.two, by, hand)];
      moves.push(curve(one.x, one.y, two.x, two.y, to.x, to.y));
      now = to;
    } else {
      const to = move.by === 'close' ? first : move.to;
      const long = far(meant, to);
      if (long > 0.01) {
        const end = reach(to, long);
        moves.push(stroke(now, end, hand));
        now = end;
      }
    }
    meant = move.by === 'close' ? first : move.to;
  }
  return moves;
}
export const rough = (path: Path, hand: Hand): Path => [...once(path, hand), ...once(path, hand)];

type Pair = readonly [Point, Point];
/** The pieces that a path is made of, each as corners. */
function pieces(path: Path): Point[][] {
  const starts = path.flatMap((move, i) => (move.by === 'jump' ? [i] : []));
  return starts.map((start, i) => flattened(path.slice(start, starts[i + 1])));
}
const turnedBy =
  (cos: number, sin: number) =>
  ({ x, y }: Point): Point => ({ x: x * cos - y * sin, y: x * sin + y * cos });

/** More of them say nothing more, and a file could ask for millions. */
const MOST_ROWS = 400;

/** Parallel lines through the inside, row by row. They keep their places while the form grows. */
export function rows(path: Path, degrees: number, wanted: number): Pair[][] {
  const angle = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const [level, back] = [turnedBy(cos, -sin), turnedBy(cos, sin)];
  const forms = pieces(path).map((points) => points.map(level));
  const heights = forms.flat().map(({ y }) => y);
  const [top, bottom] = [Math.min(...heights), Math.max(...heights)];
  if (!(bottom > top)) return [];
  const gap = Math.max(wanted, (bottom - top) / MOST_ROWS);
  const found: Pair[][] = [];
  for (let y = (Math.floor(top / gap) + 0.5) * gap; y < bottom; y += gap) {
    const met = forms
      .flatMap((points) =>
        points.flatMap((a, i): { x: number; way: number }[] => {
          const b = points[(i + 1) % points.length] ?? a;
          if (a.y <= y === b.y <= y) return [];
          return [{ x: a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x), way: a.y < b.y ? 1 : -1 }];
        }),
      )
      .toSorted((a, b) => a.x - b.x);
    const row: Pair[] = [];
    let depth = 0;
    for (const [i, { x, way }] of met.entries()) {
      depth += way;
      const next = met[i + 1];
      if (depth !== 0 && next !== undefined && next.x - x > 0.1)
        row.push([back({ x, y }), back({ x: next.x, y })]);
    }
    if (row.length > 0) found.push(row);
  }
  return found;
}

/** The lines as strokes of a hand. */
export const strokes = (lines: readonly Pair[], hand: Hand): Path =>
  lines.flatMap(([a, b]) => {
    const by = hand.jiggle * Math.min(0.6, far(a, b) * 0.05);
    const [from, to] = [near(a, by, hand), near(b, by, hand)];
    return [jump(from.x, from.y), stroke(from, to, hand)];
  });

/** Each row joined to the next, without lifting the pen. */
export const joined = (all: readonly (readonly Pair[])[]): Pair[] =>
  all.flatMap((row, i) => {
    const next = all[i + 1];
    return next?.length === row.length
      ? row.flatMap(([a, b], k): Pair[] => {
          const after = next[k];
          return after === undefined
            ? [[a, b]]
            : [
                [a, b],
                [b, after[0]],
              ];
        })
      : row;
  });

/** Places along a line, `gap` from each other. */
export function spots([a, b]: Pair, gap: number): Point[] {
  const long = far(a, b);
  const count = Math.floor(long / gap);
  const start = (long - count * gap) / 2;
  return Array.from({ length: count + 1 }, (_, i) => {
    const part = long === 0 ? 0 : (start + i * gap) / long;
    return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
  });
}
