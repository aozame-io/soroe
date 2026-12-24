/** Shapes in a row, in a group and out of it again. */
import { describe, expect, test } from 'bun:test';

import type { Box } from '../src/canvas/geometry';
import { boundsOf, sceneOf } from '../src/draw/scene';
import { guessed } from '../src/draw/text';
import { grouped, ungrouped } from '../src/editor/groups';
import { aligned, sameSize, spreadOut, type AlignTo } from '../src/editor/lineUp';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import type { Page } from '../src/model';
import { cells, PAIR, vertex } from './samples';

const read = async (inside: string): Promise<Page> => {
  const { pages } = await readDrawio(cells(inside));
  const [page] = pages;
  if (page === undefined) throw new Error('no page');
  return page;
};
/** Where everything is seen on the sheet, by its id. */
function seen(page: Page): Map<string, Box> {
  const scene = sceneOf(page, { measure: guessed, live: false });
  const round = (value: number): number => Math.round(value * 1000) / 1000 + 0;
  return new Map(
    scene.order.flatMap(({ id }) => {
      const box = boundsOf(scene, id);
      if (box === undefined) return [];
      const { x, y, width, height } = box;
      return [
        [id, { x: round(x), y: round(y), width: round(width), height: round(height) }] as const,
      ];
    }),
  );
}
const box = (id: string, x: number, y: number, width: number, height: number, style = ''): string =>
  vertex(id, '', style, `x="${x}" y="${y}" width="${width}" height="${height}"`);
const THREE = box('a', 0, 0, 40, 20) + box('b', 50, 30, 20, 60) + box('c', 200, 10, 60, 40);
const within = (parent: string, cell: string): string =>
  cell.replace('parent="1"', `parent="${parent}"`);

describe('lining up', () => {
  test.each<[AlignTo, 'x' | 'y', number[]]>([
    ['left', 'x', [0, 0, 0]],
    ['center', 'x', [110, 120, 100]],
    ['right', 'x', [220, 240, 200]],
    ['top', 'y', [0, 0, 0]],
    ['middle', 'y', [35, 15, 25]],
    ['bottom', 'y', [70, 30, 50]],
  ])('%s', async (to, axis, expected) => {
    const page = await read(THREE);
    const next = [...seen(aligned(page, seen(page), to)).values()];
    expect(next.map((one) => one[axis])).toEqual(expected);
    // The other way nothing moves
    const other = axis === 'x' ? 'y' : 'x';
    expect(next.map((one) => one[other])).toEqual(
      [...seen(page).values()].map((one) => one[other]),
    );
  });
  test('the same gap between each two, with the outer ones where they are', async () => {
    const page = await read(THREE);
    const next = [...seen(spreadOut(page, seen(page), 'x')).values()];
    expect(next.map(({ x }) => x)).toEqual([0, 110, 200]);
    const again = await read(
      box('a', 0, 0, 10, 10) + box('b', 0, 70, 10, 10) + box('c', 0, 90, 10, 10),
    );
    expect(seen(spreadOut(again, seen(again), 'y')).get('b')?.y).toBe(45);
  });
  test('all as wide or as high as the largest', async () => {
    const page = await read(THREE);
    expect([...seen(sameSize(page, seen(page), 'x')).values()].map((one) => one.width)).toEqual([
      60, 60, 60,
    ]);
    expect([...seen(sameSize(page, seen(page), 'y')).values()].map((one) => one.height)).toEqual([
      60, 60, 60,
    ]);
  });
  test('too few change nothing', async () => {
    const page = await read(box('a', 0, 0, 40, 20) + box('b', 50, 30, 40, 20));
    const [first] = seen(page);
    const alone = new Map(first === undefined ? [] : [first]);
    expect(aligned(page, alone, 'left')).toBe(page);
    expect(spreadOut(page, seen(page), 'x')).toBe(page);
    expect(sameSize(page, alone, 'x')).toBe(page);
    expect(sameSize(page, seen(page), 'x')).toBe(page);
  });
  test('in a turned group they line up as they are seen', async () => {
    const page = await read(
      box('g', 0, 0, 100, 100, 'group;rotation=90;') +
        within('g', box('i', 0, 0, 20, 20)) +
        within('g', box('j', 50, 60, 20, 20)),
    );
    const boxes = new Map([...seen(page)].filter(([id]) => id !== 'g'));
    const next = seen(aligned(page, boxes, 'left'));
    expect(next.get('i')?.x).toBe(next.get('j')?.x);
  });
});

