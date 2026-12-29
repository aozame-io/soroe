/** Which colors the wait for the canvas may start with (src/client/manager/canvas/groundColor.ts). */
import { expect, test } from 'bun:test';

import { suits } from '../../../src/client/manager/canvas/groundColor';

test('a color on which the words of the wait can be read', () => {
  expect(suits('rgb(255, 255, 255)', 'light')).toBe(true);
  expect(suits('rgb(20, 22, 27)', 'dark')).toBe(true);
  expect(suits('rgb(255, 255, 255)', 'dark')).toBe(false);
  expect(suits('rgb(20, 22, 27)', 'light')).toBe(false);
  expect(suits('rgb(91, 91, 214)', 'light')).toBe(false);
});

test('no color that lets something else through, and none of another form', () => {
  expect(suits('rgba(255, 255, 255, 0.5)', 'light')).toBe(false);
  expect(suits('rgba(0, 0, 0, 0)', 'dark')).toBe(false);
  expect(suits('url(https://example.com/x.png)', 'light')).toBe(false);
});
