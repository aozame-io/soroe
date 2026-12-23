/** Where an item is in a tree, for a field that chooses one. */
import type { TreeItem } from '../treeNav';

/** The item with an id, and the ids of the items it is in, from the top. Undefined for an id that is not there. */
export function findInTree(
  items: readonly TreeItem[],
  id: string | undefined,
  above: readonly string[] = [],
): { item: TreeItem; above: readonly string[] } | undefined {
  for (const item of items) {
    if (item.id === id) return { item, above };
    const below = findInTree(item.children ?? [], id, [...above, item.id]);
    if (below !== undefined) return below;
  }
  return undefined;
}
