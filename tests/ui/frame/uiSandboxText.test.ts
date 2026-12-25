/** A value as the console of `runCode` writes it. */
import { describe, expect, test } from 'bun:test';

import { textOf } from '../../../packages/ui/jsx/lib/sandboxText';
import { setupDom } from '../../dom';

setupDom();

/** `[undefined, <nothing>]` */
const HOLES: unknown[] = [undefined];
HOLES.length = 2;

describe('a value as text', () => {
  test('is what a console shows', () => {
    class Point {
      x = 1;
    }
    const cases: [unknown, string][] = [
      ['a "b"', String.raw`"a \"b\""`],
      [1, '1'],
      [-0, '-0'],
      [12n, '12n'],
      [null, 'null'],
      [undefined, 'undefined'],
      [Symbol('s'), 'Symbol(s)'],
      [Point, 'class Point'],
      [Math.max, 'ƒ max()'],
      [new Date(0), '1970-01-01T00:00:00.000Z'],
      [new Date(Number.NaN), 'Invalid Date'],
      [/a+/u, '/a+/u'],
      [new TypeError('no'), 'TypeError: no'],
      [[1, 'x', [2]], '[1, "x", [2]]'],
      [HOLES, '[undefined, empty]'],
      [new Uint8Array([1, 2]), 'Uint8Array(2) [1, 2]'],
      [new Map([['a', { b: 1 }]]), 'Map(1) {"a" => { b: 1 }}'],
      [new Set([1]), 'Set(1) {1}'],
      [{}, '{}'],
      [{ 'a b': 1, c: undefined }, '{ "a b": 1, c: undefined }'],
      [Object.create(null), '{}'],
      [new Point(), 'Point { x: 1 }'],
    ];
    cases.forEach(([value, text]) => {
      expect(textOf(value, true)).toBe(text);
    });
    expect(textOf('a "b"', false)).toBe('a "b"');
    const el = document.createElement('b');
    expect(textOf(el, true)).toBe('<b></b>');
  });

  test('comes to an end: rings, depth, length, and getters that are not called', () => {
    const ring: Record<string, unknown> = {};
    ring['self'] = ring;
    expect(textOf(ring, true)).toBe('{ self: [Circular] }');
    expect(textOf([[[[[[1]]]]]], true)).toBe('[[[[[[…]]]]]]');
    expect(textOf({ a: { a: { a: { a: { a: { a: 1 } } } } } }, true)).toContain('Object {…}');
    expect(textOf(Array.from({ length: 1000 }).fill(0), true)).toEndWith('… 900 more]');
    expect(textOf('x'.repeat(50_000), false)).toHaveLength(10_001);
    const wide = Array.from({ length: 100 }, () => 'y'.repeat(9000));
    expect(textOf([wide, wide, wide], true).length).toBeLessThan(40_000);
    let calls = 0;
    const lazy = {
      get now(): number {
        calls += 1;
        return calls;
      },
    };
    expect(textOf(lazy, true)).toBe('{ now: [Getter] }');
    expect(calls).toBe(0);
    const trap = new Proxy(
      {},
      {
        ownKeys: () => {
          throw new Error('no');
        },
      },
    );
    expect(textOf(trap, true)).toBe('[unreadable]');
  });
});
