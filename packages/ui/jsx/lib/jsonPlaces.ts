/** Where in a JSON file a comment is, and where that value is in a newer file. */
import type { CommentPlace, CommentThread } from './commentTypes';
import type { JsonEntry, JsonNode } from './json';
import { copiedText, visitJson } from './jsonItems';
import type { Quote } from './quotes';
import { isSameQuote, seekValues, valueQuote, type Beside, type Sought } from './valueQuotes';

/** A value in a JSON file, to be saved as JSON. Its text is kept with it, to find it in a newer file. */
export type JsonPlace = CommentPlace & {
  /** The way to it, as `Copy path` gives it: `$.items[0].price`. The whole file is `$`. */
  path: string;
};

/** Where a comment is now: the id of an item of the tree, or an empty one for the whole file. */
export type JsonSpot = { id: string; node: JsonNode };

type Key = string | number;
/** A value with what is beside it. */
type Held = JsonSpot & { key: Key | undefined; entries: readonly JsonEntry[]; at: number };

/** The keys of a path, or nothing when it is not one. */
function keysOf(path: string): Key[] | undefined {
  const STEP = /\.([^.[\]"]+)|\[(\d+)\]|\[("(?:[^"\\]|\\.)*")\]/uy;
  if (!path.startsWith('$')) return undefined;
  const keys: Key[] = [];
  STEP.lastIndex = 1;
  // oxlint-disable-next-line no-restricted-syntax -- each step of the path begins where the one before ended
  while (STEP.lastIndex < path.length) {
    const step = STEP.exec(path);
    if (step === null) return undefined;
    const [, name, place, quoted] = step;
    if (place !== undefined) keys.push(Number(place));
    else if (name === undefined) {
      try {
        const said: unknown = JSON.parse(quoted ?? '');
        keys.push(String(said));
      } catch {
        return undefined;
      }
    } else {
      keys.push(name);
    }
  }
  return keys;
}

const rootOf = (root: JsonNode): Held => ({
  // One value that is the whole text has an item of its own
  id: (root.entries ?? []).length === 0 ? '/' : '',
  node: root,
  key: undefined,
  entries: [],
  at: 0,
});

/** What is at a path. A key may be there twice. */
function atPath(root: JsonNode, keys: readonly Key[]): Held[] {
  let held = [rootOf(root)];
  keys.forEach((key) => {
    held = held.flatMap(({ id, node: { entries = [] } }) =>
      (typeof key === 'number' ? [key] : [...entries.keys()]).flatMap((at) => {
        const entry = entries[at];
        return entry?.key === key
          ? [{ id: `${id}/${String(at)}`, node: entry.node, key, entries, at }]
          : [];
      }),
    );
  });
  return held;
}

/** What is saved of a value. One with others in it has no text of its own. */
function quoteOf(text: string, { node, entries, at }: Held): Quote | undefined {
  return node.entries === undefined
    ? valueQuote(copiedText(text, node), besideIn(text, entries, at))
    : undefined;
}
const besideIn = (text: string, entries: readonly JsonEntry[], at: number): Beside => ({
  at,
  count: entries.length,
  text: (i) => {
    const entry = entries[i];
    if (entry === undefined) return '';
    const { from, to, entries: inside } = entry.node;
    const value = inside === undefined ? text.slice(from, Math.min(to, from + 40)) : '…';
    return typeof entry.key === 'string' ? `${entry.key}: ${value}` : value;
  },
});

/** The place of the value with an id. */
export function placeOfValue(text: string, root: JsonNode, path: string, id: string): JsonPlace {
  const held = atPath(root, keysOf(path) ?? []);
  const own = held.find((one) => one.id === id) ?? held[0];
  const quote = own === undefined ? undefined : quoteOf(text, own);
  return { path, ...(quote === undefined ? {} : { quote }) };
}

const isAlike = (a: Key | undefined, b: Key | undefined): boolean =>
  a === b || (typeof a === 'number' && typeof b === 'number');

/** What was found in a file. Threads come anew with each reply, and their places stay the same. */
const cache = new WeakMap<JsonNode, Map<string, JsonSpot | 'lost'>>();

/**
 * Finds the values of comments. A value that moved is looked for under the same key. An object or a list has no
 * text of its own to go by: it stays at its path.
 */
export function locateValues(
  text: string,
  root: JsonNode,
  threads: readonly CommentThread<JsonPlace>[],
): Map<string, JsonSpot | 'lost'> {
  const known = cache.get(root) ?? new Map<string, JsonSpot | 'lost'>();
  cache.set(root, known);
  const missing = new Map<string, Sought<Held>>();
  threads.forEach(({ place }) => {
    const saved = JSON.stringify(place);
    if (known.has(saved)) return;
    const { quote } = place;
    const keys = keysOf(place.path);
    const held = keys === undefined ? [] : atPath(root, keys);
    if (quote === undefined || keys === undefined) {
      known.set(saved, held[0] ?? 'lost');
      return;
    }
    // Without a number in it a path leads to the same value, whatever else has changed
    const isSure = keys.every((key) => typeof key === 'string');
    const quotes = held.map((one) => quoteOf(text, one));
    const same =
      held.find((_, i) => isSameQuote(quotes[i], quote)) ??
      (isSure ? held.find((_, i) => quotes[i]?.text === quote.text) : undefined);
    if (same === undefined) {
      missing.set(saved, {
        quote,
        fits: ({ key }) => isAlike(key, keys.at(-1)),
        far: () => 0,
      });
    } else {
      known.set(saved, same);
    }
  });
  if (missing.size > 0) {
    const seek = seekValues([...missing.values()]);
    visitJson(root, ({ key, node }, id, { entries, at }) => {
      if (node.entries === undefined)
        seek.offer(copiedText(text, node), { id, node, key, entries, at }, () =>
          besideIn(text, entries, at),
        );
      return true;
    });
    const found = seek.found();
    [...missing.keys()].forEach((saved, i) => {
      known.set(saved, found[i] ?? 'lost');
    });
  }
  return new Map(threads.map(({ id, place }) => [id, known.get(JSON.stringify(place)) ?? 'lost']));
}
