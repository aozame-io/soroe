/**
 * A screen put together in the Compose panel is kept: by its file, and by the steps back.
 *
 *   read(write(screen))            → the same parts with the same props, in the same order
 *   add, move, change, remove … then undo each → the screen from before the first step
 *   move a part                    → no part is lost, and none is there twice
 *
 * The expected answers need no tree code: the first is the file itself without what is empty, the
 * second is the screen the run started with, and the third is the list of the parts, kept here as
 * plain ids while the steps are made.
 *
 * Not covered: props that JSON cannot hold (the panel offers no field for them), and what the canvas
 * draws.
 */
import { expect } from 'bun:test';

import type { ScreenFileNode } from '@soroe/addon-compose';
import {
  array,
  constantFrom,
  integer,
  letrec,
  oneof,
  record,
  string,
  tuple,
  type Arbitrary,
} from 'fast-check';

import { readScreen, writeScreen } from '../../../packages/addon-compose/src/file';
import type { Drawn } from '../../../packages/addon-compose/src/shared';
import {
  added,
  drawn,
  dropped,
  picked,
  propSet,
  redo,
  removed,
  type State,
  stepped,
  undo,
} from '../../../packages/addon-compose/src/state';
import type { ScreenNode } from '../../../packages/addon-compose/src/tree';
import { range } from '../../support/range';
import { oracle } from '../oracle';

const AUTHORITY = 'docs/writing-stories/compose-screens.md at 8c2b5452 ("The file", "Steps back")';

const propValue = oneof(string({ maxLength: 4 }), integer(), constantFrom(true, false, null));
const props = record({ gap: propValue, text: propValue }, { requiredKeys: [] });
const { node } = letrec<{ node: ScreenFileNode }>((tie) => ({
  node: oneof(
    { depthSize: 'small', withCrossShrink: true },
    record({ story: constantFrom('a--one', 'b--two'), props }, { requiredKeys: ['story'] }),
    record(
      {
        layout: constantFrom('column' as const, 'row' as const, 'grid' as const),
        props,
        children: array(tie('node'), { maxLength: 3 }),
      },
      { requiredKeys: ['layout'] },
    ),
  ),
}));
const file = record({ title: string({ maxLength: 5 }), root: node }, { requiredKeys: ['root'] });
type File = { title?: string; root: ScreenFileNode };

/** A file as it is written: without `undefined`, empty props and empty lists. */
function written(value: ScreenFileNode): unknown {
  const { props: own, children, ...part } = value;
  return {
    ...part,
    ...(own !== undefined && Object.keys(own).length > 0 && { props: own }),
    ...(children !== undefined &&
      children.length > 0 && { children: children.map((c) => written(c)) }),
  };
}

oracle<File>({
  law: 'For every screen, what is saved reads back as the same parts, props and order',
  authority: AUTHORITY,
  inputs: file,
  edges: [
    { root: { layout: 'column' } },
    { title: '', root: { story: 'a--one', props: {} } },
    { root: { layout: 'row', children: [] } },
    { root: { layout: 'grid', children: [{ story: 'a--one', props: { text: null } }] } },
  ],
  check: ({ title, root }) => {
    const text = writeScreen(readScreen({ ...(title !== undefined && { title }), root }));
    expect(JSON.parse(text)).toEqual({
      ...(title !== undefined && { title }),
      root: written(root),
    });
    // Saving what was read changes nothing any more
    expect(writeScreen(readScreen(JSON.parse(text)))).toBe(text);
    return Promise.resolve();
  },
});

type Edit =
  | { kind: 'add'; at: number; story: boolean }
  | { kind: 'drop'; node: number; parent: number; index: number }
  | { kind: 'prop'; at: number; value: number }
  | { kind: 'remove'; at: number }
  | { kind: 'step'; at: number; step: 'down' | 'in' | 'out' | 'up' };

