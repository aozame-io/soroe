/**
 * Reads JSON for showing it. `JSON.parse` loses what a reader wants to see: the digits of a long
 * number, the order of keys that are numbers, a key that is there twice, and where a mistake is.
 */
export type JsonKind = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

export type JsonNode = {
  kind: JsonKind;
  /** Where it is in the text, so that it can be shown and copied as it is written there. */
  from: number;
  to: number;
  /** What is in an object or an array. */
  entries?: JsonEntry[];
};
/** The key in an object, or the place in an array, from 0. */
export type JsonEntry = { key: string | number; node: JsonNode };

/** Where the text stops being JSON, both from 1. */
export type JsonMistake = { line: number; column: number };

export type JsonRead =
  /** `isLines`: one value on each line (JSON Lines), read as an array of them. */
  | { root: JsonNode; isLines: boolean; mistake?: undefined }
  | { root?: undefined; mistake: JsonMistake };

class MistakeError extends Error {
  override readonly name = 'MistakeError';
  readonly at: number;
  constructor(at: number) {
    super('not JSON');
    this.at = at;
  }
}

const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/uy;
const WORDS: Partial<Record<string, [string, JsonKind]>> = {
  t: ['true', 'boolean'],
  f: ['false', 'boolean'],
  n: ['null', 'null'],
};
const ESCAPED = String.raw`"\/bfnrt`;
const HEX = /[\dA-Fa-f]{4}/uy;

function afterSpace(text: string, from: number): number {
  let at = from;
  // oxlint-disable-next-line no-restricted-syntax -- runs for every sign between the values of the file
  while (text[at] === ' ' || text[at] === '\n' || text[at] === '\r' || text[at] === '\t') at += 1;
  return at;
}

/** Where a string ends whose first quote is at `from`. In a loop: a string may be megabytes long. */
function afterString(text: string, from: number): number {
  // oxlint-disable-next-line no-restricted-syntax -- runs for every letter, and jumps over escaped ones
  for (let at = from + 1; at < text.length; at += 1) {
    const char = text[at] ?? '';
    if (char === '"') return at + 1;
    if (char < ' ') throw new MistakeError(at);
    if (char !== '\\') continue;
    at += 1;
    const sign = text[at] ?? '';
    if (sign === 'u') {
      HEX.lastIndex = at + 1;
      if (!HEX.test(text)) throw new MistakeError(at);
      at += 4;
    } else if (sign === '' || !ESCAPED.includes(sign)) throw new MistakeError(at);
  }
  throw new MistakeError(text.length);
}

function scalarAt(text: string, from: number): JsonNode {
  const char = text[from] ?? '';
  if (char === '"') return { kind: 'string', from, to: afterString(text, from) };
  const [word, kind] = WORDS[char] ?? [];
  if (word !== undefined && kind !== undefined) {
    if (!text.startsWith(word, from)) throw new MistakeError(from);
    return { kind, from, to: from + word.length };
  }
  NUMBER.lastIndex = from;
  if (!NUMBER.test(text)) throw new MistakeError(from);
  return { kind: 'number', from, to: NUMBER.lastIndex };
}

/** What a string says, without its quotes and escapes. */
export function stringAt(text: string, { from, to }: JsonNode): string {
  const said: unknown = JSON.parse(text.slice(from, to));
  return String(said);
}

type Open = { node: JsonNode; entries: JsonEntry[] };

/** The value at a place. In a loop and not by calling itself, so that depth is no problem. */
function valueAt(text: string, start: number): JsonNode {
  const open: Open[] = [];
  let at = start;
  /** The key of the value that comes next. */
  const keyFor = ({ node, entries }: Open): string | number => {
    if (node.kind === 'array') return entries.length;
    if (text[at] !== '"') throw new MistakeError(at);
    const key: JsonNode = { kind: 'string', from: at, to: afterString(text, at) };
    at = afterSpace(text, key.to);
    if (text[at] !== ':') throw new MistakeError(at);
    at = afterSpace(text, at + 1);
    return stringAt(text, key);
  };
  // oxlint-disable-next-line no-restricted-syntax -- reads value after value without recursion: a deep file must not overflow the stack
  for (;;) {
    const inside = open.at(-1);
    const key = inside === undefined ? '' : keyFor(inside);
    const char = text[at];
    let node: JsonNode;
    if (char === '{' || char === '[') {
      const entries: JsonEntry[] = [];
      node = { kind: char === '{' ? 'object' : 'array', from: at, to: at, entries };
      inside?.entries.push({ key, node });
      at = afterSpace(text, at + 1);
      if (text[at] !== (char === '{' ? '}' : ']')) {
        open.push({ node, entries });
        continue;
      }
      at += 1;
    } else {
      node = scalarAt(text, at);
      inside?.entries.push({ key, node });
      at = node.to;
    }
    node.to = at;
    // The ends of what this was the last thing in
    // oxlint-disable-next-line no-restricted-syntax -- as above, back out of what has ended
    for (;;) {
      const around = open.at(-1);
      if (around === undefined) return node;
      at = afterSpace(text, at);
      if (text[at] === ',') {
        at = afterSpace(text, at + 1);
        break;
      }
      if (text[at] !== (around.node.kind === 'object' ? '}' : ']')) throw new MistakeError(at);
      at += 1;
      around.node.to = at;
      ({ node } = around);
      open.pop();
    }
  }
}

function placeOf(text: string, at: number): JsonMistake {
  const before = text.slice(0, at).split(/\r\n?|\n/u);
  return { line: before.length, column: (before.at(-1)?.length ?? 0) + 1 };
}

/** The values in a text, or where it is not JSON. */
export function readJson(source: string): JsonRead {
  // The mark at the beginning of some files is no part of it, but keeps the places the same
  const text = source.startsWith('\uFEFF') ? ` ${source.slice(1)}` : source;
  try {
    const from = afterSpace(text, 0);
    const root = valueAt(text, from);
    const entries: JsonEntry[] = [{ key: 0, node: root }];
    let end = root.to;
    // oxlint-disable-next-line no-restricted-syntax -- the next value begins where this one ends
    for (;;) {
      const next = afterSpace(text, end);
      if (next === text.length) break;
      // Another value may only begin on another line
      if (!/[\n\r]/u.test(text.slice(end, next))) throw new MistakeError(next);
      const node = valueAt(text, next);
      entries.push({ key: entries.length, node });
      end = node.to;
    }
    if (entries.length === 1) return { root, isLines: false };
    return { root: { kind: 'array', from, to: end, entries }, isLines: true };
  } catch (error) {
    if (!(error instanceof MistakeError)) throw error;
    return { mistake: placeOf(text, error.at) };
  }
}
