/** @soroe/addon-compose: what the panel keeps of a screen, and its steps. */
import { expect, test } from 'bun:test';

import { readScreen } from '../../../packages/addon-compose/src/file';
import type { Drawn, PartInfo } from '../../../packages/addon-compose/src/shared';
import {
  added,
  drawn,
  dropped,
  fieldsOf,
  isSaved,
  labelOf,
  picked,
  placed,
  propSet,
  redo,
  removed,
  selected,
  type State,
  stepped,
  undo,
} from '../../../packages/addon-compose/src/state';
import { find, type ScreenNode, walk } from '../../../packages/addon-compose/src/tree';

const FILE = {
  root: {
    layout: 'column',
    children: [
      { layout: 'heading' },
      { story: 'card--plain', children: [{ story: 'tag--new' }] },
      { story: 'tag--new', props: { text: 'Hot' } },
    ],
  },
};
const info = (over: Partial<PartInfo>): PartInfo => ({
  name: 'Tag',
  fields: [],
  values: {},
  holds: false,
  customRender: false,
  ...over,
});
const told = (over: Partial<Drawn> = {}): Drawn => {
  const { root } = readScreen(FILE);
  return {
    key: 'home',
    title: undefined,
    saved: root,
    root,
    parts: {
      'card--plain': info({ name: 'Card', holds: true }),
      'tag--new': info({ fields: [{ name: 'text', kind: 'text' }], values: { text: 'New' } }),
    },
    palette: [
      { id: 'card--plain', title: 'Parts/Card', name: 'Plain' },
      { id: 'tag--new', title: 'Parts/Tag', name: 'New' },
      { id: 'chart--bars', title: 'Chart', name: 'Bars' },
    ],
    code: '',
    editing: true,
    ...over,
  };
};
const start = (): State => drawn(undefined, told());
const shape = ({ part, children }: ScreenNode): unknown[] =>
  'layout' in part
    ? [part.layout, ...children.map((c) => shape(c))]
    : [part.story, ...children.map((c) => shape(c))];
const TAG = { story: 'tag--new' };

test('a new part goes into the selected one if that holds parts, and after it if not', () => {
  const inRoot = added(start(), TAG, 'n1');
  expect(shape(inRoot.root)).toEqual([
    'column',
    ['heading'],
    ['card--plain', ['tag--new']],
    ['tag--new'],
    ['tag--new'],
  ]);
  expect(inRoot.selected).toBe('n1');
  const afterHeading = added(picked(start(), 'root.0'), { layout: 'row' }, 'n2');
  expect(shape(afterHeading.root)).toEqual([
    'column',
    ['heading'],
    ['row'],
    ['card--plain', ['tag--new']],
    ['tag--new'],
  ]);
  const inCard = added(picked(start(), 'root.1'), TAG, 'n3');
  expect(shape(find(inCard.root, 'root.1') ?? inCard.root)).toEqual([
    'card--plain',
    ['tag--new'],
    ['tag--new'],
  ]);
  // A story that the canvas has not drawn yet holds nothing so far
  const unknown = added(picked(added(start(), { story: 'chart--bars' }, 'n4'), 'n4'), TAG, 'n5');
  expect(shape(unknown.root).at(-1)).toEqual(['tag--new']);
});

test('a drop puts a new part at its place, or moves one of the screen', () => {
  const place = { parent: 'root.1', index: 0 };
  const fresh = dropped(start(), { drag: { part: { layout: 'text' } }, place }, 'n1');
  expect(shape(find(fresh.root, 'root.1') ?? fresh.root)).toEqual([
    'card--plain',
    ['text'],
    ['tag--new'],
  ]);
  expect(fresh.selected).toBe('n1');
  const moved = dropped(start(), { drag: { node: 'root.2' }, place }, 'n2');
  expect(shape(moved.root)).toEqual([
    'column',
    ['heading'],
    ['card--plain', ['tag--new'], ['tag--new']],
  ]);
  expect(find(moved.root, 'root.2')?.props).toEqual({ text: 'Hot' });
  expect(moved.selected).toBe('root.2');
});

test('in the list, a place counts the other parts that are there', () => {
  const order = (id: string, parent: string, index?: number) =>
    find(placed(start(), id, parent, index).root, parent)?.children.map((node) => node.id);
  expect(order('root.0', 'root', 0)).toEqual(['root.0', 'root.1', 'root.2']);
  expect(order('root.0', 'root', 1)).toEqual(['root.1', 'root.0', 'root.2']);
  expect(order('root.0', 'root', 2)).toEqual(['root.1', 'root.2', 'root.0']);
  expect(order('root.2', 'root', 0)).toEqual(['root.2', 'root.0', 'root.1']);
  expect(order('root.0', 'root')).toEqual(['root.1', 'root.2', 'root.0']);
  expect(order('root.2', 'root.1', 0)).toEqual(['root.2', 'root.1.0']);
  expect(order('root.2', 'root.1')).toEqual(['root.1.0', 'root.2']);
  // Not into itself
  expect(placed(start(), 'root.1', 'root.1').past).toEqual([]);
});

test('a drop that changes nothing is no step', () => {
  const state = start();
  const same = dropped(
    state,
    { drag: { node: 'root.0' }, place: { parent: 'root', index: 1 } },
    'n',
  );
  expect(same.past).toEqual([]);
  expect(same.selected).toBe('root.0');
  expect(
    dropped(state, { drag: { node: 'root.1' }, place: { parent: 'root.1.0', index: 0 } }, 'n').past,
  ).toEqual([]);
  expect(dropped(state, { drag: { part: TAG }, place: { parent: 'gone', index: 0 } }, 'n')).toBe(
    state,
  );
});

