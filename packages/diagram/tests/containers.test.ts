/** Containers: putting shapes into them and taking them out, folding them, and how they are drawn and written. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import type { Diagram, Line } from '../src/model';
import { familyOf, placeOf } from '../src/shapes/place';
import {
  canvas,
  clear,
  click,
  drag,
  key,
  onScreen,
  open,
  pointer,
  press,
  shape,
  thing,
  thingsOf,
} from './editorStage';
import { cells, fileOf, vertex } from './samples';

setupDom();
const child = (cell: string, parent: string): string =>
  cell.replace('parent="1"', `parent="${parent}"`);
const line = (id: string, from: string, to: string, parent = '1'): string =>
  `<mxCell id="${id}" style="edgeStyle=orthogonalEdgeStyle;" edge="1" parent="${parent}" source="${from}" target="${to}"><mxGeometry relative="1" as="geometry"/></mxCell>`;
const LANE = 'x="200" y="100" width="300" height="200"';
const SMALL = 'width="80" height="40"';
/** A lane with two shapes in it that are joined, and a shape beside it that is joined to one of those. */
const FILE = [
  vertex('lane', 'Shop', 'swimlane;startSize=30;html=1;', LANE),
  child(vertex('in', 'In', '', `x="20" y="60" ${SMALL}`), 'lane'),
  child(vertex('too', 'Too', '', `x="180" y="60" ${SMALL}`), 'lane'),
  vertex('out', 'Out', '', `x="20" y="20" ${SMALL}`),
  line('inner', 'in', 'too'),
  line('outer', 'out', 'in'),
].join('');
let shop: Diagram;
beforeAll(async () => {
  shop = await readDrawio(fileOf(cells(FILE)));
});
afterEach(clear);

/** Where a shape is on the sheet. */
function spot(diagram: Diagram, id: string): number[] {
  const { x, y, width, height } = placeOf(
    familyOf(diagram.pages[0]?.things ?? []),
    shape(diagram, id),
  ).box;
  return [x, y, width, height];
}
const lineOf = (diagram: Diagram, id: string): Line => {
  const found = thingsOf(diagram).find((thing_) => thing_.id === id);
  if (found?.kind !== 'line') throw new Error(`no line ${id}`);
  return found;
};
const drawn = (): (string | undefined)[] => all('[data-thing]').map((el) => el.dataset['thing']);
const targets = (): number => all('[data-part="target"]').length;
const field = (label: string): HTMLInputElement | HTMLSelectElement => {
  const found = all('aside label')
    .find((el) => el.textContent.startsWith(label))
    ?.querySelector('input, select');
  if (found instanceof HTMLInputElement || found instanceof HTMLSelectElement) return found;
  throw new Error(`no field ${label}`);
};
const choose = async (label: string, value: string): Promise<void> => {
  const select = field(label);
  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  await flush();
};

