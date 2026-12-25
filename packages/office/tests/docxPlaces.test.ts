/** Where a comment is in the text of a Word file, and where the same words are in a newer one. */
import { afterEach, describe, expect, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { findQuote, quoteAt } from '../../ui/jsx/lib/quotes';
import {
  locateAll,
  placeUnder,
  readText,
  selectedPlace,
  type DocxPlace,
  type DocxText,
  type Located,
} from '../src/docxPlaces';

setupDom();
afterEach(() => {
  document.body.innerHTML = '';
});

function paper(...blocks: string[]): DocxText {
  document.body.innerHTML = blocks
    .map((inner, at) => `<p data-block="${at}">${inner}</p>`)
    .join('');
  return readText(document.body);
}
const { signal } = new AbortController();
async function find(file: DocxText, place: DocxPlace): Promise<Located | 'lost' | undefined> {
  const located = await locateAll([{ id: 'one', place }], file, signal);
  return located.get('one');
}
function select(from: Node | null, start: number, to: Node | null, end: number): Selection | null {
  if (from === null || to === null) throw new Error('nothing to select');
  document.getSelection()?.setBaseAndExtent(from, start, to, end);
  return document.getSelection();
}
const block = (at: number): Element => {
  const found = document.querySelector(`[data-block="${at}"]`);
  if (found === null) throw new Error(`no block ${at}`);
  return found;
};

describe('the text', () => {
  test('is that of the file, without the numbers of lists and what stands for a picture', () => {
    const { text } = paper('<span data-aside="">1. </span>Repair <b>the</b> shop', 'a<br>b');
    expect(text).toBe('\nRepair the shop\na\nb');
  });
});

describe('a new comment', () => {
  test('on selected words keeps them, with what is around', () => {
    const file = paper('Sales went <b>up in three</b> shops', 'The end');
    const words = block(0).querySelector('b')?.firstChild ?? null;
    expect(selectedPlace(select(words, 0, words, 5), file)).toEqual({
      block: 1,
      quote: { text: 'up in', before: '\nSales went ', after: ' three shops\nThe end' },
    });
  });

  test('on words over several paragraphs is in the first, and very long ones are cut', () => {
    const file = paper('First', 'x'.repeat(3000), 'Last');
    const place = selectedPlace(select(block(0).firstChild, 2, block(2).firstChild, 2), file);
    expect(place?.block).toBe(1);
    expect(place?.quote?.text).toStartWith('rst\nxxx');
    expect(place?.quote?.text).toHaveLength(1000);
  });

  test('nothing selected, or only white space, is no place', () => {
    const file = paper('a   b');
    const node = block(0).firstChild;
    expect(selectedPlace(select(node, 1, node, 1), file)).toBeUndefined();
    expect(selectedPlace(select(node, 1, node, 3), file)).toBeUndefined();
    expect(selectedPlace(null, file)).toBeUndefined();
  });

  test('on a paragraph keeps its words, on one without words only which it is', () => {
    const file = paper('First', '<img alt="">', 'Last <i>one</i>');
    expect(placeUnder(block(2).querySelector('i') ?? block(2), file)).toMatchObject({
      block: 3,
      quote: { text: 'Last one' },
    });
    expect(placeUnder(block(1), file)).toEqual({ block: 2 });
    expect(placeUnder(document.body, file)).toBeUndefined();
  });

  test('on a cell is about the words of that cell', () => {
    document.body.innerHTML =
      '<div data-block="0"><table><tr><td><p>Harbor</p></td><td><p>12</p></td></tr></table></div>';
    const cell = document.querySelectorAll('td')[1] ?? document.body;
    expect(placeUnder(cell, readText(document.body))).toMatchObject({
      block: 1,
      quote: { text: '12' },
    });
  });
});

describe('in a newer file', () => {
  const old = 'The rent of the shop goes up in May.';
  const quote = quoteAt(old, 25, 27) ?? { text: '' };

  test('the words are found where they are now', async () => {
    const file = paper('A new beginning', 'And more', old);
    expect(await find(file, { block: 1, quote })).toMatchObject({ block: 3 });
  });

  test('words that are gone are lost, and so is a paragraph past the end', async () => {
    const file = paper('Something else');
    expect(await find(file, { block: 1, quote })).toBe('lost');
    expect(await find(file, { block: 2 })).toBe('lost');
    expect(await find(file, { block: 1, quote: { text: ' ' } })).toBe('lost');
    expect(await find(file, { block: 1 })).toEqual({ block: 1, at: 1 });
  });

  test('of the same words in several places it is the one that findQuote takes', async () => {
    const words = ['total', 'of', 'a', 'shop', 'the'];
    let seed = 7;
    const next = (below: number): number => {
      seed = (seed * 1_103_515_245 + 12_345) % 2 ** 31;
      return Math.floor(seed / 7) % below;
    };
    const lines = (count: number): string[] =>
      Array.from({ length: count }, () =>
        Array.from({ length: 6 }, () => words[next(words.length)]).join(' '),
      );
    // oxlint-disable-next-line no-restricted-syntax -- one page after the other
    for (let round = 0; round < 200; round += 1) {
      const file = paper(...lines(5));
      const other = lines(5).join('\n');
      const start = next(other.length - 12);
      const some = quoteAt(next(2) === 0 ? file.text : other, start, start + 1 + next(10));
      if (some === undefined) continue;
      // oxlint-disable-next-line no-await-in-loop -- as above
      const found = await find(file, { block: 1, quote: some });
      const expected = findQuote(file.text, some);
      expect(typeof found === 'object' ? found.part?.[0] : undefined).toBe(expected?.[0]);
    }
  });

  test('a long file with the same words everywhere is searched in no time', async () => {
    const file = paper(...Array.from({ length: 5000 }, () => 'the total of a shop '.repeat(5)));
    const threads = Array.from({ length: 100 }, (_, at) => ({
      id: String(at),
      place: { block: 1, quote: quoteAt(file.text, 400_000 + at, 400_010 + at) } as DocxPlace,
    }));
    const start = performance.now();
    const located = await locateAll(threads, file, signal);
    expect(located.size).toBe(100);
    expect(performance.now() - start).toBeLessThan(5000);
  });
});
