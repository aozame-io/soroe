/** Bending a line and moving its text: with the mouse on the line, and with the panel. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import { bentTo, textPlace } from '../src/lines/bends';
import type { Diagram, Line } from '../src/model';
import { canvas, clear, click, drag, key, open, press, thing, thingsOf } from './editorStage';
import { cells, fileOf, PAIR } from './samples';

setupDom();
let pair: Diagram;
let straight: Diagram;
beforeAll(async () => {
  pair = await readDrawio(fileOf(cells(PAIR)));
  straight = await readDrawio(fileOf(cells(PAIR.replace('edgeStyle=orthogonalEdgeStyle;', ''))));
});
afterEach(clear);

const lineOf = (diagram: Diagram): Line => {
  const line = thingsOf(diagram).find(({ kind }) => kind === 'line');
  if (line?.kind !== 'line') throw new Error('no line');
  return line;
};
/** The line goes from (160, 70) to (300, 70). */
const choose = (): Promise<void> => press(thing('l'), 180, 70);
const field = async (label: string, value: string, at = 0): Promise<void> => {
  const input = all('aside label')
    .filter((el) => el.textContent.startsWith(label))
    .at(at)
    ?.querySelector('input');
  if (input === null || input === undefined) throw new Error(`no field ${label}`);
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await flush();
};

describe('with the mouse', () => {
  test('a piece goes where it is dragged, on the grid, as one step that Undo takes back', async () => {
    const editor = await open({ diagram: pair });
    await choose();
    await drag(one('[data-bend]'), [
      [230, 70],
      [235, 120],
      [240, 158],
    ]);
    expect(lineOf(editor.now()).via).toEqual([{ x: 230, y: 160 }]);
    expect(editor.edits()).toBe(1);
    const back = await readDrawio(writeDrawio(editor.now()));
    expect(lineOf(back).via).toEqual([{ x: 230, y: 160 }]);
    await click('Undo');
    expect(lineOf(editor.now()).via).toEqual([]);
  });
  test('a straight line gets a corner, which goes away again on the straight way', async () => {
    const editor = await open({ diagram: straight });
    await choose();
    await drag(one('[data-bend]'), [
      [230, 70],
      [230, 150],
    ]);
    expect(lineOf(editor.now()).via).toEqual([{ x: 230, y: 150 }]);
    const corner = all('[data-bend]').at(-1);
    if (corner === undefined) throw new Error('no corner');
    await drag(corner, [
      [230, 150],
      [230, 72],
    ]);
    expect(lineOf(editor.now()).via).toEqual([]);
  });
  test('a piece that comes back to its place holds the line no longer', async () => {
    const editor = await open({ diagram: pair });
    await choose();
    await drag(one('[data-bend]'), [
      [230, 70],
      [230, 160],
      [230, 71],
    ]);
    expect(lineOf(editor.now()).via).toEqual([]);
  });
  test('Escape in the middle of it leaves the line as it was', async () => {
    const editor = await open({ diagram: pair });
    await choose();
    canvas().focus();
    const grip = one('[data-bend]');
    const send = (name: string, target: Element, clientX: number, clientY: number): void => {
      target.dispatchEvent(
        new PointerEvent(name, {
          bubbles: true,
          cancelable: true,
          clientX,
          clientY,
          pointerId: 1,
          button: 0,
          pointerType: 'mouse',
        }),
      );
    };
    send('pointerdown', grip, 100, 100);
    send('pointermove', canvas(), 100, 200);
    await key('Escape');
    send('pointerup', canvas(), 100, 200);
    await flush();
    expect(editor.edits()).toBe(0);
  });
  test('the text goes along the line and beside it', async () => {
    const editor = await open({ diagram: pair });
    await choose();
    await drag(one('[data-text]'), [
      [230, 84],
      [250, 84],
      [265, 54],
    ]);
    const { textAt, textBy } = lineOf(editor.now());
    expect(textAt.x).toBeCloseTo(0.5, 4);
    expect(textAt.y).toBeCloseTo(30, 4);
    expect(textBy).toEqual({ x: 0, y: 0 });
  });
});

describe('with the panel', () => {
  test('a corner is added, put by its numbers and taken away', async () => {
    const editor = await open({ diagram: pair });
    await choose();
    await click('Add a corner');
    expect(lineOf(editor.now()).via).toEqual([{ x: 230, y: 90 }]);
    await field('Y', '200');
    await field('X', '240');
    expect(lineOf(editor.now()).via).toEqual([{ x: 240, y: 200 }]);
    await click('Remove corner 1');
    expect(lineOf(editor.now()).via).toEqual([]);
  });
  test('the line finds its own way again, and turns around', async () => {
    const editor = await open({ diagram: pair });
    await choose();
    expect(one('[aria-label="Let it find its own way"]')).toHaveProperty('disabled', true);
    await click('Add a corner');
    await click('Let it find its own way');
    expect(lineOf(editor.now()).via).toEqual([]);
    await click('Turn around');
    const { from, to, start, end } = lineOf(editor.now());
    expect([from.thing, to.thing, start.head, end.head]).toEqual(['b', 'a', 'classic', 'none']);
  });
  test('a text that is a thing of its own on the line stays where it is when that turns around', async () => {
    const label =
      '<mxCell id="t" value="yes" style="edgeLabel;html=1;" vertex="1" connectable="0" parent="l">' +
      '<mxGeometry x="0.5" y="12" relative="1" as="geometry"/></mxCell>';
    const editor = await open({ diagram: await readDrawio(fileOf(cells(PAIR + label))) });
    const spot = (): string | null => thing('t').getAttribute('transform');
    const before = spot();
    await choose();
    await click('Turn around');
    expect(lineOf(editor.now()).from.thing).toBe('b');
    expect(spot()).toBe(before);
    expect(writeDrawio(editor.now())).toContain('<mxGeometry x="-0.5" y="-12" relative="1"');
  });
  test('the numbers of the text', async () => {
    const editor = await open({ diagram: pair });
    await choose();
    await field('Text along the line', '75');
    await field('Text beside the line', '-12');
    expect(lineOf(editor.now()).textAt).toEqual({ x: 0.5, y: -12 });
  });
  test('several lines have no corners of their own to choose from', async () => {
    await open({ diagram: pair });
    canvas().focus();
    await key('a', { ctrlKey: true });
    expect(all('[aria-label="Add a corner"]')).toEqual([]);
    expect(all('[aria-label="Turn around"]')).toHaveLength(1);
  });
});

describe('the ways', () => {
  const points = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 80 },
    { x: 200, y: 80 },
  ];
  test('a piece in the middle takes both of its corners along', () => {
    const bend = { kind: 'piece', index: 1, point: { x: 100, y: 40 }, along: 'x' } as const;
    expect(bentTo(points, bend, { x: 60, y: 0 })).toEqual([
      { x: 60, y: 0 },
      { x: 60, y: 80 },
    ]);
  });
  test('a text near the line is on it, and beside a corner it keeps its distance', () => {
    const on = textPlace(points, { x: 50, y: 3 }, 6);
    expect(on.textAt.x).toBeCloseTo(-1 + 100 / 280, 5);
    expect([on.textAt.y, on.textBy]).toEqual([0, { x: 0, y: 0 }]);
    const { textAt, textBy } = textPlace(points, { x: 120, y: -20 }, 6);
    expect(textAt.y).toBe(0);
    expect(textBy.x).toBeCloseTo(20, 5);
    expect(textBy.y).toBeCloseTo(-20, 5);
  });
});