const at = integer({ min: 0, max: 30 });
const edit: Arbitrary<Edit> = oneof(
  record({ kind: constantFrom('add' as const), at, story: constantFrom(true, false) }),
  record({
    kind: constantFrom('drop' as const),
    node: at,
    parent: at,
    index: integer({ min: 0, max: 4 }),
  }),
  record({ kind: constantFrom('prop' as const), at, value: integer({ min: 0, max: 3 }) }),
  record({ kind: constantFrom('remove' as const), at }),
  record({
    kind: constantFrom('step' as const),
    at,
    step: constantFrom('down' as const, 'in' as const, 'out' as const, 'up' as const),
  }),
);

const ids = (tree: ScreenNode): string[] => [tree.id, ...tree.children.flatMap((c) => ids(c))];
const under = (tree: ScreenNode, id: string): ScreenNode | undefined =>
  tree.id === id
    ? tree
    : tree.children.map((c) => under(c, id)).find((found) => found !== undefined);
const pick = (list: readonly string[], n: number): string => list[n % list.length] ?? 'root';

function opened(root: ScreenFileNode): State {
  const screen = readScreen({ root: { layout: 'column', children: [root] } }).root;
  const told: Drawn = {
    key: 'k',
    title: undefined,
    saved: screen,
    root: screen,
    parts: {},
    palette: [],
    code: '',
    editing: true,
  };
  return drawn(undefined, told);
}

/** Makes one edit, and tells which ids are on the screen after it, by the rules alone. */
function make(state: State, e: Edit, n: number): { next: State; expected: string[] } {
  const before = ids(state.root);
  const target = pick(before, e.kind === 'drop' ? e.node : e.at);
  const selected = picked(state, target);
  switch (e.kind) {
    case 'add': {
      const id = `new.${String(n)}`;
      const part = e.story ? { story: 'a--one' } : { layout: 'row' as const };
      return { next: added(selected, part, id), expected: [...before, id] };
    }
    case 'drop': {
      const place = { parent: pick(before, e.parent), index: e.index };
      return {
        next: dropped(state, { drag: { node: target }, place }, 'unused'),
        expected: before,
      };
    }
    case 'prop': {
      return { next: propSet(selected, 'gap', e.value), expected: before };
    }
    case 'step': {
      return { next: stepped(selected, e.step), expected: before };
    }
    case 'remove': {
      break;
    }
  }
  // The part goes with what is in it; the screen itself stays
  const gone = target === 'root' ? [] : ids(under(state.root, target) ?? state.root);
  return { next: removed(selected), expected: before.filter((id) => !gone.includes(id)) };
}

oracle<[ScreenFileNode, Edit[]]>({
  law: 'For every run of edits, no part is lost or doubled, and the steps back lead to the first screen',
  authority: AUTHORITY,
  inputs: tuple(node, array(edit, { maxLength: 12 })),
  edges: [
    [{ story: 'a--one' }, []],
    [{ story: 'a--one' }, [{ kind: 'remove', at: 0 }]],
    [
      { layout: 'row', children: [{ story: 'a--one' }] },
      [{ kind: 'drop', node: 1, parent: 2, index: 0 }],
    ],
    [
      { layout: 'row', children: [{ story: 'a--one' }] },
      [{ kind: 'drop', node: 1, parent: 1, index: 0 }],
    ],
    [
      { layout: 'row', children: [{ story: 'a--one' }, { layout: 'grid' }] },
      [
        { kind: 'step', at: 3, step: 'up' },
        { kind: 'step', at: 2, step: 'in' },
        { kind: 'step', at: 2, step: 'out' },
        { kind: 'prop', at: 1, value: 16 },
        { kind: 'add', at: 3, story: true },
      ],
    ],
  ],
  check: ([root, edits]) => {
    const first = opened(root);
    let state = first;
    let steps = 0;
    edits.forEach((e, n) => {
      const { next, expected } = make(state, e, n);
      expect(ids(next.root).toSorted()).toEqual(expected.toSorted());
      if (next.root !== state.root) steps += 1;
      expect(next.past).toHaveLength(steps);
      state = next;
    });
    const last = state.root;
    range(0, steps).forEach(() => {
      state = undo(state);
    });
    expect(state.root).toEqual(first.root);
    expect(undo(state)).toBe(state);
    range(0, steps).forEach(() => {
      state = redo(state);
    });
    expect(state.root).toEqual(last);
    return Promise.resolve();
  },
});
