import { describe, expect, test } from 'bun:test';

import { toArgTypes } from '../../src/shared/csf/urlArgTypes';
import type { ArgType } from '../../src/shared/types';

const one = (value: unknown, argType: ArgType | undefined, own?: unknown): unknown =>
  toArgTypes({ x: value }, argType === undefined ? {} : { x: argType }, { x: own });

describe('URL args in the types of the story args', () => {
  test('the declared type wins over the type of the value', () => {
    expect(one(2026, { type: { name: 'string' } })).toEqual({ x: '2026' });
    expect(one(2026, { type: 'string' }, 5)).toEqual({ x: '2026' });
    expect(one('007', { type: { name: 'number' } }, 'text')).toEqual({ x: 7 });
    expect(one('true', { type: 'boolean' })).toEqual({ x: true });
    expect(one('yes', { type: 'boolean' })).toEqual({ x: false });
    expect(one(true, { type: 'string' })).toEqual({ x: 'true' });
  });

  test('without a type that says enough, the story’s own value decides', () => {
    expect(one(5, undefined, 'text')).toEqual({ x: '5' });
    // docgen: ReactNode
    expect(one(5, { type: { name: 'other', value: 'ReactNode' } }, 'text')).toEqual({ x: '5' });
    // docgen: string[]
    expect(one([1, 2], { type: { name: 'array' } }, ['a'])).toEqual({ x: ['1', '2'] });
    expect(one({ a: 1, b: 2 }, { type: 'object' }, { a: 'x' })).toEqual({ x: { a: '1', b: 2 } });
    expect(one([1], { type: 'object' }, ['a'])).toEqual({ x: ['1'] });
    expect(one(5, { type: 'enum' }, 'text')).toEqual({ x: 5 });
    expect(one([1], { type: 'array' }, 'text')).toEqual({ x: [1] });
    expect(one(5, undefined, null)).toEqual({ x: 5 });
    expect(one(5, undefined)).toEqual({ x: 5 });
  });

  test('null, undefined and dates stay', () => {
    const date = new Date(0);
    expect(one(null, { type: 'string' })).toEqual({ x: null });
    expect(Object.keys(one(undefined, { type: 'string' }) as object)).toEqual(['x']);
    expect(one(date, { type: 'date' }, new Date(1))).toEqual({ x: date });
    expect(one(date, { type: { name: 'object' } })).toEqual({ x: date });
  });

  test('a value that cannot be of the type is left out', () => {
    expect(one({ a: 1 }, { type: 'string' })).toEqual({});
    expect(one([1], undefined, 5)).toEqual({});
    expect(one({ a: 1 }, { type: 'boolean' })).toEqual({});
    expect(one('f', { type: { name: 'function' } })).toEqual({});
    expect(one('f', undefined, () => undefined)).toEqual({});
    expect(one('a', { type: { name: 'array' } })).toEqual({});
    expect(one('a', undefined, ['a'])).toEqual({});
    expect(one(['f'], { type: { name: 'array', value: { name: 'function' } } })).toEqual({ x: [] });
    expect(
      one({ f: 1, a: 2 }, { type: { name: 'object', value: { f: { name: 'function' } } } }),
    ).toEqual({ x: { a: 2 } });
  });

  test('only the changed items of a list are set', () => {
    const own = ['a', 'b', 'c'];
    const { x } = toArgTypes({ x: parseSparse(1, 7) }, {}, { x: own });
    expect(0 in (x as unknown[])).toBe(false);
    expect((x as unknown[])[1]).toBe('7');
  });

  test('an option is found by how it is written in the URL', () => {
    expect(one(1, { options: ['1', '2'] })).toEqual({ x: '1' });
    expect(one(2, { options: [1, 2], type: 'enum' })).toEqual({ x: 2 });
    // the keys of `mapping` are what the URL holds
    expect(one('heart', { mapping: { heart: '♥' }, type: 'number' })).toEqual({ x: 'heart' });
  });
});

function parseSparse(index: number, value: unknown): unknown[] {
  const list: unknown[] = [];
  list[index] = value;
  return list;
}
