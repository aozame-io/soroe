/** Drag and drop without a framework (`@soroe/ui/drag`): many selected items, and some in others. */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { areaWith, byId, layOut, listHtml, point, press, type Told } from '../../dragPage';

setupDom();
const { dragArea } = await import('../../../packages/ui/drag/index');

let told: Told | undefined;
let undo = (): void => undefined;
beforeEach(() => {
  undo = layOut();
});
afterEach(() => {
  told?.area.stop();
  document.body.replaceChildren();
  undo();
});
const draw = (html: string, options: Parameters<typeof areaWith>[2] = {}): Told => {
  told = areaWith(dragArea, html, options);
  return told;
};
test('of very many, only the one under the pointer stays on the page until they are let go', async () => {
  const ids = Array.from({ length: 300 }, (_, n) => `n${n}`);
  const { moves } = draw(listHtml('a', '0,0,100,9000', ids), { selected: ids.slice(0, 250) });
  const isGone = (id: string): boolean => byId(id).style.display === 'none';
  await point('down', [10, 5]);
  await point('move', [10, 65]);
  expect(['n0', 'n1', 'n249', 'n250'].map((id) => isGone(id))).toEqual([false, true, true, false]);
  await point('up', [10, 65]);
  expect(moves[0]?.ids).toEqual(ids.slice(0, 250));
  expect(ids.some((id) => isGone(id))).toBe(false);
});

describe('selected ones in each other', () => {
  /** A folder with two pages in it, and one page beside it. */
  const TREE = `<ul data-drag-list="top" data-drag-label="Top" data-at="0,0,100,100">
    <li data-drag-item="p" tabindex="0"><ul data-drag-list="p" data-drag-label="P" data-at="0,100,100,40"
      ><li data-drag-item="c" tabindex="0">c</li><li data-drag-item="d" tabindex="0">d</li></ul></li
    ><li data-drag-item="q" tabindex="0">q</li></ul>`.replaceAll(/>\s+</gu, '><');
  test('one in another goes along in it, and is not moved once more', async () => {
    const { moves, said, area } = draw(TREE, { selected: ['c', 'p'] });
    area.move('p', 'next');
    expect(moves[0]).toEqual({
      ids: ['p'],
      from: { list: 'top', index: 0 },
      to: { list: 'top', index: 1 },
    });
    expect(said[0]).toContain('2 of 2');
    await flush(20);
    // Whoever takes the one inside moves the one around it, too
    expect(area.choices('c')).toMatchObject({ previous: true, next: false });
    press(byId('c'), 'ArrowUp');
    expect(moves[1]).toMatchObject({ ids: ['p'], to: { list: 'top', index: 0 } });
  });
  test('one that cannot move takes nothing along', () => {
    const { moves, area } = draw(TREE.replace('data-drag-item="p"', '$& data-drag-locked'), {
      selected: ['p', 'c'],
    });
    area.move('c', 'next');
    expect(moves[0]).toMatchObject({ ids: ['c'], to: { list: 'p', index: 1 } });
  });
});
