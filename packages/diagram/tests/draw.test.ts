/** The picture: the ways of lines, the breaking of texts, the forms, and the SVG file. */
import { describe, expect, test } from 'bun:test';

import type { Point } from '../src/canvas/geometry';
import { mark } from '../src/canvas/marks';
import { sceneOf, type Scene } from '../src/draw/scene';
import { drawSvg } from '../src/draw/svg';
import { broken, guessed } from '../src/draw/text';
import { moved } from '../src/editor/edits';
import { newLine, newShape } from '../src/file/fresh';
import { readDrawio } from '../src/file/read';
import { heap } from '../src/lines/heap';
import { pointAlong, routeOf } from '../src/lines/route';
import {
  endAt,
  endOn,
  newPage,
  richOf,
  TEXT_LOOK,
  type Line,
  type Page,
  type Shape,
} from '../src/model';
import { FORMS } from '../src/shapes/forms';
import { cells, PAIR, vertex } from './samples';

const box = (x: number, y: number, shape = 'rectangle'): Shape =>
  newShape(shape, '1', { x, y, width: 100, height: 60 });
function wayOf(a: Shape, b: Shape, change: Partial<Line> = {}): Point[] {
  const line = { ...newLine('1', endAt(a.id), endAt(b.id), 'orthogonal'), ...change };
  const placed = new Map(
    [a, b].map((shape) => [shape.id, { shape, box: shape.box, rotation: shape.rotation }]),
  );
  return routeOf(line, (id) => placed.get(id));
}
const isSquare = (points: readonly Point[]): boolean =>
  points.every((point, i) => {
    const before = points[i - 1] ?? point;
    return point.x === before.x || point.y === before.y;
  });

describe('the way of a line', () => {
  test('goes straight across to a shape beside it', () => {
    expect(wayOf(box(0, 0), box(200, 0))).toEqual([
      { x: 100, y: 30 },
      { x: 200, y: 30 },
    ]);
  });
  test('turns in the middle of the gap', () => {
    const way = wayOf(box(0, 0), box(300, 200), {
      from: { thing: undefined, at: undefined, point: { x: 0, y: 0 } },
      to: endOn({ x: 100, y: 50 }),
    });
    expect(isSquare(way)).toBe(true);
    expect(way.at(-1)).toEqual({ x: 100, y: 50 });
  });
  test('leaves a fixed place outwards, and goes around its own shapes', () => {
    const [a, b] = [box(0, 0), box(200, 0)];
    const way = wayOf(a, b, {
      from: endAt(a.id, { x: 0, y: 0.5 }),
      to: endAt(b.id, { x: 1, y: 0.5 }),
    });
    expect(isSquare(way)).toBe(true);
    expect(way[0]).toEqual({ x: 0, y: 30 });
    expect(way[1]?.x).toBeLessThan(0);
    expect(way.at(-2)?.x).toBeGreaterThan(300);
    // Over or under both of them, never through
    expect(way.some(({ y }) => y < 0 || y > 60)).toBe(true);
  });
  test('does not run close along a shape that begins a little beside the other one', () => {
    const [a, b] = [box(15, 200), box(0, 0)];
    const left = { x: 0, y: 0.5 };
    const way = wayOf(a, b, { from: endAt(a.id, left), to: endAt(b.id, left) });
    expect(way.map(({ x }) => x)).toEqual([15, -20, -20, 0]);
  });
  test('a straight one points at the middle and ends at the edge of the form', () => {
    const way = wayOf(box(0, 0, 'ellipse'), box(200, 200), { route: 'straight' });
    expect(way).toHaveLength(2);
    expect(((way[0]?.x ?? 0) - 50) ** 2 / 2500 + ((way[0]?.y ?? 0) - 30) ** 2 / 900).toBeCloseTo(
      1,
      1,
    );
  });
  test('goes through its points, and back to its own shape in a loop', () => {
    const [a, b] = [box(0, 0), box(200, 0)];
    expect(wayOf(a, b, { route: 'straight', via: [{ x: 150, y: 90 }] })[1]).toEqual({
      x: 150,
      y: 90,
    });
    const loop = wayOf(a, a);
    expect(loop).toHaveLength(4);
    expect(loop[1]?.x).toBeGreaterThan(100);
  });
  test('shapes that lie on each other still have a line', () => {
    for (const [x, y] of [
      [10, 10],
      [50, 0],
      [50, 30],
      [0, 0],
      [100, 0],
    ] as const)
      for (const at of [undefined, { x: 0.5, y: 0.5 }, { x: 0, y: 0 }]) {
        const [a, b] = [box(0, 0), box(x, y)];
        const way = wayOf(a, b, { from: endAt(a.id, at), to: endAt(b.id, at) });
        expect(way.length).toBeGreaterThan(0);
        expect(isSquare(way)).toBe(true);
        expect(JSON.stringify(way)).not.toContain('null');
      }
  });
  test('the point in the middle is counted along the way', () => {
    const way = [
      { x: 0, y: 0 },
      { x: 30, y: 0 },
      { x: 30, y: 10 },
    ];
    expect(pointAlong(way, 0.5).point).toEqual({ x: 20, y: 0 });
    expect(pointAlong(way, 1).point).toEqual({ x: 30, y: 10 });
    expect(pointAlong([], 0.5).point).toEqual({ x: 0, y: 0 });
  });
});

test('the cheapest comes out of the heap first', () => {
  const list = heap<string>();
  for (const [cost, value] of [
    [5, 'e'],
    [1, 'a'],
    [3, 'c'],
    [2, 'b'],
    [4, 'd'],
  ] as const)
    list.put(cost, value);
  expect(Array.from({ length: 6 }, () => list.take()?.value).join('')).toBe('abcde');
});

