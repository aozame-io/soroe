/**
 * The PDF viewer's search says where a text stands on a page. It finds the text however it is written
 * there: in capitals, in full-width letters, with the end of a line where the query has a space, and,
 * in Japanese, with the end of a line in the middle of a word.
 *
 *   "REPORT 12 … report\n12" searched for "report 12" → found at 0–9 and at the second one
 *   "四半\n期の報告" searched for "四半期の報告" → found at 0–7: the line end is inside it
 *
 * The expected places are not found by searching again: each text is put together here from pieces
 * that cannot contain the query (other letters) and the query in one of its spellings, so where each
 * one starts and ends is known while the text is built.
 *
 * Not covered: a query that overlaps itself ("ana" in "banana"), where the search takes the first place
 * and goes on after it; packages/pdf/tests/find.test.ts has that example.
 */
import { expect } from 'bun:test';

import { array, constantFrom, record, string, tuple } from 'fast-check';

import { findAll } from '../../../packages/pdf/src/search';
import { oracle } from '../oracle';

const LATIN = {
  query: 'report 12',
  // None of the letters of the query: nothing between two places can read as the query
  filler: string({
    unit: constantFrom('x', 'y', 'z', 'Q', '.', ',', ' ', '\n', '9'),
    maxLength: 12,
  }),
  spellings: {
    plain: 'report 12',
    capitals: 'REPORT 12',
    mixed: 'RePoRt 12',
    fullWidth: 'ｒｅｐｏｒｔ　１２',
    twoLines: 'report\n12',
    tab: 'report\t12',
  },
};
const JAPANESE = {
  query: '四半期の報告',
  filler: string({
    unit: constantFrom('あ', 'い', '。', '、', ' ', '\n', 'x', '１'),
    maxLength: 12,
  }),
  spellings: {
    plain: '四半期の報告',
    twoLines: '四半\n期の報告',
    threeLines: '四\n半期の\n報告',
  },
};

type Piece = { before: string; spelling: string };
type Input = [query: string, pieces: Piece[], after: string];

const inputsOf = ({ query, filler, spellings }: typeof LATIN | typeof JAPANESE) =>
  tuple(
    constantFrom(query),
    array(record({ before: filler, spelling: constantFrom(...Object.values(spellings)) }), {
      maxLength: 8,
    }),
    filler,
  );

/** Puts the text together and notes where each spelling of the query starts and ends in it. */
function built(
  pieces: readonly Piece[],
  after: string,
): { text: string; places: [number, number][] } {
  let text = '';
  const places: [number, number][] = [];
  for (const { before, spelling } of pieces) {
    text += before;
    places.push([text.length, text.length + spelling.length]);
    text += spelling;
  }
  return { text: text + after, places };
}

async function check([query, pieces, after]: Input): Promise<void> {
  const { text, places } = built(pieces, after);
  expect(findAll(text, query)).toEqual(places);
  await Promise.resolve();
}

oracle<Input>({
  law: 'For every text, the search finds a Latin query exactly where it stands, in capitals, in full-width letters, or with white space or a line end for its space',
  authority:
    'docs/ui/pdf.md "Search": capital and small letters are the same, and so are full-width and half-width letters and digits; the end of a line counts as a space',
  inputs: inputsOf(LATIN),
  edges: [
    [LATIN.query, [], ''],
    [LATIN.query, [], 'xyz\n'],
    // At the very start and the very end, and two with nothing between them
    [LATIN.query, [{ before: '', spelling: 'REPORT 12' }], ''],
    [
      LATIN.query,
      [
        { before: '', spelling: 'report\n12' },
        { before: '', spelling: 'ｒｅｐｏｒｔ　１２' },
      ],
      '',
    ],
    // Line ends and spaces right before and after it
    [LATIN.query, [{ before: ' \n', spelling: 'report 12' }], '\n '],
  ],
  check,
});

oracle<Input>({
  law: 'For every text, the search finds a Japanese query exactly where it stands, also when the lines end inside it',
  authority:
    'docs/ui/pdf.md "Search": inside Japanese, Chinese or Korean the end of a line counts as nothing, so a word that goes on in the next line is found',
  inputs: inputsOf(JAPANESE),
  edges: [
    [JAPANESE.query, [], '。\n'],
    [JAPANESE.query, [{ before: '', spelling: '四\n半期の\n報告' }], ''],
    // A line ends right before it and right after it, between Japanese on both sides
    [JAPANESE.query, [{ before: 'あ\n', spelling: '四半\n期の報告' }], '\nい'],
    // Beside Latin and beside a space, where a line end is a space
    [JAPANESE.query, [{ before: 'x\n', spelling: '四半期の報告' }], '\n '],
    [
      JAPANESE.query,
      [
        { before: '', spelling: '四半期の報告' },
        { before: '', spelling: '四半\n期の報告' },
      ],
      '',
    ],
  ],
  check,
});
