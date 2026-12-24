/** Latitude and longitude as people write them. */
import { expect, test } from 'bun:test';

import { readPoint, writePoint } from '../src/coordinates';

const TOKYO = { latitude: 35.6812, longitude: 139.7671 };

test.each([
  '35.6812, 139.7671',
  '35.6812,139.7671',
  '35.6812 139.7671',
  ' (35.6812, 139.7671) ',
  '３５．６８１２、１３９．７６７１',
  '35.6812° N, 139.7671° E',
  '139.7671E 35.6812N',
  '35.6812北、139.7671東',
])('%s is a place', (text) => {
  expect(readPoint(text)).toEqual(TOKYO);
});

test('below 0, by a sign or a letter', () => {
  const rio = { latitude: -22.9, longitude: -43.2 };
  expect(readPoint('-22.9, -43.2')).toEqual(rio);
  expect(readPoint('−22.9, −43.2')).toEqual(rio);
  expect(readPoint('22.9 S, 43.2 W')).toEqual(rio);
  expect(readPoint('43.2W, 22.9S')).toEqual(rio);
});

test.each(['', '35', '35.6812,', '91, 0', '0, 181', '35N, 139N', '1, 2, 3', 'Tokyo', '1e2, 3'])(
  '%p is none',
  (text) => {
    expect(readPoint(text)).toBeUndefined();
  },
);

test('it is written so that it can be read again', () => {
  expect(writePoint({ latitude: 35.68120004, longitude: -139 })).toBe('35.6812, -139');
});
