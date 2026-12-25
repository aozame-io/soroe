/** What a drag makes of the app's data: nothing is lost, nothing is there twice. */
import { expect } from 'bun:test';

import { array, constantFrom, nat, record, uniqueArray, type Arbitrary } from 'fast-check';

import { moveBetween, moveInTree, moveItems } from '../../../packages/ui/drag/move';
import { oracle } from '../oracle';

const DOCS = 'docs/ui/components/drag-and-drop.md';
const IDS = 'abcdefghij'.split('');
const LISTS = ['x', 'y', 'z'] as const;
type Item = { id: string; title: string };
const items = (ids: readonly string[]): Item[] => ids.map((id) => ({ id, title: `The ${id}` }));
const idsOf = (list: readonly { id: string }[]): string => list.map(({ id }) => id).join('');

oracle({
  law: 'for every list and every place in it, the moved items stand there in their order, and the others keep theirs',
  authority: DOCS,
  inputs: record({
    all: uniqueArray(constantFrom(...IDS)),
    picked: uniqueArray(constantFrom(...IDS)),
    at: nat(10),
  }),
  edges: [
    { all: [], picked: ['a'], at: 0 },
    { all: ['a'], picked: ['a'], at: 0 },
    { all: ['a', 'b', 'c'], picked: ['c', 'a'], at: 1 },
  ],
  check: async ({ all, picked, at }) => {
    const ids = picked.filter((id) => all.includes(id));
    const rest = all.filter((id) => !ids.includes(id));
    const index = Math.min(at, rest.length);
    const before = items(all);
    const after = moveItems(before, { ids, to: { list: 'x', index } });
    expect(idsOf(after.slice(index, index + ids.length))).toBe(ids.join(''));
    expect(idsOf(after.filter(({ id }) => !ids.includes(id)))).toBe(rest.join(''));
    expect(after.every((item) => before.includes(item))).toBe(true); // the same objects
    expect(idsOf(before)).toBe(all.join('')); // the data of the app is left as it was
  },
});

oracle({
  law: 'for every move between lists, each item is in one list, and only the list it goes to gets some',
  authority: DOCS,
  inputs: record({
    homes: array(constantFrom(...LISTS), { minLength: IDS.length, maxLength: IDS.length }),
    ids: uniqueArray(constantFrom(...IDS)),
    to: constantFrom(...LISTS, 'elsewhere'),
    at: nat(10),
  }),
  edges: [
    { homes: IDS.map(() => 'x' as const), ids: IDS, to: 'y', at: 0 },
    { homes: IDS.map(() => 'x' as const), ids: ['a'], to: 'elsewhere', at: 0 },
  ],
  check: async ({ homes, ids, to, at }) => {
    const inList = (list: string): string[] => IDS.filter((_, n) => homes[n] === list);
    const lists = { x: items(inList('x')), y: items(inList('y')), z: items(inList('z')) };
    const after = moveBetween(lists, { ids, to: { list: to, index: at } });
    expect(Object.keys(after)).toEqual([...LISTS]);
    LISTS.forEach((list) => {
      const stay = inList(list).filter((id) => to === 'elsewhere' || !ids.includes(id));
      const isGoal = list === to;
      const goal = [...stay.slice(0, at), ...(isGoal ? ids : []), ...stay.slice(at)];
      expect(idsOf(after[list])).toBe(goal.join(''));
    });
  },
});

type Tree = { id: string; children?: Tree[] };
/** The parents of the nodes: each has one that comes before it, or none. */
const parents: Arbitrary<number[]> = array(nat(9), { minLength: 8, maxLength: 8 });
const childrenOf = (all: readonly number[], parent: number): Tree[] =>
  all.flatMap((own, n) => {
    const above = own % (n + 1);
    if (above !== parent) return [];
    return [{ id: IDS[n] ?? '', children: childrenOf(all, n + 1) }];
  });
const flat = (tree: readonly Tree[], parent = 'top'): [id: string, parent: string][] =>
  tree.flatMap(({ id, children = [] }) => [[id, parent], ...flat(children, id)]);

oracle({
  law: 'for every tree, a move keeps every node once, and what is in a moved node goes along in it',
  authority: DOCS,
  inputs: record({
    all: parents,
    ids: uniqueArray(constantFrom(...IDS.slice(0, 8)), { minLength: 1, maxLength: 4 }),
    to: constantFrom(...IDS.slice(0, 8), 'top'),
    at: nat(8),
    onto: constantFrom(true, false),
  }),
  edges: [
    { all: [0, 1, 2, 3, 4, 5, 6, 7], ids: ['a'], to: 'h', at: 0, onto: false }, // into itself
    { all: [0, 1, 2, 3, 4, 5, 6, 7], ids: ['h'], to: 'top', at: 1, onto: false },
    { all: [0, 0, 0, 0, 0, 0, 0, 0], ids: ['a'], to: 'a', at: 0, onto: true },
    { all: [0, 1, 0, 0, 0, 0, 0, 0], ids: ['a', 'b'], to: 'c', at: 0, onto: false }, // a node and its child
    { all: [0, 1, 2, 0, 0, 0, 0, 0], ids: ['c', 'a'], to: 'top', at: 1, onto: false },
  ],
  check: async ({ all, ids, to, at, onto }) => {
    const tree = childrenOf(all, 0);
    const before = new Map(flat(tree));
    const aboves = (one: string): string[] => {
      const up = before.get(one);
      return up === undefined ? [one] : [one, ...aboves(up)];
    };
    const isIntoItself = aboves(to).some((one) => ids.includes(one));
    const goers = ids.filter((id) => !aboves(id).some((one) => one !== id && ids.includes(one)));
    const goals = isIntoItself ? [] : goers.map((id) => [id, to] as const);
    const after = moveInTree(tree, onto ? { ids, onto: to } : { ids, to: { list: to, index: at } });
    const now = flat(after);
    expect(now.length).toBe(before.size);
    expect(new Map(now)).toEqual(new Map([...before, ...goals]));
    expect(flat(tree)).toEqual([...before]);
  },
});
