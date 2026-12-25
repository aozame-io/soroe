/** The nodes of a VRM as `@pixiv/three-vrm` goes through them: from a bone up to the root, and down from it. */
import { ModelError } from './engine';
import { listOf } from './gltf';

/** A place in a list, or nothing. Written as a text it is refused: it would be found all the same. */
export function placeOf(value: unknown): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'number') return value;
  throw new ModelError('invalid', 'A place in a list is no number');
}

export const sum = (values: readonly number[]): number =>
  values.reduce((all, value) => all + value, 0);

/** What the named ones of a list come to; the same one may be named often. Some files write -1 for none. */
export const heldIn = (sizes: readonly number[], named: unknown): number =>
  sum(listOf(named).map((value) => sizes[placeOf(value) ?? -1] ?? 0));

export type Tree = {
  /** For each node, what a number of each comes to with all that is below it. */
  below: (own: readonly number[]) => number[];
  /** For each node, what a number of each comes to with all that is above it. */
  above: (own: readonly number[]) => number[];
  /** What it takes to go from the root to each node. */
  walks: readonly number[];
};

/** They are trees: `gltfWork.ts` has looked. */
export function treeOf(nodes: readonly { children?: unknown }[]): Tree {
  const parents: (number | undefined)[] = nodes.map(() => undefined);
  const children = nodes.map(({ children: own }) =>
    listOf(own).filter((child) => typeof child === 'number'),
  );
  children.forEach((own, node) => {
    own.forEach((child) => {
      parents[child] = node;
    });
  });
  const order = nodes.map((_, node) => node).filter((node) => parents[node] === undefined);
  // It grows while it is walked
  // oxlint-disable-next-line no-restricted-syntax -- it grows while it is walked, which `forEach` does not follow
  for (const node of order)
    (children[node] ?? []).forEach((child) => {
      order.push(child);
    });

  const above = (own: readonly number[]): number[] => {
    const all = [...own];
    order.forEach((node) => {
      all[node] = (all[node] ?? 0) + (all[parents[node] ?? -1] ?? 0);
    });
    return all;
  };
  return {
    above,
    below(own) {
      const all = [...own];
      order.toReversed().forEach((node) => {
        const parent = parents[node];
        if (parent !== undefined) all[parent] = (all[parent] ?? 0) + (all[node] ?? 0);
      });
      return all;
    },
    // The way is written down from its other end, so all of it is moved along for each node
    walks: above(nodes.map(() => 1)).map((depth) => depth * (1 + depth / 256)),
  };
}