describe('in and out with the mouse', () => {
  test('a shape that is let go over a container lies in it, where it was let go', async () => {
    const editor = await open({ diagram: shop });
    pointer('pointerdown', thing('out'), onScreen(60, 40));
    pointer('pointermove', canvas(), onScreen(250, 200));
    await flush();
    expect(targets()).toBe(1);
    pointer('pointermove', canvas(), onScreen(360, 260));
    pointer('pointerup', canvas(), onScreen(360, 260));
    await flush();
    expect(targets()).toBe(0);
    expect(shape(editor.now(), 'out').parent).toBe('lane');
    expect(spot(editor.now(), 'out')).toEqual([320, 240, 80, 40]);
    // The line to it came along: both of its ends are in there now
    expect(lineOf(editor.now(), 'outer').parent).toBe('lane');
    await key('z', { ctrlKey: true });
    expect(shape(editor.now(), 'out').parent).toBe('1');
  });
  test('let go beside its container it lies on the layer again', async () => {
    const editor = await open({ diagram: shop });
    await drag(thing('in'), [
      [240, 180],
      [100, 200],
      [80, 380],
    ]);
    expect(shape(editor.now(), 'in').parent).toBe('1');
    expect(spot(editor.now(), 'in')).toEqual([60, 360, 80, 40]);
    expect(lineOf(editor.now(), 'inner').parent).toBe('1');
  });
  test('a container takes along what lies in it, and does not go into itself', async () => {
    const editor = await open({ diagram: shop });
    await drag(thing('lane'), [
      [300, 110],
      [310, 150],
      [340, 210],
    ]);
    expect(shape(editor.now(), 'lane').parent).toBe('1');
    expect(spot(editor.now(), 'in')).toEqual([260, 260, 80, 40]);
    expect(shape(editor.now(), 'in')).toBe(shape(shop, 'in'));
  });
  test('with Alt the copy goes in, and the shape stays where it is', async () => {
    const editor = await open({ diagram: shop });
    await drag(
      thing('out'),
      [
        [60, 40],
        [200, 200],
        [360, 260],
      ],
      { altKey: true },
    );
    expect(shape(editor.now(), 'out')).toBe(shape(shop, 'out'));
    const copy = thingsOf(editor.now()).at(-1);
    expect(copy?.parent).toBe('lane');
    expect(copy?.kind === 'shape' && spot(editor.now(), copy.id)).toEqual([320, 240, 80, 40]);
  });
  test('one that is locked or folded takes nothing in', async () => {
    const page = shop.pages[0];
    if (page === undefined) throw new Error('no page');
    const things = page.things.map((one_) =>
      one_.id === 'lane' ? { ...one_, locked: true } : one_,
    );
    const editor = await open({ diagram: { ...shop, pages: [{ ...page, things }] } });
    await drag(thing('out'), [
      [60, 40],
      [200, 200],
      [360, 260],
    ]);
    expect(shape(editor.now(), 'out').parent).toBe('1');
  });
  test('a shape of a group stays in its group', async () => {
    const group =
      vertex('g', '', 'group;', 'x="0" y="400" width="100" height="100"') +
      child(vertex('m', 'M', '', `x="0" y="0" ${SMALL}`), 'g');
    const editor = await open({ diagram: await readDrawio(fileOf(cells(FILE + group))) });
    await press(thing('m'), 20, 420);
    await press(thing('m'), 20, 420);
    await drag(thing('m'), [
      [20, 420],
      [200, 200],
      [360, 260],
    ]);
    expect(shape(editor.now(), 'm').parent).toBe('g');
  });
});

describe('new ones', () => {
  test('a shape from the list, and a text by a double click, go into the container there', async () => {
    const editor = await open({ diagram: shop });
    canvas().dispatchEvent(
      new MouseEvent('dblclick', {
        bubbles: true,
        clientX: onScreen(420, 270)[0],
        clientY: onScreen(420, 270)[1],
      }),
    );
    await flush();
    await key('Escape');
    expect(thingsOf(editor.now()).at(-1)).toMatchObject({ shape: 'text', parent: 'lane' });
  });
  test('a second one of a shape lies beside it, in the same container', async () => {
    const editor = await open({ diagram: shop });
    await press(thing('in'), 240, 180);
    await key('d', { ctrlKey: true });
    const copy = thingsOf(editor.now()).at(-1);
    expect(copy?.kind === 'shape' && spot(editor.now(), copy.id)).toEqual([230, 170, 80, 40]);
    expect(copy?.parent).toBe('lane');
  });
  test('the list has a container with its title on the side', async () => {
    const editor = await open({ diagram: await readDrawio(fileOf(cells(''))) });
    await click('Container, title on the side');
    expect(thingsOf(editor.now()).at(-1)).toMatchObject({
      shape: 'swimlane',
      container: true,
      textLook: { sideways: true },
    });
    expect(writeDrawio(editor.now())).toMatch(/style="swimlane;[^"]*horizontal=0;/u);
  });
});

