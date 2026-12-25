/**
 * One Figma frame is one file of the catalog, however its address is written.
 *
 *   https://www.figma.com/design/K/Buttons?node-id=1-2&t=x   ┐
 *   https://figma.com/file/K/renamed?m=dev&node-id=1%3A2     ┘ → the same file, inside soroe-figma/
 *
 * `soroe figma pull` reads the addresses from the story files and the Design panel reads them from
 * `parameters.design`; people copy them from the browser, from "Copy link" and from Dev Mode, with
 * other names and extra parameters. Both sides have to arrive at the same file, and the file name is
 * made of text from a story, so it must not be able to leave the folder.
 *
 * Not covered: an address without `node-id` (the whole file: nothing to save).
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, record, string, tuple, type Arbitrary } from 'fast-check';

import { figmaTarget, frameFile } from '../../../src/addons/design/shared';
import { framesIn } from '../../../src/figma/frames';
import { oracle } from '../oracle';

type Written = {
  key: string;
  /** Node ids are pairs of numbers; a layer inside an instance is `I1:2;3:4`. */
  pairs: [number, number][];
  host: string;
  kind: string;
  name: string;
  /** How `:` is written: links from the app use `-`, the API and old links `%3A`. */
  colon: string;
  extra: string;
  nodeFirst: boolean;
};

const word = string({ unit: constantFrom(...'abcXYZ019-_'.split('')), minLength: 1, maxLength: 8 });
const written: Arbitrary<Written> = record({
  key: word,
  pairs: array(tuple(integer({ min: 0, max: 99_999 }), integer({ min: 0, max: 99_999 })), {
    minLength: 1,
    maxLength: 3,
  }),
  host: constantFrom('www.figma.com', 'figma.com'),
  kind: constantFrom('design', 'file', 'proto'),
  name: word,
  colon: constantFrom('-', '%3A', ':'),
  extra: constantFrom('', 't=AbC1', 'm=dev', 'p=f&t=x'),
  nodeFirst: constantFrom(true, false),
});

function address(w: Written): string {
  const ids = w.pairs.map(([a, b]) => `${String(a)}${w.colon}${String(b)}`);
  const node = `node-id=${w.pairs.length > 1 ? 'I' : ''}${ids.join(w.colon === ':' ? ';' : '%3B')}`;
  const query = [node, w.extra].filter((part) => part !== '');
  return `https://${w.host}/${w.kind}/${w.key}/${w.name}?${(w.nodeFirst ? query : query.toReversed()).join('&')}`;
}

function fileOf(w: Written): string {
  const target = figmaTarget(address(w));
  return (target === undefined ? undefined : frameFile(target)) ?? '';
}

oracle<[Written, Written]>({
  law: 'For every way of writing the address of a Figma frame, pull and the panel use the same file, inside the folder',
  authority: 'docs/addons/bundled/design.md "Frames saved in the catalog"',
  inputs: tuple(written, written),
  edges: [
    [
      {
        key: 'K',
        pairs: [[1, 2]],
        host: 'www.figma.com',
        kind: 'design',
        name: 'a',
        colon: '-',
        extra: 't=x',
        nodeFirst: true,
      },
      {
        key: 'K',
        pairs: [[1, 2]],
        host: 'figma.com',
        kind: 'file',
        name: 'b',
        colon: '%3A',
        extra: '',
        nodeFirst: false,
      },
    ],
    [
      {
        key: '-_-',
        pairs: [
          [0, 0],
          [5, 6],
        ],
        host: 'figma.com',
        kind: 'proto',
        name: 'x-y',
        colon: ':',
        extra: 'p=f&t=x',
        nodeFirst: false,
      },
      {
        key: '-_-',
        pairs: [
          [0, 0],
          [5, 6],
        ],
        host: 'www.figma.com',
        kind: 'design',
        name: 'x',
        colon: '-',
        extra: '',
        nodeFirst: true,
      },
    ],
  ],
  check: async ([a, b]) => {
    // The second address names the frame of the first, written another way
    const same = { ...b, key: a.key, pairs: a.pairs };
    const file = fileOf(a);
    expect(file).toMatch(/^[\w-]+\/[\w-]+\.svg$/u);
    expect(fileOf(same)).toBe(file);
    // What pull finds in a story file is that file, once
    const source = `url: '${address(a)}',\n  other: "${address(same)}" };`;
    expect(framesIn([source]).map((frame) => frame.file)).toEqual([file]);
    // Another frame is another file
    const other = { ...a, pairs: a.pairs.map(([x, y]): [number, number] => [x, y + 1]) };
    expect(fileOf(other)).not.toBe(file);
  },
});
