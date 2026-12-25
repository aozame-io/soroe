/** The values of a JSON text as the items of a `Tree`, made only once the item they are in shows. */
import type { TreeItem } from '../treeNav';
import { foldText } from './foldText';
import { stringAt, type JsonEntry, type JsonNode } from './json';

/** So many values stand under each other. More come in groups: `[0 … 99]`, `[100 … 199]`. */
const GROUP = 100;
/** A text longer than this is cut in its row. The whole one shows below the tree. */
const LONGEST = 200;

export type JsonItem = TreeItem & {
  /** The key or the place it has. Undefined for a value that is the whole text. */
  key: string | number | undefined;
  /** Undefined for a group of values. */
  node: JsonNode | undefined;
  /** How to get to it in code: `$.orders[0].id`. */
  path: string;
};

const NAME = /^[\p{ID_Start}$_][\p{ID_Continue}$]*$/u;
const pathTo = (path: string, key: string | number): string => {
  if (typeof key === 'number') return `${path}[${String(key)}]`;
  return NAME.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`;
};

/** Adds what is in an item when somebody asks for it. A large file has more than one can draw. */
function withInside(item: JsonItem, inside: () => JsonItem[]): JsonItem {
  let made: JsonItem[] | undefined;
  return Object.defineProperty(item, 'children', {
    enumerable: true,
    get: () => {
      made ??= inside();
      return made;
    },
  });
}

function itemOf({ key, node }: JsonEntry, id: string, around: string): JsonItem {
  const path = pathTo(around, key);
  const item: JsonItem = { id, title: String(key), key, node, path };
  const { entries = [] } = node;
  return entries.length === 0 ? item : withInside(item, () => itemsIn(entries, id, path));
}

function itemsIn(entries: readonly JsonEntry[], id: string, path: string): JsonItem[] {
  const some = (from: number, to: number): JsonItem[] =>
    entries.slice(from, to).map((entry, i) => itemOf(entry, `${id}/${String(from + i)}`, path));
  if (entries.length <= GROUP) return some(0, entries.length);
  return Array.from({ length: Math.ceil(entries.length / GROUP) }, (_, i) => {
    const [from, to] = [i * GROUP, Math.min((i + 1) * GROUP, entries.length)];
    const title = `${String(from)} … ${String(to - 1)}`;
    const group = { id: groupId(id, from), title, key: title, node: undefined, path };
    return withInside(group, () => some(from, to));
  });
}
const groupId = (id: string, at: number): string => `${id}/${String(Math.floor(at / GROUP))}+`;

/** What is in an item. Only `withInside` puts something there. */
const insideOf = (item: JsonItem): readonly JsonItem[] | undefined =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 中にあるのは、withInside が入れた JsonItem だけ
  item.children as readonly JsonItem[] | undefined;

/** The items at the top: what is in the text, or the one value that it is. */
export function jsonItems(root: JsonNode): JsonItem[] {
  const { entries = [] } = root;
  if (entries.length > 0) return itemsIn(entries, '', '$');
  return [{ id: '/', title: '$', key: undefined, node: root, path: '$' }];
}

/** Whether an item is somewhere inside of another one. */
function holds({ id, node }: JsonItem, other: string): boolean {
  if (node !== undefined) return other.startsWith(`${id}/`);
  const around = id.slice(0, id.lastIndexOf('/') + 1);
  const place = Number.parseInt(other.slice(around.length), 10);
  return other.startsWith(around) && groupId(around.slice(0, -1), place) === id;
}

/** The item with an id. Only the items on the way to it are made. */
export function itemWith(items: readonly JsonItem[], id: string | undefined): JsonItem | undefined {
  if (id === undefined) return undefined;
  // oxlint-disable-next-line no-restricted-syntax -- goes one level deeper each time
  for (let level: readonly JsonItem[] | undefined = items; level !== undefined;) {
    const own: JsonItem | undefined =
      level.find((item) => item.id === id) ?? level.find((item) => holds(item, id));
    if (own === undefined || own.id === id) return own;
    level = insideOf(own);
  }
  return undefined;
}

/** The ids of the items to open, level by level from the top, until so many rows show. */
export function openedTo(items: readonly JsonItem[], levels: number, most: number): string[] {
  const open: string[] = [];
  let shown = items.length;
  let level = items;
  // oxlint-disable-next-line no-restricted-syntax -- each level is made from the one above
  for (let i = 0; i < levels && level.length > 0; i += 1) {
    const next: JsonItem[] = [];
    // oxlint-disable-next-line no-restricted-syntax -- stops when more would be shown than allowed
    for (const item of level) {
      const inside = insideOf(item);
      if (inside === undefined) continue;
      shown += inside.length;
      if (shown > most) return open;
      open.push(item.id);
      inside.forEach((one) => {
        next.push(one);
      });
    }
    level = next;
  }
  return open;
}

/** The text of a value for its row, as it is written in the file. A long one is cut. */
export function rowText(text: string, { from, to }: JsonNode): string {
  return to - from > LONGEST ? `${text.slice(from, from + LONGEST)}…` : text.slice(from, to);
}

/** What copying a value gives: a string without its quotes, and all else as it is in the file. */
export const copiedText = (text: string, node: JsonNode): string =>
  node.kind === 'string' ? stringAt(text, node) : text.slice(node.from, node.to);

/** The ids of the values whose key or text has all the words, from top to bottom, and no more than `most`. */
export function jsonHits(
  text: string,
  root: JsonNode,
  words: readonly string[],
  most: number,
): string[] {
  const hits: string[] = [];
  if (words.length === 0) return hits;
  const isHit = (key: string | number | undefined, node: JsonNode): boolean => {
    const name = typeof key === 'string' ? key : '';
    const value = node.entries === undefined ? copiedText(text, node) : '';
    const all = foldText(`${name}\n${value}`);
    return words.every((word) => all.includes(word));
  };
  if ((root.entries ?? []).length === 0) return isHit(undefined, root) ? ['/'] : hits;
  visitJson(root, ({ key, node }, id) => {
    if (isHit(key, node)) hits.push(id);
    return hits.length < most;
  });
  return hits;
}

/** Another value, with its id and what is beside it. It ends with `false`. */
export type JsonVisit = (
  entry: JsonEntry,
  id: string,
  beside: { entries: readonly JsonEntry[]; at: number },
) => boolean;

/** Goes through all that is in a value, from top to bottom. */
export function visitJson(root: JsonNode, visit: JsonVisit): void {
  // In a loop, as in json.ts: what is in each other may be deeper than calls can go
  type Level = { entries: readonly JsonEntry[]; id: string; next: number };
  const levels: Level[] = [{ entries: root.entries ?? [], id: '', next: 0 }];
  // oxlint-disable-next-line no-restricted-syntax -- walks without recursion: a deep file must not overflow the stack
  for (let level = levels.at(-1); level !== undefined; level = levels.at(-1)) {
    const { entries, next: at } = level;
    const entry = entries[at];
    if (entry === undefined) {
      levels.pop();
      continue;
    }
    const id = `${level.id}/${String(at)}`;
    level.next += 1;
    if (!visit(entry, id, { entries, at })) return;
    if (entry.node.entries !== undefined) levels.push({ entries: entry.node.entries, id, next: 0 });
  }
}

/** The ids of all items that the one with an id is in, which have to be open for it to show. */
export function aroundOf(root: JsonNode, id: string): string[] {
  const around: string[] = [];
  let [entries, own] = [root.entries ?? [], ''];
  id.split('/')
    .slice(1)
    .map(Number)
    .forEach((place) => {
      if (own !== '') around.push(own);
      if (entries.length > GROUP) around.push(groupId(own, place));
      own = `${own}/${String(place)}`;
      entries = entries[place]?.node.entries ?? [];
    });
  return around;
}
