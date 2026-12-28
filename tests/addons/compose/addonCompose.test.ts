/** @soroe/addon-compose without a page: the file, the tree, the layouts and the place of a drop. */
import { describe, expect, test } from 'bun:test';

import { indexAt, lineAt, standSideBySide } from '../../../packages/addon-compose/src/drop';
import { readScreen, writeScreen } from '../../../packages/addon-compose/src/file';
import { layoutElement, LAYOUTS, layoutHolds } from '../../../packages/addon-compose/src/layouts';
import {
  find,
  insert,
  move,
  placeOf,
  remove,
  type ScreenNode,
  setProp,
  stepPlace,
  walk,
} from '../../../packages/addon-compose/src/tree';

const FILE = {
  title: 'Pages/Home',
  root: {
    layout: 'column',
    children: [
      { layout: 'heading', props: { text: 'Hi' } },
      { layout: 'row', children: [{ story: 'a--one' }, { story: 'a--two', props: { n: 2 } }] },
    ],
  },
};
const { root } = readScreen(FILE);
const ids = (node: ScreenNode): string[] => walk(node).map(({ id }) => id);
const leaf = (id: string): ScreenNode => ({
  id,
  part: { story: 'b--new' },
  props: {},
  children: [],
});

describe('the file', () => {
  test('a node is named after its place', () => {
    expect(ids(root)).toEqual(['root', 'root.0', 'root.1', 'root.1.0', 'root.1.1']);
    expect(find(root, 'root.1.1')).toMatchObject({ part: { story: 'a--two' }, props: { n: 2 } });
  });

  test('an empty file is an empty column with some room around it', () => {
    expect(readScreen({})).toEqual({
      title: undefined,
      root: { id: 'root', part: { layout: 'column' }, props: { padding: 24 }, children: [] },
    });
  });

  test('what is written reads the same, and leaves out what is empty', () => {
    const text = writeScreen(readScreen(FILE));
    expect(JSON.parse(text)).toEqual(FILE);
    expect(text.endsWith('}\n')).toBe(true);
    expect(JSON.parse(writeScreen(readScreen({ root: { story: 'a--one' } })))).toEqual({
      root: { story: 'a--one' },
    });
  });

  test.each([
    [[], 'A screen file must hold an object'],
    [{ title: 1 }, '"title" must be a text'],
    [{ title: 'a'.repeat(501) }, '"title" has 501 characters, and may have 500'],
    [{ root: 'a--one' }, 'root: a part must be an object'],
    [
      { root: { layout: 'stack' } },
      'root: a part needs "story" (an id) or "layout" (column, row, grid, heading, text)',
    ],
    [
      { root: { layout: 'row', children: [{ story: 'a', props: [] }] } },
      'root.0: "props" must be an object',
    ],
    [{ root: { story: 'a', children: {} } }, 'root: "children" must be a list'],
  ])('%j is refused', (file, message) => {
    expect(() => readScreen(file)).toThrow(message);
  });
});

describe('the tree', () => {
  test('insert, remove and setProp leave the tree they got as it was', () => {
    const before = structuredClone(root);
    const more = insert(root, leaf('new'), { parent: 'root.1', index: 1 });
    expect(ids(more)).toEqual(['root', 'root.0', 'root.1', 'root.1.0', 'new', 'root.1.1']);
    expect(ids(remove(more, 'root.1'))).toEqual(['root', 'root.0']);
    expect(find(setProp(root, 'root.0', 'text', 'Yo'), 'root.0')?.props).toEqual({ text: 'Yo' });
    expect(find(setProp(root, 'root.1.1', 'n', undefined), 'root.1.1')?.props).toEqual({});
    expect(root).toEqual(before);
  });

  test('the root and a node that is not there cannot be removed', () => {
    expect(remove(root, 'root')).toBe(root);
    expect(remove(root, 'nope')).toBe(root);
    expect(placeOf(root, 'root')).toBeUndefined();
  });

  test('a place counts the node that moves, so "after the next one" is two further', () => {
    expect(ids(move(root, 'root.0', { parent: 'root', index: 2 }))).toEqual([
      'root',
      'root.1',
      'root.1.0',
      'root.1.1',
      'root.0',
    ]);
    expect(ids(move(root, 'root.1.1', { parent: 'root', index: 0 }))).toEqual([
      'root',
      'root.1.1',
      'root.0',
      'root.1',
      'root.1.0',
    ]);
  });

  test('a node does not move into itself', () => {
    expect(move(root, 'root.1', { parent: 'root.1', index: 0 })).toBe(root);
    expect(move(root, 'nope', { parent: 'root', index: 0 })).toBe(root);
  });

  test('steps with the buttons', () => {
    const holds = ({ part }: ScreenNode): boolean => 'layout' in part && layoutHolds(part.layout);
    expect(stepPlace(root, 'root.0', 'up', holds)).toBeUndefined();
    expect(stepPlace(root, 'root.1', 'up', holds)).toEqual({ parent: 'root', index: 0 });
    expect(stepPlace(root, 'root.0', 'down', holds)).toEqual({ parent: 'root', index: 2 });
    expect(stepPlace(root, 'root.1', 'down', holds)).toBeUndefined();
    expect(stepPlace(root, 'root.1.0', 'out', holds)).toEqual({ parent: 'root', index: 2 });
    expect(stepPlace(root, 'root.0', 'out', holds)).toBeUndefined();
    // A heading holds nothing, a row does
    expect(stepPlace(root, 'root.1', 'in', holds)).toBeUndefined();
    const swapped = move(root, 'root.0', { parent: 'root', index: 2 });
    expect(stepPlace(swapped, 'root.0', 'in', holds)).toEqual({ parent: 'root.1', index: 2 });
    expect(stepPlace(root, 'root', 'up', holds)).toBeUndefined();
  });
});

