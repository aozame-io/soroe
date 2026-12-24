/** The edits of a page, and the state of the editor, without a screen. */
import { describe, expect, test } from 'bun:test';

import { sceneOf } from '../src/draw/scene';
import { guessed } from '../src/draw/text';
import { copyOf, fromClipboard, toClipboard } from '../src/editor/copies';
import { createEditor, type Editor } from '../src/editor/editor';
import {
  continuedTo,
  moved,
  ordered,
  removed,
  withLine,
  withLook,
  withText,
  withTextLook,
} from '../src/editor/edits';
import { layerOf } from '../src/editor/layers';
import { placedAt, turnedTo } from '../src/editor/sizes';
import { retyped } from '../src/editor/typing';
import { readDrawio } from '../src/file/read';
import type { Diagram, Line, Page, Shape, Thing } from '../src/model';
import { cells, fileOf, PAIR, vertex } from './samples';

const pageOf = (diagram: Diagram): Page => {
  const [page] = diagram.pages;
  if (page === undefined) throw new Error('no page');
  return page;
};
const read = async (inside: string): Promise<Page> => pageOf(await readDrawio(cells(inside)));
const get = (page: Page, id: string): Thing => {
  const thing = page.things.find((one) => one.id === id);
  if (thing === undefined) throw new Error(`no ${id}`);
  return thing;
};
const shapeIn = (page: Page, id: string): Shape => {
  const thing = get(page, id);
  if (thing.kind !== 'shape') throw new Error('no shape');
  return thing;
};
const within = (parent: string, cell: string): string =>
  cell.replace('parent="1"', `parent="${parent}"`);
const TURNED =
  vertex('g', '', 'group;rotation=90;', 'x="0" y="0" width="100" height="100"') +
  within('g', vertex('i', '', '', 'x="0" y="0" width="20" height="20"'));
const ids = (page: Page): string[] => page.things.map((thing) => thing.id);

describe('moving', () => {
  test('in a turned group a thing still goes where the hand goes', async () => {
    const page = await read(TURNED);
    const options = { measure: guessed, live: false };
    const before = sceneOf(page, options).placed.get('i')?.box;
    const after = sceneOf(moved(page, ['i'], { x: 30, y: 0 }), options).placed.get('i')?.box;
    expect((after?.x ?? 0) - (before?.x ?? 0)).toBeCloseTo(30);
    expect((after?.y ?? 0) - (before?.y ?? 0)).toBeCloseTo(0);
  });
  test('the points of a line go along only when both of its ends do', async () => {
    const page = withLine(await read(PAIR), ['l'], { via: [{ x: 200, y: 200 }] });
    expect(get(moved(page, ['a'], { x: 10, y: 0 }), 'l')).toBe(get(page, 'l'));
    expect(get(moved(page, ['a', 'b'], { x: 10, y: 0 }), 'l')).toMatchObject({
      via: [{ x: 210, y: 200 }],
    });
    expect(moved(page, ['a'], { x: 0, y: 0 })).toBe(page);
  });
  test('to a place and a turn on the sheet, also from within a group', async () => {
    const page = await read(TURNED);
    const next = turnedTo(
      placedAt(page, new Map([['i', { x: 10, y: 20, width: 40, height: 40 }]])),
      ['i'],
      0,
    );
    const placed = sceneOf(next, { measure: guessed, live: false }).placed.get('i');
    expect(placed?.box.x).toBeCloseTo(10);
    expect(placed?.box.y).toBeCloseTo(20);
    expect(placed?.rotation).toBe(0);
  });
});

describe('taking away and order', () => {
  test('a shape goes with what is in it and its lines, a line alone goes alone', async () => {
    const page = await read(PAIR + within('a', vertex('i', '', '', 'width="5" height="5"')));
    expect(ids(removed(page, ['a']))).toEqual(['0', '1', 'b']);
    expect(ids(removed(page, ['l']))).toEqual(['0', '1', 'a', 'b', 'i']);
    expect(removed(page, ['nobody'])).toBe(page);
  });
  test('front, back, and one step', async () => {
    const page = await read(['a', 'b', 'c', 'd'].map((id) => vertex(id, '', '', '')).join(''));
    const orderOf = (next: Page): string => ids(next).slice(2).join('');
    expect(orderOf(ordered(page, ['b'], 'front'))).toBe('acdb');
    expect(orderOf(ordered(page, ['c'], 'back'))).toBe('cabd');
    expect(orderOf(ordered(page, ['a', 'b'], 'forward'))).toBe('cabd');
    expect(orderOf(ordered(page, ['c', 'd'], 'backward'))).toBe('acdb');
    expect(ordered(page, ['d'], 'forward')).toBe(page);
  });
  test('new things go into the front layer that is open', async () => {
    const page = await read(
      '<mxCell id="top" parent="0"/><mxCell id="shut" parent="0" visible="0"/>',
    );
    expect(layerOf(page)).toBe('top');
  });
});

