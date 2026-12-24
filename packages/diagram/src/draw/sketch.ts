/** Turns the marks of a thing into ones that look drawn by hand. */
import type { Point } from '../canvas/geometry';
import { mark, type Mark } from '../canvas/marks';
import type { Sketch } from '../model';
import { CLOSE, curve, jump, line, pathText, type Path } from '../shapes/path';
import { chanceOf, joined, rough, rows, spots, strokes, type Hand } from './rough';

/** Back from the `d` of a mark, which `pathText` wrote. */
function pathOf(d: string): Path {
  return [...d.matchAll(/(?<name>[CLMZ])(?<numbers>[^CLMZ]*)/gu)].flatMap(({ groups }) => {
    const [a = 0, b = 0, c = 0, e = 0, x = 0, y = 0] = (groups?.['numbers'] ?? '')
      .trim()
      .split(' ')
      .map(Number);
    if (groups?.['name'] === 'Z') return [CLOSE];
    if (groups?.['name'] === 'C') return [curve(a, b, c, e, x, y)];
    return [groups?.['name'] === 'M' ? jump(a, b) : line(a, b)];
  });
}

/** With this many signs in one form nothing is seen of a single one any more. */
const MOST_SIGNS = 12_000;
const ANGLE = -41;

/** Up and down along the line, or in short pieces, or as dots. */
function broken(places: readonly Point[], fill: Sketch['fill'], gap: number): Path {
  if (fill === 'dots') return places.flatMap(({ x, y }) => [jump(x, y), line(x, y)]);
  const [first, second] = places;
  if (first === undefined || second === undefined) return [];
  if (fill === 'dashed')
    return places.flatMap(({ x, y }, i) => (i % 2 === 0 ? jump(x, y) : line(x, y)));
  const beside = { x: (first.y - second.y) / 2, y: (second.x - first.x) / 2 };
  return places.map(({ x, y }, i) => {
    const side = i % 2 === 0 ? 0 : Math.min(1, gap);
    return (i === 0 ? jump : line)(x + beside.x * side, y + beside.y * side);
  });
}

function filling(path: Path, sketch: Sketch, wide: number, hand: Hand): Path {
  const { fill, angle = ANGLE } = sketch;
  const gap = Math.max(0.5, sketch.gap ?? 4 * Math.max(1, wide));
  const all = rows(path, angle, gap);
  if (fill === 'zigzag') return strokes(joined(all), hand);
  if (fill === 'hachure') return strokes(all.flat(), hand);
  if (fill === 'cross-hatch') return strokes([...all, ...rows(path, angle + 90, gap)].flat(), hand);
  const long = all.flat().reduce((sum, [a, b]) => sum + Math.hypot(b.x - a.x, b.y - a.y), 0);
  const step = Math.max(gap, long / MOST_SIGNS);
  return all.flat().flatMap((pair) => broken(spots(pair, step), fill, step));
}

type Paint = {
  readonly sketch: Sketch;
  /** The width of the outline. */
  readonly wide: number;
  readonly id: string;
  /** Whether a pointer has to find the inside too. */
  readonly live: boolean;
};

function handDrawn(of: Mark, { sketch, wide, live }: Paint, chance: () => number): Mark[] {
  const { d, fill, stroke } = of.attrs;
  if (of.tag !== 'path' || typeof d !== 'string' || stroke === 'transparent') return [of];
  const path = pathOf(d);
  const hand = { chance, jiggle: Math.min(20, Math.max(0, sketch.jiggle ?? 1)) };
  const hits = live && of.attrs['pointer-events'] === 'all';
  const round = { 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;
  const weight = Math.max(0.1, sketch.weight ?? Math.max(1, wide) / 2);
  const marks: Mark[] = [];
  if (hits) marks.push(mark('path', { d, fill: 'transparent', 'pointer-events': 'all' }));
  if (typeof fill === 'string' && fill !== 'none')
    marks.push(
      mark(
        'path',
        sketch.fill === 'solid' || fill === stroke
          ? { ...of.attrs, stroke: undefined, 'pointer-events': undefined }
          : {
              d: pathText(filling(path, sketch, wide, hand)),
              transform: of.attrs['transform'],
              fill: 'none',
              stroke: fill,
              'stroke-width': sketch.fill === 'dots' ? weight * 2.5 : weight,
              'stroke-opacity': of.attrs['fill-opacity'],
              ...round,
            },
      ),
    );
  if (typeof stroke === 'string' && stroke !== 'none')
    marks.push(
      mark('path', {
        ...of.attrs,
        d: pathText(rough(path, hand)),
        fill: 'none',
        'pointer-events': undefined,
        ...round,
      }),
    );
  return marks;
}

/** The marks of a thing as a hand draws them: its forms and lines, not its text and pictures. */
export function sketched(marks: readonly Mark[], paint: Paint): Mark[] {
  const chance = chanceOf(paint.id);
  return marks.flatMap((one) => handDrawn(one, paint, chance));
}