describe('the layouts', () => {
  test('every layout draws with its defaults', () => {
    expect(LAYOUTS.map((name) => layoutElement(name, {}).tag)).toEqual([
      'div',
      'div',
      'div',
      'h2',
      'p',
    ]);
    expect(layoutElement('column', {}).style).toEqual({
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
      alignItems: 'stretch',
    });
    expect(layoutElement('column', { padding: 8 }).style).toMatchObject({ padding: '8px' });
    expect(layoutElement('row', { justify: 'end' }).style).toMatchObject({
      flexWrap: 'wrap',
      justifyContent: 'end',
    });
    expect(layoutElement('heading', { level: 3, text: 'A' })).toEqual({ tag: 'h3', text: 'A' });
    expect(layoutElement('text', {})).toEqual({ tag: 'p', text: 'Text' });
  });

  test('a grid has fewer columns where they would get too narrow', () => {
    expect(layoutElement('grid', { columns: 2, gap: 10, minWidth: 150 }).style).toEqual({
      display: 'grid',
      gap: '10px',
      gridTemplateColumns:
        'repeat(auto-fit, minmax(min(100%, max(150px, (100% - 10px) / 2)), 1fr))',
    });
  });

  test('a size that is no number, or below zero, is zero', () => {
    expect(layoutElement('row', { gap: -4 }).style).toMatchObject({ gap: '0px' });
    expect(layoutElement('grid', { columns: 'many', gap: '1em' }).style).toMatchObject({
      gap: '0px',
      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, max(200px, (100% - 0px) / 1)), 1fr))',
    });
  });
});

describe('the place of a drop', () => {
  const box = (left: number, top: number, width = 100, height = 40) => ({
    left,
    top,
    right: left + width,
    bottom: top + height,
  });
  const column = [box(0, 0), box(0, 50), box(0, 100)];
  const row = [box(0, 0), box(110, 0), box(0, 50)]; // wraps

  test('in a column, the middle of a part decides', () => {
    const at = (y: number): number => indexAt(column, { x: 5, y }, { sideBySide: false });
    expect([at(-5), at(19), at(21), at(69), at(71), at(500)]).toEqual([0, 0, 1, 1, 2, 3]);
    expect(indexAt([], { x: 0, y: 0 }, { sideBySide: false })).toBe(0);
  });

  test('in a row, the line first and then the middle', () => {
    const at = (x: number, y: number): number => indexAt(row, { x, y }, { sideBySide: true });
    expect([
      at(10, 10),
      at(60, 10),
      at(170, 10),
      at(500, 10),
      at(10, 60),
      at(90, 60),
      at(10, 200),
    ]).toEqual([0, 1, 2, 2, 2, 3, 3]);
  });

  test('from right to left, the other half', () => {
    const rtl = [box(110, 0), box(0, 0)];
    const at = (x: number): number => indexAt(rtl, { x, y: 10 }, { sideBySide: true, rtl: true });
    expect([at(200), at(140), at(60), at(10)]).toEqual([0, 1, 1, 2]);
  });

  test('two parts tell how they stand', () => {
    expect(standSideBySide(column)).toBe(false);
    expect(standSideBySide(row)).toBe(true);
    expect(standSideBySide([box(0, 0)])).toBeUndefined();
  });

  test('the line is before the part, or after the last one', () => {
    const holder = box(0, 0, 300, 200);
    expect(lineAt(column, 1, holder, { sideBySide: false })).toEqual({
      left: 0,
      right: 300,
      top: 43,
      bottom: 46,
    });
    expect(lineAt(column, 3, holder, { sideBySide: false })).toEqual({
      left: 0,
      right: 300,
      top: 144,
      bottom: 147,
    });
    expect(lineAt(row, 1, holder, { sideBySide: true })).toEqual({
      left: 103,
      right: 106,
      top: 0,
      bottom: 40,
    });
    expect(lineAt(row, 3, holder, { sideBySide: true })).toEqual({
      left: 104,
      right: 107,
      top: 50,
      bottom: 90,
    });
    expect(lineAt(row, 0, holder, { sideBySide: true, rtl: true })).toEqual({
      left: 104,
      right: 107,
      top: 0,
      bottom: 40,
    });
    expect(lineAt([], 0, holder, { sideBySide: false })).toEqual({
      left: 0,
      right: 300,
      top: 0,
      bottom: 3,
    });
  });
});
