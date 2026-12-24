import { describe, expect, test } from 'bun:test';

import type { Box } from '../src/canvas/geometry';
import { canBeLaidOut, laidOut } from '../src/editor/layouts';
import { newLine, newShape } from '../src/file/fresh';
import { apart } from '../src/layout/apart';
import type { Graph } from '../src/layout/graph';
import { flowDown } from '../src/layout/layered';
import { organic, settled } from '../src/layout/organic';
import { endAt, newDiagram, type Line, type Page, type Shape, type Thing } from '../src/model';

const size = { width: 100, height: 40 };
const shape = (id: string, change: Partial<Shape> = {}): Shape => ({
  ...newShape('rectangle', '1', { x: 50, y: 70, ...size }),
  id,
  ...change,
});
const line = (from: string, to: string, change: Partial<Line> = {}): Line => ({
  ...newLine('1', endAt(from), endAt(to), 'orthogonal'),
  id: `${from}${to}`,
  ...change,
});
function pageOf(...things: readonly Thing[]): Page {
  const [page] = newDiagram('One').pages;
  if (page === undefined) throw new Error('a new drawing has a page');
  return { ...page, things: [...page.things, ...things] };
}
const boxes = (page: Page, ...ids: string[]): Map<string, Box> =>
  new Map(
    page.things.flatMap((thing) =>
      thing.kind === 'shape' && ids.includes(thing.id) ? [[thing.id, thing.box]] : [],
    ),
  );
const find = (page: Page, id: string): Thing | undefined =>
  page.things.find((thing) => thing.id === id);

describe('laid out by the lines', () => {
  test('stands below what leads to it, in the middle of what follows', () => {
    const page = pageOf(shape('a'), shape('b'), shape('c'), line('a', 'b'), line('a', 'c'));
    const after = boxes(laidOut(page, boxes(page, 'a', 'b', 'c'), 'down'), 'a', 'b', 'c');
    expect([...after.values()].map(({ x, y }) => [x, y])).toEqual([
      [120, 70],
      [50, 170],
      [190, 170],
    ]);
  });
  test('a line between two finds its way anew, and one within one of them stays', () => {
    const at = { x: 0, y: 0.5 };
    const bent = { via: [{ x: 5, y: 5 }], from: endAt('a', at), to: endAt('inner', at) };
    const page = pageOf(
      shape('a'),
      shape('box', { container: true }),
      shape('inner', { parent: 'box' }),
      line('a', 'inner', bent),
      line('inner', 'inner', { parent: 'box', via: [{ x: 1, y: 2 }] }),
    );
    const after = laidOut(page, boxes(page, 'a', 'box'), 'right');
    expect(find(after, 'ainner')).toMatchObject({ via: [], to: { at: undefined } });
    expect(find(after, 'innerinner')).toBe(find(page, 'innerinner'));
    expect(find(after, 'inner')).toBe(find(page, 'inner'));
    expect(find(after, 'box')).toMatchObject({ box: { x: 210, y: 70 } });
  });
  test('what overlaps goes apart by the shorter way, and the rest stays', () => {
    const page = pageOf(
      shape('a'),
      shape('b', { box: { x: 60, y: 100, ...size } }),
      shape('c', { box: { x: 400, y: 70, ...size } }),
      line('a', 'b', { via: [{ x: 5, y: 5 }] }),
    );
    const after = laidOut(page, boxes(page, 'a', 'b', 'c'), 'apart');
    expect(boxes(after, 'a').get('a')).toMatchObject({ x: 50, y: 60 });
    expect(boxes(after, 'b').get('b')).toMatchObject({ x: 60, y: 110 });
    expect(find(after, 'c')).toBe(find(page, 'c'));
    expect(find(after, 'ab')).toBe(find(page, 'ab'));
  });
  test('one alone stays, and so do lifelines and what is locked', () => {
    const page = pageOf(shape('a'));
    expect(laidOut(page, boxes(page, 'a'), 'down')).toBe(page);
    expect(canBeLaidOut(shape('a'))).toBe(true);
    expect(canBeLaidOut(shape('a', { locked: true }))).toBe(false);
    expect(canBeLaidOut(shape('a', { shape: 'umlLifeline' }))).toBe(false);
    expect(canBeLaidOut(line('a', 'b'))).toBe(false);
  });
});

describe('the layouts', () => {
  test('a flow has no lines across each other where there need not be any', () => {
    // Two rows, the lower one the wrong way round
    const graph: Graph = {
      nodes: Array.from({ length: 6 }, () => size),
      edges: [
        [0, 5],
        [1, 4],
        [2, 3],
        [0, 1],
        [0, 2],
      ],
    };
    const places = flowDown(graph);
    const joins = graph.edges.map(([a, b]) => [places[a], places[b]] as const);
    for (const [a, b] of joins)
      for (const [c, d] of joins)
        if (a?.y === c?.y && b?.y === d?.y)
          expect(((a?.x ?? 0) - (c?.x ?? 0)) * ((b?.x ?? 0) - (d?.x ?? 0))).toBeGreaterThanOrEqual(
            0,
          );
  });
  test('groups by their lines come out as groups, also without WebAssembly', () => {
    const edges: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 0],
      [3, 4],
      [4, 5],
      [5, 3],
      [2, 3],
    ];
    const start = edges.slice(0, 6).map((_, i) => ({ x: i * 10, y: (i % 2) * 10 }));
    for (const places of [
      settled(start, edges, 160),
      organic({ nodes: start.map(() => size), edges }),
    ]) {
      const away = (a: number, b: number): number =>
        Math.hypot(
          (places[a]?.x ?? 0) - (places[b]?.x ?? 0),
          (places[a]?.y ?? 0) - (places[b]?.y ?? 0),
        );
      expect(away(0, 1)).toBeLessThan(away(0, 4));
      expect(away(4, 5)).toBeLessThan(away(1, 5));
    }
  });
  test('a crowd that finds no rest is put one below the other', () => {
    const sizes = Array.from({ length: 300 }, () => size);
    const places = apart(
      sizes,
      sizes.map((_, i) => ({ x: i % 7, y: i % 5 })),
      10,
    );
    for (const [i, a] of places.entries())
      for (const b of places.slice(i + 1))
        expect(Math.abs(a.x - b.x) > 109.9 || Math.abs(a.y - b.y) > 49.9).toBe(true);
  });
});
