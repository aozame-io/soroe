/** Words that a comment is about, found again after the text around them changed. */
import { describe, expect, test } from 'bun:test';

import { findQuote, quoteAt, type Quote } from '../../../packages/ui/jsx/lib/quotes';
import { range } from '../../range';

const REPORT =
  'Orders: 12% in June. Returns: 12% in July. Orders grew over the last quarter in every shop.';
const quoted = (text: string, words: string, nth = 0): Quote => {
  let at = text.indexOf(words);
  range(0, nth).forEach(() => {
    at = text.indexOf(words, at + 1);
  });
  const quote = quoteAt(text, at, at + words.length);
  if (quote === undefined) throw new Error('no words');
  return quote;
};
const found = (text: string, quote: Quote): string | undefined => {
  const place = findQuote(text, quote);
  return place === undefined ? undefined : text.slice(place[0], place[1] + 8);
};

describe('what is saved', () => {
  test('the words without the space at their ends, and 32 characters on each side', () => {
    expect(quoteAt('One two three', 3, 8)).toEqual({
      text: 'two',
      before: 'One ',
      after: ' three',
    });
    const long = quoteAt(`${'a'.repeat(50)}1${'b'.repeat(50)}`, 50, 51);
    expect(long).toEqual({ text: '1', before: 'a'.repeat(32), after: 'b'.repeat(32) });
  });

  test('nothing for spaces, and no half of an emoji beside the words', () => {
    expect(quoteAt('a   b', 1, 4)).toBeUndefined();
    const text = `😀${'a'.repeat(31)}1${'b'.repeat(31)}😀`;
    const at = text.indexOf('1');
    expect(quoteAt(text, at, at + 1)).toEqual({
      text: '1',
      before: 'a'.repeat(31),
      after: 'b'.repeat(31),
    });
  });
});

describe('what is found', () => {
  test('of the same words twice, those with the same text around them', () => {
    expect(found(REPORT, quoted(REPORT, '12%'))).toBe('12% in June');
    expect(found(REPORT, quoted(REPORT, '12%', 1))).toBe('12% in July');
    const newer = REPORT.replace('Orders: 12%', 'Orders: 15%');
    expect(found(newer, quoted(REPORT, '12%', 1))).toBe('12% in July');
  });

  test('short words are found when the text on one side changed, and not when both did', () => {
    const quote = quoted('The door is 90 cm wide, as agreed.', '90 cm');
    expect(findQuote('A window: 90 cm wide, as agreed.', quote)).toEqual([10, 15]);
    expect(findQuote('A table of 90 cm by 60 cm.', quote)).toBeUndefined();
  });

  test('a whole sentence is told by itself, whatever is around it', () => {
    const quote = quoted(REPORT, 'Orders grew over the last quarter');
    expect(findQuote('News! Orders grew over the last quarter; more soon', quote)).toEqual([6, 39]);
  });

  test('words that were saved alone are found where they first stand', () => {
    expect(findQuote('one two two', { text: 'two' })).toEqual([4, 7]);
    expect(findQuote('one two', { text: ' ' })).toBeUndefined();
  });
});