test('after a part is taken away, the next one is selected, then the one before, then the one around', () => {
  const first = removed(picked(start(), 'root.0'));
  expect(first.selected).toBe('root.1');
  const last = removed(picked(start(), 'root.2'));
  expect(last.selected).toBe('root.1');
  const only = removed(picked(start(), 'root.1.0'));
  expect(only.selected).toBe('root.1');
  const state = start();
  expect(removed(state)).toBe(state); // the root stays
});

test('steps with the buttons move the selected part', () => {
  const down = stepped(picked(start(), 'root.0'), 'down');
  expect(shape(down.root)).toEqual([
    'column',
    ['card--plain', ['tag--new']],
    ['heading'],
    ['tag--new'],
  ]);
  const into = stepped(picked(start(), 'root.2'), 'in');
  expect(shape(into.root)).toEqual([
    'column',
    ['heading'],
    ['card--plain', ['tag--new'], ['tag--new']],
  ]);
  const out = stepped(into, 'out');
  expect(shape(out.root)).toEqual(shape(start().root));
  const state = picked(start(), 'root.0');
  expect(stepped(state, 'up')).toBe(state);
});

test('a prop keeps only what differs from the story', () => {
  const state = picked(start(), 'root.1.0');
  const changed = propSet(state, 'text', 'Sale');
  expect(selected(changed).props).toEqual({ text: 'Sale' });
  expect(propSet(changed, 'text', 'Sale')).toBe(changed);
  const back = propSet(changed, 'text', 'New');
  expect(selected(back).props).toEqual({});
  expect(selected(propSet(changed, 'text', undefined)).props).toEqual({});
  const layout = propSet(picked(start(), 'root'), 'gap', 16);
  expect(layout.past).toEqual([]);
  expect(selected(propSet(layout, 'gap', 8)).props).toEqual({ gap: 8 });
});

test('undo and redo walk the steps; a new step forgets what was undone', () => {
  const one = added(start(), TAG, 'n1');
  const two = removed(picked(one, 'root.0'));
  expect(undo(two).root).toBe(one.root);
  expect(shape(undo(undo(two)).root)).toEqual(shape(start().root));
  expect(redo(undo(two)).root).toBe(two.root);
  expect(undo(undo(undo(two))).past).toEqual([]);
  const start2 = start();
  expect(undo(start2)).toBe(start2);
  expect(redo(start2)).toBe(start2);
  const other = added(undo(two), { layout: 'row' }, 'n2');
  expect(other.future).toEqual([]);
  // The part that was selected is gone after the step back
  expect(undo(one).selected).toBe('root');
});

test('the screen is saved when it reads like its file, whatever the ids', () => {
  const state = start();
  expect(isSaved(state)).toBe(true);
  const more = added(state, TAG, 'n1');
  expect(isSaved(more)).toBe(false);
  expect(isSaved(removed(more))).toBe(true);
});

test('what the canvas drew updates what is known, and keeps the tree of the panel', () => {
  const mine = added(start(), TAG, 'n1');
  const again = drawn(mine, told({ code: '<a />', root: mine.root }));
  expect(again.root).toBe(mine.root);
  expect(again.code).toBe('<a />');
  expect(again.past).toHaveLength(1);
  // Saved: the file reads like the tree of the panel now
  const saved = drawn(
    mine,
    told({
      saved: readScreen({ root: { ...FILE.root, children: [...FILE.root.children, TAG] } }).root,
    }),
  );
  expect(saved.root).toBe(mine.root);
  expect(isSaved(saved)).toBe(true);
});

test('a file that changed under the panel is shown, and the tree from before is a step back', () => {
  const mine = added(start(), TAG, 'n1');
  const other = readScreen({ root: { layout: 'row' } }).root;
  const next = drawn(mine, told({ saved: other }));
  expect(next.root).toBe(other);
  expect(next.selected).toBe('root');
  expect(undo(next).root).toBe(mine.root);
});

test('the fields of a part, or why it has none', () => {
  const state = added(added(start(), { story: 'chart--bars' }, 'n1'), { story: 'gone--one' }, 'n2');
  const of = (id: string) => fieldsOf(state, find(state.root, id) ?? state.root);
  expect(of('root').fields.map(({ name }) => name)).toEqual(['gap', 'padding', 'align']);
  expect(of('root').values).toEqual({ gap: 16, padding: 0, align: 'stretch' });
  expect(of('root.2')).toEqual({
    fields: [{ name: 'text', kind: 'text' }],
    values: { text: 'New' },
  });
  expect(of('root.1').why).toBe('none');
  expect(of('n1')).toEqual({ fields: [], values: {} }); // not drawn yet
  expect(of('n2').why).toBe('missing');
  const custom = drawn(
    state,
    told({ root: state.root, parts: { 'chart--bars': info({ customRender: true }) } }),
  );
  expect(fieldsOf(custom, find(custom.root, 'n1') ?? custom.root).why).toBe('custom');
});

test('a part is listed by the last part of its title and the name of its story', () => {
  const state = added(start(), { story: 'gone--one' }, 'n1');
  expect(walk(state.root).map((node) => labelOf(state, node))).toEqual([
    undefined,
    undefined,
    'Card: Plain',
    'Tag: New',
    'Tag: New',
    'gone--one',
  ]);
});