describe('groups', () => {
  /** Without the group itself, which was not there before. */
  const rest = (page: Page, group: string): [string, Box][] =>
    [...seen(page)].filter(([id]) => id !== group);
  test('nothing moves when things become a group, nor when they are taken apart', async () => {
    const page = await read(PAIR);
    const made = grouped(page, ['a', 'b', 'l'], '1');
    const [id = ''] = made?.ids ?? [];
    if (made === undefined) throw new Error('no group');
    expect(rest(made.page, id)).toEqual([...seen(page)]);
    expect(seen(made.page).get(id)).toEqual({ x: 40, y: 40, width: 360, height: 60 });
    const back = ungrouped(made.page, [id]);
    expect(back?.ids).toEqual(['a', 'b', 'l']);
    expect([...seen(back?.page ?? page)]).toEqual([...seen(page)]);
    expect(back?.page.things).toHaveLength(page.things.length);
  });
  test('a group is written as other programs read one', async () => {
    const made = grouped(await read(PAIR), ['a', 'b'], '1');
    const [id = ''] = made?.ids ?? [];
    const text = writeDrawio({ pages: made === undefined ? [] : [made.page], kept: undefined });
    expect(text).toMatch(new RegExp(`style="group;[^"]*"[^>]*id="${id}"`, 'u'));
    const { pages } = await readDrawio(text);
    expect(pages.map((page) => seen(page))).toEqual(made === undefined ? [] : [seen(made.page)]);
  });
  test('a turned group is taken apart with its turn, a line to it stays where it ended', async () => {
    const page = await read(
      `${
        box('g', 100, 100, 100, 60, 'group;rotation=90;') +
        within('g', box('i', 0, 0, 20, 20)) +
        within(
          'g',
          '<mxCell id="r" value="" vertex="1" parent="1"><mxGeometry x="1" y="0.5" width="10" height="10" relative="1" as="geometry"/></mxCell>',
        ) +
        box('o', 0, 0, 10, 10)
      }<mxCell id="l" edge="1" parent="1" source="o" target="g"><mxGeometry relative="1" as="geometry"/></mxCell>`,
    );
    const back = ungrouped(page, ['g', 'o']);
    expect(back?.ids).toEqual(['i', 'r', 'o']);
    const after = back?.page ?? page;
    const [was, now] = [seen(page), seen(after)];
    for (const id of ['i', 'r', 'o']) expect(now.get(id)).toEqual(was.get(id));
    expect(after.things.find(({ id }) => id === 'l')).toMatchObject({
      to: { thing: undefined, point: { x: 150, y: 130 } },
    });
  });
  test('things from different places come together on the sheet', async () => {
    const line =
      '<mxCell id="l" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="5" y="5" as="sourcePoint"/><mxPoint x="90" y="80" as="targetPoint"/></mxGeometry></mxCell>';
    const page = await read(
      box('g', 100, 100, 100, 100, 'group;rotation=30;') +
        within('g', box('i', 0, 0, 20, 20)) +
        box('h', 300, 100, 100, 100, 'group;') +
        within('h', line) +
        box('o', 0, 0, 10, 10),
    );
    const made = grouped(page, ['i', 'l', 'o'], '1');
    expect(new Map(rest(made?.page ?? page, made?.ids[0] ?? ''))).toEqual(seen(page));
  });
  test('one thing makes no group, and what is no group is not taken apart', async () => {
    const page = await read(PAIR);
    expect(grouped(page, ['a'], '1')).toBeUndefined();
    expect(ungrouped(page, ['a', 'nobody'])).toBeUndefined();
  });
});
