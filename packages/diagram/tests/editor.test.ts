/** The editor as it is used: by a mouse, a finger and the keyboard. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { one } from '../../../tests/stage';
import { readDrawio } from '../src/file/read';
import type { Diagram, Line } from '../src/model';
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
  said,
  shape,
  textsOf,
  thing,
  thingsOf,
} from './editorStage';
import { cells, fileOf, PAIR, vertex } from './samples';

setupDom();
let pair: Diagram;
beforeAll(async () => {
  pair = await readDrawio(fileOf(cells(PAIR)));
});
afterEach(clear);

const lastLine = (diagram: Diagram): Line => {
  const line = thingsOf(diagram).findLast((one_): one_ is Line => one_.kind === 'line');
  if (line === undefined) throw new Error('no line');
  return line;
};

describe('a mouse', () => {
  test('chooses, moves on the grid as one step, and undo takes it back', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('a'), 60, 60);
    expect(said()).toBe('Rectangle “One”, 1 of 3');
    await drag(thing('a'), [
      [60, 60],
      [70, 66],
      [83, 91],
    ]);
    expect(shape(editor.now(), 'a').box).toMatchObject({ x: 60, y: 70 });
    expect(editor.edits()).toBe(1);
    await click('Undo');
    expect(shape(editor.now(), 'a').box).toMatchObject({ x: 40, y: 40 });
    await click('Redo');
    expect(shape(editor.now(), 'a').box).toMatchObject({ x: 60, y: 70 });
  });
  test('Shift keeps to one axis, Ctrl leaves the grid, and Alt drags a copy', async () => {
    const editor = await open({ diagram: pair });
    await drag(
      thing('a'),
      [
        [60, 60],
        [100, 66],
      ],
      { shiftKey: true },
    );
    expect(shape(editor.now(), 'a').box).toMatchObject({ x: 80, y: 40 });
    await drag(
      thing('a'),
      [
        [100, 60],
        [103, 72],
      ],
      { ctrlKey: true },
    );
    expect(shape(editor.now(), 'a').box).toMatchObject({ x: 83, y: 52 });
    await drag(
      thing('a'),
      [
        [100, 60],
        [100, 260],
      ],
      { altKey: true },
    );
    expect(textsOf(editor.now())).toEqual(['One', 'Two', 'goes', 'One']);
    expect(shape(editor.now(), 'a').box).toMatchObject({ x: 83, y: 52 });
  });
  test('Escape in the middle of a drag leaves everything as it was', async () => {
    const editor = await open({ diagram: pair });
    pointer('pointerdown', thing('a'), onScreen(60, 60));
    pointer('pointermove', canvas(), onScreen(160, 160));
    await flush();
    expect(thing('a').getAttribute('transform')).toBe('translate(140 140)');
    expect(await key('Escape')).toBe(true);
    pointer('pointerup', canvas(), onScreen(160, 160));
    await flush();
    expect(thing('a').getAttribute('transform')).toBe('translate(40 40)');
    expect(editor.edits()).toBe(0);
  });
  test('a frame chooses what is wholly in it, and both are moved with the line between', async () => {
    const editor = await open({ diagram: pair });
    await drag(canvas(), [
      [20, 20],
      [200, 200],
    ]);
    expect(said()).toBe('Rectangle “One”, 1 of 3');
    await drag(canvas(), [
      [20, 20],
      [450, 200],
    ]);
    expect(said()).toBe('3 selected');
    await drag(thing('b'), [
      [320, 60],
      [320, 160],
    ]);
    expect(shape(editor.now(), 'a').box.y).toBe(140);
    expect(shape(editor.now(), 'b').box.y).toBe(140);
    await press(canvas(), 700, 500);
    expect(said()).toBe('');
  });
  test('handles change the size and the turn', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('a'), 60, 60);
    await drag(one('[data-handle="se"]'), [
      [160, 100],
      [200, 128],
    ]);
    expect(shape(editor.now(), 'a').box).toEqual({ x: 40, y: 40, width: 160, height: 90 });
    await drag(
      one('[data-turn]'),
      [
        [120, 0],
        [300, 85],
      ],
      { shiftKey: true },
    );
    expect(shape(editor.now(), 'a').rotation).toBe(90);
  });
  test('two shapes are pulled together', async () => {
    const editor = await open({ diagram: pair });
    await drag(canvas(), [
      [20, 20],
      [450, 200],
    ]);
    await drag(one('[data-handle="e"]'), [
      [400, 70],
      [760, 70],
    ]);
    expect(shape(editor.now(), 'a').box).toMatchObject({ x: 40, width: 240 });
    expect(shape(editor.now(), 'b').box).toMatchObject({ x: 560, width: 200 });
  });
});

describe('lines', () => {
  test('are drawn from a side of a shape to another one, or to a free point', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('b'), 350, 70);
    await drag(one('[data-side="s"]'), [
      [350, 124],
      [200, 150],
      [100, 85],
    ]);
    expect(lastLine(editor.now())).toMatchObject({
      from: { thing: 'b', at: undefined },
      to: { thing: 'a', at: undefined },
    });
    await press(thing('b'), 350, 70);
    await drag(one('[data-side="s"]'), [
      [350, 124],
      [352, 304],
    ]);
    expect(lastLine(editor.now()).to).toEqual({
      thing: undefined,
      at: undefined,
      point: { x: 350, y: 300 },
    });
  });
  test('near the middle of a side they are fixed there', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('b'), 350, 70);
    await drag(one('[data-side="s"]'), [
      [350, 124],
      [102, 97],
    ]);
    expect(lastLine(editor.now()).to).toMatchObject({ thing: 'a', at: { x: 0.5, y: 1 } });
  });
  test('a press on a side adds the same shape there, joined', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('b'), 350, 70);
    await press(one('[data-side="s"]'), 350, 124);
    const made = thingsOf(editor.now())[3];
    expect(made).toMatchObject({
      shape: 'ellipse',
      box: { x: 300, y: 160 },
      look: { fill: '#d6e8fb' },
      text: [],
    });
    expect(lastLine(editor.now())).toMatchObject({ from: { thing: 'b' }, to: { thing: made?.id } });
  });
  test('an end is taken to another place, and the line goes when its shape does', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('l'), 230, 70);
    expect(said()).toBe('Line “goes”, 3 of 3');
    await drag(one('[data-end="to"]'), [
      [300, 70],
      [240, 200],
    ]);
    expect(lastLine(editor.now()).to.point).toEqual({ x: 240, y: 200 });
    await press(thing('a'), 60, 60);
    await key('Delete');
    expect(textsOf(editor.now())).toEqual(['Two']);
  });
  test('the line tool begins anywhere, and is put away after one line', async () => {
    const editor = await open({ diagram: pair });
    await click('Draw a line');
    await drag(canvas(), [
      [50, 200],
      [205, 304],
    ]);
    expect(lastLine(editor.now())).toMatchObject({
      from: { point: { x: 50, y: 200 } },
      to: { point: { x: 210, y: 300 } },
    });
    expect(canvas().dataset['tool']).toBe('select');
  });
});

describe('a finger', () => {
  const touch = { pointerType: 'touch' };
  test('moves the sheet, chooses by a tap, and then moves the thing', async () => {
    const editor = await open({ diagram: pair });
    const [before] = onScreen(0, 0);
    await drag(
      thing('a'),
      [
        [60, 60],
        [100, 60],
        [160, 60],
      ],
      touch,
    );
    expect(onScreen(0, 0)[0] - before).toBeGreaterThan(50);
    expect(editor.edits()).toBe(0);
    await press(thing('a'), 60, 60, touch);
    expect(said()).toStartWith('Rectangle “One”');
    await drag(
      thing('a'),
      [
        [60, 60],
        [100, 60],
        [160, 60],
      ],
      touch,
    );
    expect(shape(editor.now(), 'a').box.x).toBe(140);
  });
});

test('a group is chosen first, and what is in it by the next press', async () => {
  const group = vertex('g', '', 'group', 'x="40" y="40" width="200" height="100"');
  const inner = vertex('i', 'In', '', 'x="10" y="10" width="80" height="40"').replace(
    'parent="1"',
    'parent="g"',
  );
  const next = vertex('j', 'Next', '', 'x="10" y="55" width="80" height="40"').replace(
    'parent="1"',
    'parent="g"',
  );
  const editor = await open({ diagram: await readDrawio(cells(group + inner + next)) });
  await press(thing('i'), 60, 60);
  expect(said()).toStartWith('Group');
  await drag(one('[data-handle="se"]'), [
    [240, 140],
    [440, 140],
  ]);
  expect(shape(editor.now(), 'i').box).toEqual({ x: 20, y: 10, width: 160, height: 40 });
  await press(thing('i'), 80, 60);
  expect(said()).toStartWith('Rectangle “In”');
  // What lies beside it in the group is now chosen at once
  await press(thing('j'), 80, 120);
  expect(said()).toStartWith('Rectangle “Next”');
});