describe('breaking a text', () => {
  const linesOf = (text: string, width: number): string[] =>
    broken(richOf(text), { ...TEXT_LOOK, size: 10 }, guessed, width).map((line) =>
      line.pieces
        .map((piece) => piece.text)
        .join('')
        .trimEnd(),
    );
  test('between words, and at a line break of its own', () => {
    expect(linesOf('open the door\nnow', 45)).toEqual(['open the', 'door', 'now']);
  });
  test('Japanese between any two characters, but no line begins with a closing sign', () => {
    expect(linesOf('これは、図です。', 30)).toEqual(['これ', 'は、図', 'です。']);
  });
  test('without a width there are only its own breaks', () => {
    expect(broken(richOf('a b c'), TEXT_LOOK, guessed)).toHaveLength(1);
  });
});

describe('the scene', () => {
  const page = async (inside: string): Promise<Page> => {
    const { pages } = await readDrawio(cells(inside));
    return pages[0] ?? newPage('');
  };
  const options = { measure: guessed, live: true };
  test('what did not change is the same mark, and a line follows its shape', async () => {
    const before = await page(
      PAIR + vertex('c', 'Far', '', 'x="0" y="400" width="80" height="40"'),
    );
    const first = sceneOf(before, options);
    const after = sceneOf(moved(before, ['b'], { x: 0, y: 100 }), options, first);
    expect(after.marks[1]).not.toBe(first.marks[1] ?? mark('g', {}));
    for (const at of [0, 3]) expect(after.marks[at]).toBe(first.marks[at] ?? mark('g', {}));
    expect(after.lines.get('l')?.points.at(-1)).not.toEqual(first.lines.get('l')?.points.at(-1));
  });
  test('moved together, a line has the way it would have if it were looked for again', async () => {
    const before = await page(PAIR);
    const both = moved(before, ['a', 'b'], { x: 30, y: 70 });
    const reused = sceneOf(both, options, sceneOf(before, options));
    const anew = sceneOf(both, options);
    expect(reused.lines.get('l')?.points).toEqual(anew.lines.get('l')?.points ?? []);
    expect(reused.marks).toEqual(anew.marks);
  });
  test('a long drag keeps none of the scenes it went through', async () => {
    const before = await page(PAIR);
    const passed: WeakRef<Scene>[] = [];
    const dragged = (): Scene => {
      let last = sceneOf(before, options);
      for (let i = 1; i <= 100; i += 1) {
        last = sceneOf(moved(before, ['b'], { x: i, y: 0 }), options, last);
        expect(last.marks).toHaveLength(3);
        passed.push(new WeakRef(last));
      }
      return last;
    };
    const last = dragged();
    await Bun.sleep(0);
    Bun.gc(true);
    // The collector may take a few for still in use
    expect(passed.filter((one) => one.deref() !== undefined).length).toBeLessThan(20);
    expect(last.marks).toHaveLength(3);
  });
  test('what is hidden, or in something hidden, is not drawn', async () => {
    const hidden = vertex('g', '', 'group', 'x="0" y="0" width="80" height="40"', ' visible="0"');
    const inner = hidden
      .replace('id="g"', 'id="i"')
      .replace('parent="1"', 'parent="g"')
      .replace(' visible="0"', '');
    expect(sceneOf(await page(hidden + inner), options).marks).toEqual([]);
  });
  test('a text on a line stands beside it, and a shape in a turned one turns with it', async () => {
    const label = `<mxCell id="t" value="1" style="edgeLabel;html=1;" vertex="1" connectable="0" parent="l"><mxGeometry x="-1" relative="1" as="geometry"><mxPoint as="offset"/></mxGeometry></mxCell>`;
    const group = vertex('g', '', 'group;rotation=90;', 'x="0" y="200" width="100" height="100"');
    const inner = vertex('i', '', '', 'x="0" y="0" width="20" height="20"').replace(
      'parent="1"',
      'parent="g"',
    );
    const { placed } = sceneOf(await page(PAIR + label + group + inner), options);
    expect(placed.get('t')?.box).toMatchObject({ x: 160, y: 70 });
    // From the top left corner of the group to its top right one
    expect(placed.get('i')).toMatchObject({ rotation: 90, box: { x: 80, y: 200 } });
  });
});

describe('the SVG file', () => {
  test('is as large as what is drawn, and has the texts as text', async () => {
    const svg = drawSvg(await readDrawio(cells(PAIR)));
    expect(svg).toStartWith(
      '<svg xmlns="http://www.w3.org/2000/svg" width="380" height="80" viewBox="30 30 380 80">',
    );
    for (const text of ['One', 'Two', 'goes']) expect(svg).toContain(`>${text}</tspan>`);
    expect(svg).not.toContain('data-thing');
    expect(() => drawSvg({ pages: [], kept: undefined })).toThrow(RangeError);
  });
  test.each(Object.keys(FORMS))('draws a %s without a hole in its numbers', (shape) => {
    const page = newPage('');
    const thing = {
      ...box(0, 0, shape),
      text: richOf('x'),
      look: { ...box(0, 0).look, gradient: '#ff0000', shadow: true },
    };
    for (const [width, height] of [
      [100, 60],
      [1, 1],
    ] as const) {
      const things = [
        ...page.things,
        { ...thing, parent: page.things[0]?.id, box: { x: 0, y: 0, width, height } },
      ];
      expect(drawSvg({ pages: [{ ...page, things }], kept: undefined })).not.toMatch(
        /NaN|Infinity|undefined/u,
      );
    }
  });
});
