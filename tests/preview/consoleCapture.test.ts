import { afterAll, expect, test } from 'bun:test';

import { createConsoleCapture } from '../../src/ui/preview/consoleCapture';
import { range } from '../support/range';

const { warn, error } = console;
const limit = Error.stackTraceLimit;
afterAll(() => {
  Object.assign(console, { warn, error });
  Error.stackTraceLimit = limit;
});

test('keeps the warnings and errors written between two calls, each message once', () => {
  const passed: unknown[][] = [];
  // what the capture finds in place still gets every message
  console.warn = (...args: unknown[]) => void passed.push(args);
  console.error = (...args: unknown[]) => void passed.push(args);
  const capture = createConsoleCapture();
  console.warn('before the first story');
  expect(passed).toEqual([['before the first story']]);

  const first = capture();
  expect(Error.stackTraceLimit).toBe(50);
  console.warn('Each child in a list should have a unique "%s" prop.', 'key');
  console.error('Unknown prop');
  console.warn('Each child in a list should have a unique "%s" prop.', 'key');
  console.error('x'.repeat(20_000));
  expect(first.slice(0, 2)).toEqual([
    { level: 'warning', text: 'Each child in a list should have a unique "key" prop.' },
    { level: 'error', text: 'Unknown prop' },
  ]);
  expect(first.length).toBe(3);
  expect(first[2]?.text.length).toBe(10_000);
  expect(passed.length).toBe(5);

  const second = capture();
  range(0, 30).forEach((i) => {
    console.warn(`message ${String(i)}`);
  });
  expect(second.length).toBe(20);
  expect(first.length).toBe(3);
});
