/** The JSON viewer reads what `JSON.parse` reads, refuses what it refuses, and finds each value again. */
import { expect } from 'bun:test';

import { constantFrom, integer, jsonValue, oneof, record, string, tuple } from 'fast-check';

import { readJson, stringAt, type JsonNode } from '../../../packages/ui/jsx/lib/json';
import { aroundOf, itemWith, jsonHits, jsonItems } from '../../../packages/ui/jsx/lib/jsonItems';
import { oracle } from '../oracle';

/** The value that a node stands for, put together from its parts. */
function valueOf(text: string, node: JsonNode): unknown {
  if (node.kind === 'object')
    return Object.fromEntries(
      (node.entries ?? []).map(({ key, node: inside }) => [key, valueOf(text, inside)]),
    );
  if (node.kind === 'array') return (node.entries ?? []).map((one) => valueOf(text, one.node));
  if (node.kind === 'string') return stringAt(text, node);
  if (node.kind === 'null') return null;
  const written = text.slice(node.from, node.to);
  return node.kind === 'boolean' ? written === 'true' : Number(written);
}
const parsed = (text: string): { value: unknown } | undefined => {
  try {
    return { value: JSON.parse(text) };
  } catch {
    return undefined;
  }
};

oracle({
  law: 'A text of one value is read as `JSON.parse` reads it',
  authority: 'RFC 8259; docs/ui/components/viewers.md: "It shows what the file says"',
  inputs: record({ value: jsonValue(), indent: constantFrom(0, 2, '\t') }),
  edges: [
    { value: null, indent: 0 },
    { value: {}, indent: 2 },
    { value: [[], {}], indent: 0 },
    { value: { '': '"\\\u2028' }, indent: 2 },
    { value: [1e21, -0.5e-7], indent: 0 },
  ],
  check: async ({ value, indent }) => {
    const text = JSON.stringify(value, null, indent);
    const { root } = readJson(text);
    expect(root === undefined ? undefined : valueOf(text, root)).toEqual(JSON.parse(text));
  },
});

const PIECES = [
  '{',
  '}',
  '[',
  ']',
  ',',
  ':',
  '"a"',
  '"',
  '\\',
  String.raw`\u00e`,
  '0',
  '01',
  '-',
  '1.',
  '.5',
];
const piece = constantFrom(
  ...PIECES,
  '2e',
  '3e+1',
  'true',
  'nul',
  'null',
  ' ',
  '\t',
  '\u00A0',
  '\u0001',
);
oracle({
  law: 'A text on one line is refused exactly when `JSON.parse` refuses it',
  authority: 'RFC 8259; docs/ui/components/viewers.md: "Where the text is not JSON, it says so"',
  inputs: oneof(
    string({ unit: piece, maxLength: 8 }),
    // One wrong sign in a text that is right
    tuple(jsonValue(), integer({ min: 0, max: 200 }), piece).map(([value, at, sign]) => {
      const text = JSON.stringify(value);
      const cut = at % (text.length + 1);
      return text.slice(0, cut) + sign + text.slice(cut);
    }),
  ),
  edges: [
    '',
    ' ',
    '{"a":1,}',
    '[1,]',
    '[,1]',
    String.raw`"\x"`,
    '{"a"}',
    '1 2',
    '-',
    '"\t"',
    '[1}',
    ']',
  ],
  check: async (text) => {
    expect(readJson(text).root !== undefined).toBe(parsed(text) !== undefined);
  },
});

oracle({
  law: 'Each value a search finds is the item with its id, and all it is in is on the way to it',
  authority: 'docs/ui/components/viewers.md: "The search goes through keys and values"',
  inputs: record({ value: jsonValue(), more: constantFrom(0, 99, 100, 101, 250) }),
  edges: [
    { value: 'a', more: 0 },
    { value: { b: ['a'] }, more: 250 },
  ],
  check: async ({ value, more }) => {
    const all: unknown =
      more === 0 ? value : [...Array.from({ length: more }, () => 0), { a: value }];
    const text = JSON.stringify(all);
    const { root } = readJson(text);
    if (root === undefined) throw new Error('not read');
    const items = jsonItems(root);
    // The empty word is in every value
    jsonHits(text, root, [''], 10_000).forEach((id) => {
      expect(itemWith(items, id)?.id).toBe(id);
      let level = items;
      aroundOf(root, id).forEach((around) => {
        const item = level.find((one) => one.id === around);
        expect(item).toBeDefined();
        level = [...((item?.children ?? []) as typeof items)];
      });
      expect(level.some((one) => one.id === id)).toBe(true);
    });
  },
});