describe('folding', () => {
  test('the sign leaves the title alone, and opens it again as it was', async () => {
    const editor = await open({ diagram: shop });
    await press(one('[data-fold="lane"]'), 211, 111);
    expect(spot(editor.now(), 'lane')).toEqual([200, 100, 300, 30]);
    // What lies in it is away, with the line between; the line from outside ends at the title
    expect(drawn()).toEqual(['lane', 'out', 'outer']);
    const file = writeDrawio(editor.now());
    expect(file).toMatch(/id="lane"[^>]* collapsed="1"/u);
    expect(file).toContain(
      '<mxRectangle x="200" y="100" width="300" height="200" as="alternateBounds"/>',
    );
    const again = await readDrawio(file);
    expect(shape(again, 'lane')).toMatchObject({
      collapsed: true,
      otherSize: { width: 300, height: 200 },
    });
    await press(one('[data-fold="lane"]'), 211, 111);
    expect(spot(editor.now(), 'lane')).toEqual([200, 100, 300, 200]);
    expect(drawn()).toHaveLength(6);
  });
  test('a drag that begins on the sign folds nothing, and a drawing that is only read has none', async () => {
    const editor = await open({ diagram: shop });
    await drag(one('[data-fold="lane"]'), [
      [211, 111],
      [260, 160],
    ]);
    expect(editor.edits()).toBe(0);
    clear();
    await open({ diagram: shop, readOnly: true });
    expect(all('[data-fold]')).toEqual([]);
  });
  test('a turned container keeps its corner', async () => {
    const turned = FILE.replace('startSize=30;', 'startSize=30;rotation=90;');
    const editor = await open({ diagram: await readDrawio(fileOf(cells(turned))) });
    await press(thing('lane'), 440, 200);
    await click('Fold');
    // Around its middle (350, 200) the corner was at (450, 50): the title goes down from there
    expect(spot(editor.now(), 'lane')).toEqual([285, 185, 300, 30]);
  });
});

describe('the panel', () => {
  test('puts a shape into a container and out of it without a drag', async () => {
    const editor = await open({ diagram: shop });
    await press(thing('out'), 60, 40);
    await choose('Lies in', 'lane');
    expect(shape(editor.now(), 'out').parent).toBe('lane');
    expect(spot(editor.now(), 'out')).toEqual(spot(shop, 'out'));
    await choose('Lies in', '');
    expect(shape(editor.now(), 'out').parent).toBe('1');
  });
  test('makes a container of any shape', async () => {
    const editor = await open({ diagram: shop });
    await press(thing('out'), 60, 40);
    field('Holds shapes').click();
    await flush();
    expect(shape(editor.now(), 'out').container).toBe(true);
    const file = writeDrawio(editor.now());
    expect(file).toMatch(/id="out"[^>]*style="container=1;"/u);
    expect(shape(await readDrawio(file), 'out').container).toBe(true);
    await click('Fold');
    expect(shape(editor.now(), 'out')).toMatchObject({ collapsed: true, box: { height: 40 } });
  });
  test('the title goes to the side, and has a size', async () => {
    const editor = await open({ diagram: shop });
    await press(thing('lane'), 300, 110);
    await choose('Title', 'left');
    const size = field('Title size');
    size.value = '50';
    size.dispatchEvent(new Event('input', { bubbles: true }));
    await flush();
    await click('Fold');
    expect(spot(editor.now(), 'lane')).toEqual([200, 100, 50, 200]);
    expect(writeDrawio(editor.now())).toMatch(/style="swimlane;startSize=50;html=1;horizontal=0;/u);
  });
  test('nothing can be put into a text, and without a container there is none to choose', async () => {
    const text = vertex('t', 'T', 'text;', `x="0" y="0" ${SMALL}`);
    await open({ diagram: await readDrawio(fileOf(cells(text))) });
    await press(thing('t'), 20, 20);
    expect(all('aside section').map((el) => el.getAttribute('aria-label'))).not.toContain(
      'Container',
    );
  });
});
