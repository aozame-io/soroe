/** What an arg looks like in the source snippet, where JSON alone has no good answer. */
import { expect, test } from 'bun:test';

import { valueSource } from '../../src/story/renderers/valueSource';

test('bytes are written as the code that makes them, those of a file only at the beginning', () => {
  expect(valueSource(new Uint8Array([137, 80, 78]))).toBe('new Uint8Array([137, 80, 78])');
  expect(valueSource({ file: new Uint8Array([1]).buffer })).toBe(
    '{"file":new Uint8Array([1]).buffer}',
  );
  expect(valueSource(new BigInt64Array([5n]))).toBe('new BigInt64Array([5n])');
  const long = valueSource(new Uint8Array(4_000_000));
  expect(long).toEndWith('0, /* 3999980 more */])');
  expect(long.length).toBeLessThan(120);
});

test('elements stand in it as tags, and what has no JSON as dots', () => {
  expect(valueSource([1, 'a'], (value) => (value === 'a' ? '<b />' : undefined))).toBe('[1,<b />]');
  const circle: Record<string, unknown> = {};
  circle['self'] = circle;
  expect(valueSource(circle)).toBe('...');
});
