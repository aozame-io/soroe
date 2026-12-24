import { describe, expect, test } from 'bun:test';

import type { Box } from '../src/canvas/geometry';
import { sceneOf } from '../src/draw/scene';
import { guessed } from '../src/draw/text';
import { calculated, start } from '../src/engine/engine';
import { WASM } from '../src/engine/wasm';
import { newLine, newShape, routeFor } from '../src/file/fresh';
import { formatOf, readDiagram, writeDiagram } from '../src/file/open';
import { endAt, newDiagram, type Diagram, type Line, type Page, type Shape } from '../src/model';

const LOOK = { measure: guessed, live: false };
const shape = (id: string, box: Box, change: Partial<Shape> = {}): Shape => ({
  ...newShape('rectangle', '1', box),
  id,
  ...change,
});
const at = (x: number, y: number): Box => ({ x, y, width: 80, height: 60 });
const line = (change: Partial<Line> = {}): Line => ({
  ...newLine('1', endAt('a'), endAt('b'), 'around'),
  id: 'l',
  ...change,
});
function drawing(...things: readonly (Shape | Line)[]): Diagram & { page: Page } {
  const diagram = newDiagram('One');
  const [first] = diagram.pages;
  if (first === undefined) throw new Error('a new drawing has a page');
  const page = { ...first, things: [...first.things, ...things] };
  return { ...diagram, pages: [page], page };
}
const wayIn = ({ page }: { page: Page }) => sceneOf(page, LOOK).lines.get('l')?.points;
const ENDS = [shape('a', at(0, 0)), shape('b', at(400, 0))];
const STRAIGHT = [
  { x: 80, y: 30 },
  { x: 400, y: 30 },
];

describe('lines around shapes', () => {
  test('keep away from a shape in between, and go across it when told to', () => {
    const between = shape('c', at(200, 0));
    expect(wayIn(drawing(...ENDS, between, line()))).toEqual([
      { x: 40, y: 0 },
      { x: 40, y: -20 },
      { x: 440, y: -20 },
      { x: 440, y: 0 },
    ]);
    expect(wayIn(drawing(...ENDS, between, line({ route: 'orthogonal' })))).toEqual(STRAIGHT);
  });
  test('what an end lies in, what lies in an end and what is only a group is not in the way', () => {
    const sheet = shape('sheet', { x: -50, y: -50, width: 600, height: 200 });
    expect(wayIn(drawing(sheet, ...ENDS, line()))).toEqual(STRAIGHT);
    const pool = shape('pool', { x: -50, y: -50, width: 600, height: 200 }, { container: true });
    const inside = ENDS.map(({ id, box }) =>
      shape(id, { ...box, x: box.x + 50, y: box.y + 50 }, { parent: 'pool' }),
    );
    expect(wayIn(drawing(pool, ...inside, line()))).toEqual(STRAIGHT);
    const part = shape('part', { x: 40, y: 10, width: 60, height: 40 }, { parent: 'a' });
    expect(wayIn(drawing(...ENDS, part, line()))).toEqual(STRAIGHT);
    const group = shape('group', at(200, 0), { shape: 'group' });
    expect(wayIn(drawing(...ENDS, group, line()))).toEqual(STRAIGHT);
  });
  test('go across where shapes leave no way out', () => {
    const ring = [
      shape('n', { x: -50, y: -50, width: 180, height: 20 }),
      shape('s', { x: -50, y: 90, width: 180, height: 20 }),
      shape('w', { x: -50, y: -50, width: 20, height: 160 }),
      shape('e', { x: 110, y: -50, width: 20, height: 160 }),
    ];
    expect(wayIn(drawing(...ENDS, ...ring, line()))).toEqual(STRAIGHT);
  });
  test('a shape as large as a country, or far beyond all others, holds nothing up', () => {
    // One down to just below the line, one very wide behind both ends, and one where numbers have no small steps left
    const wall = shape('wall', { x: 220, y: -1e9, width: 40, height: 1e9 + 100 });
    const sheet = shape('sheet', { x: -1e8, y: -1e8, width: 2e8, height: 2e8 });
    const far = shape('far', at(1e20, 1e20));
    const small = shape('wall', { x: 220, y: -200, width: 40, height: 300 });
    const way = wayIn(drawing(...ENDS, small, line()));
    expect(way).toHaveLength(4);
    expect(wayIn(drawing(sheet, ...ENDS, wall, far, line()))).toEqual(way);
    const apart = [shape('a', at(0, 0)), shape('b', at(1e8, 1e8))];
    expect(wayIn(drawing(...apart, wall, line()))?.length).toBeGreaterThan(2);
  });
  test('are kept in both kinds of files', async () => {
    const { page, ...diagram } = drawing(...ENDS, line(), line({ id: 'm', route: 'orthogonal' }));
    for (const format of ['json', 'drawio'] as const) {
      const text = writeDiagram({ ...diagram, format });
      // eslint-disable-next-line no-await-in-loop
      const read = await readDiagram(text);
      const routes = read.pages[0]?.things.flatMap((one) =>
        one.kind === 'line' ? [one.route] : [],
      );
      expect(routes).toEqual(['around', 'orthogonal']);
      expect(formatOf(read)).toBe(format);
      expect(text.includes('soroeAround=0')).toBe(false);
    }
    expect(page.things).toHaveLength(5);
  });
  test('are what is drawn anew, save in a drawing of diagrams.net', () => {
    expect(routeFor(newDiagram('One'))).toBe('around');
    expect(routeFor({ ...newDiagram('One'), format: 'drawio' })).toBe('orthogonal');
  });
});

describe('the engine', () => {
  test('is none where its program cannot be started', () => {
    expect(start('')).toBeUndefined();
    expect(start('no program')).toBeUndefined();
    expect(start(WASM)).toBeDefined();
  });
  test('has room for more numbers than before', () => {
    const free = (x: number): number[] => [1, x, 0, 4, 0, 0, 0, 0, 0];
    const walls = Array.from({ length: 30_000 }, () => [50, -5, 60, 9]).flat();
    const way = calculated('around', [...free(0), ...free(100), 30_000, ...walls]);
    expect([...(way ?? [])]).toEqual([0, 0, 0, -5, 100, -5, 100, 0]);
    expect(calculated('around', [Number.NaN])).toBeUndefined();
  });
});
