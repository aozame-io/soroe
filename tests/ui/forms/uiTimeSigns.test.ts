/**
 * The signs between the parts of a time are the same wherever they are drawn. Node writes a narrow
 * no-break space before AM and Chrome a plain one: a page drawn on a server must not differ from
 * what the browser draws over it (React reports that as a hydration error).
 */
import { expect, test } from 'bun:test';

import { piecesOf } from '../../../packages/ui/jsx/lib/typing';

const part = (type: Intl.DateTimeFormatPartTypes, value: string): Intl.DateTimeFormatPart => ({
  type,
  value,
});

test.each([
  ['a narrow no-break space (Node)', '\u202F'],
  ['a no-break space', '\u00A0'],
  ['a plain space (Chrome)', ' '],
])('%s before AM is a plain space', (_, space) => {
  const pieces = piecesOf([
    part('hour', '09'),
    part('literal', ':'),
    part('minute', '30'),
    part('literal', space),
    part('dayPeriod', 'AM'),
  ]);
  expect(pieces.numbers).toEqual([{ part: 'hour' }, { sign: ':' }, { part: 'minute' }]);
  expect(pieces.after).toEqual([{ sign: ' ' }, { part: 'dayPeriod' }]);
});

test('other signs stay as the language writes them', () => {
  const pieces = piecesOf([
    part('year', '2026'),
    part('literal', '年'),
    part('month', '12'),
    part('literal', '月'),
    part('day', '23'),
    part('literal', '日'),
  ]);
  expect([...pieces.numbers, ...pieces.after]).toEqual([
    { part: 'year' },
    { sign: '年' },
    { part: 'month' },
    { sign: '月' },
    { part: 'day' },
    { sign: '日' },
  ]);
});