describe('copies', () => {
  test('two shapes come with the line between them, under new ids', async () => {
    const page = await read(PAIR);
    const { page: next, ids: made } = copyOf(page, ['a', 'b'], { x: 10, y: 10 }, layerOf(page));
    expect(next.things).toHaveLength(8);
    expect(new Set(ids(next)).size).toBe(8);
    const line = next.things.at(-1);
    expect(line).toMatchObject({ kind: 'line', from: { thing: made[0] }, to: { thing: made[1] } });
    expect(shapeIn(next, made[0] ?? '').box).toMatchObject({ x: 50, y: 50 });
  });
  test('a line copied without its shapes stays where it was', async () => {
    const page = await read(PAIR);
    const { page: next, ids: made } = copyOf(page, ['l'], { x: 0, y: 50 }, layerOf(page));
    const line = get(next, made[0] ?? '');
    expect(line).toMatchObject({
      from: { point: { x: 160, y: 120 } },
      to: { point: { x: 300, y: 120 } },
    });
  });
  test('a copy out of a group stands where the original does', async () => {
    const page = await read(TURNED);
    const { page: next, ids: made } = copyOf(page, ['i'], { x: 0, y: 0 }, layerOf(page));
    expect(shapeIn(next, made[0] ?? '')).toMatchObject({ parent: '1', rotation: 90 });
    expect(shapeIn(next, made[0] ?? '').box.x).toBeCloseTo(80);
    expect(shapeIn(next, made[0] ?? '').box.y).toBeCloseTo(0);
  });
  test('through the clipboard, also percent-encoded, and other texts are left alone', async () => {
    const text = toClipboard(await read(PAIR), ['a', 'b'], '1');
    const things = await fromClipboard(text);
    expect(things?.map((thing) => thing.kind)).toEqual(['shape', 'shape', 'line']);
    expect(await fromClipboard(encodeURIComponent(text))).toHaveLength(3);
    expect(await fromClipboard('<p>Hello</p>')).toBeUndefined();
    expect(await fromClipboard('%3CmxGraphModel%E0')).toBeUndefined();
  });
  test('one after another on the same side stand in a row', async () => {
    const first = continuedTo(await read(PAIR), 'b', 's', 'orthogonal');
    const second = continuedTo(
      first?.page ?? pageOf({ pages: [], kept: undefined }),
      'b',
      's',
      'orthogonal',
    );
    if (first === undefined || second === undefined) throw new Error('none made');
    expect(shapeIn(second.page, first.id).box).toMatchObject({ x: 300, y: 160 });
    expect(shapeIn(second.page, second.id).box).toMatchObject({ x: 420, y: 160 });
    expect(continuedTo(second.page, 'l', 's', 'orthogonal')).toBeUndefined();
  });
});

test('a text keeps the look that all of it had, and loses one that only a part had', () => {
  expect(retyped([{ text: 'a', bold: true }], 'b')).toEqual([{ text: 'b', bold: true }]);
  expect(retyped([{ text: 'a', bold: true }, { text: 'c' }], 'b')).toEqual([{ text: 'b' }]);
  expect(retyped([{ text: 'a' }], '')).toEqual([]);
});

test('looks are for shapes and lines, and the same look is no edit', async () => {
  const page = await read(PAIR);
  const next = withTextLook(withLook(page, ids(page), { opacity: 0.5 }), ['l'], { size: 20 });
  expect(get(next, '1')).toBe(get(page, '1'));
  expect(get(next, 'l')).toMatchObject({ look: { opacity: 0.5 }, textLook: { size: 20 } });
  expect(withLine(page, ['a'], { curved: true })).toBe(page);
});

describe('the state', () => {
  const start = async (): Promise<{ editor: Editor; seen: Diagram[] }> => {
    const seen: Diagram[] = [];
    const diagram = await readDrawio(fileOf(cells(PAIR), cells('')));
    const onChange = (next: Diagram): void => {
      seen.push(next);
    };
    return {
      seen,
      editor: createEditor(diagram, { measure: guessed, onChange, onDraw: () => undefined }),
    };
  };
  test('choosing is no step to go back to, and what was undone is chosen again', async () => {
    const { editor, seen } = await start();
    editor.select(['a']);
    editor.edit((page) => withText(page, 'a', [{ text: 'x' }]));
    editor.select(['b']);
    expect(seen).toHaveLength(1);
    editor.undo();
    expect(editor.selection()).toEqual(['a']);
    expect(editor.canUndo()).toBe(false);
    expect(editor.canRedo()).toBe(true);
  });
  test('an edit that changes nothing is none', async () => {
    const { editor, seen } = await start();
    editor.draft(moved(editor.page(), ['a'], { x: 5, y: 5 }));
    editor.edit((page) => page, { select: ['a'] });
    expect(seen).toEqual([]);
    expect(editor.state().draft).toBeUndefined();
    expect(editor.selection()).toEqual(['a']);
  });
  test('read only, it takes no edit, and no way back', async () => {
    const { editor, seen } = await start();
    editor.edit((page) => removed(page, ['a']));
    editor.set({ fixed: true });
    editor.edit((page) => removed(page, ['b']));
    editor.undo();
    editor.draft(removed(editor.page(), ['b']));
    expect(seen).toHaveLength(1);
    expect(editor.scene().placed.has('b')).toBe(true);
  });
  test('pages: a new one, another name, and one less, down to the last', async () => {
    const { editor } = await start();
    editor.addPage('Three');
    expect(editor.page().name).toBe('Three');
    editor.renamePage(editor.page().id, 'Third');
    editor.removePage('p0');
    expect(editor.diagram().pages.map((page) => page.name)).toEqual(['Page 2', 'Third']);
    editor.removePage(editor.page().id);
    expect(editor.page().name).toBe('Page 2');
    editor.removePage('p1');
    expect(editor.diagram().pages).toHaveLength(1);
    editor.undo();
    expect(editor.page().name).toBe('Third');
  });
  test('a line knows where it ends, whatever is drawn', async () => {
    const { editor } = await start();
    const line = editor.page().things.find((thing): thing is Line => thing.kind === 'line');
    expect(editor.scene().lines.get(line?.id ?? '')?.points).toHaveLength(2);
    expect(editor.bounds(['a'])).toMatchObject({ x: 40, y: 40 });
  });
});
