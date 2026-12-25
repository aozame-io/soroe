import type { ListItem } from '../listNav';

/** The `id` of the element of an item, for `aria-activedescendant`. The item's own may hold anything. */
export function optionId(
  list: string,
  items: readonly ListItem[],
  id: string | undefined,
): string | undefined {
  const at = items.findIndex((item) => item.id === id);
  return at === -1 ? undefined : `${list}-${String(at)}`;
}

/** Items under the name of their group, in the order they come in. */
export function byGroup<T extends ListItem>(items: readonly T[]): [string | undefined, T[]][] {
  const groups: [string | undefined, T[]][] = [];
  items.forEach((item) => {
    const last = groups.at(-1);
    if (last !== undefined && last[0] === item.group) last[1].push(item);
    else groups.push([item.group, [item]]);
  });
  return groups;
}
