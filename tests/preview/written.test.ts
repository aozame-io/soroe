/** The code that someone writes for a function arg: when it runs, what is told, and what stays a spy. */
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';

import type { Args } from '../../src/shared/types';
import { fn, isMockFunction } from '../../src/story/testing/spy';
import { firstCode, problemOf } from '../../src/ui/common/writtenCode';
import { codeOf, withCode } from '../../src/ui/preview/written';

let told = 0;
const logged = console.error;
beforeAll(() => {
  console.error = () => undefined;
});
afterAll(() => {
  console.error = logged;
});
beforeEach(() => {
  told = 0;
});

function handler(code: string, own: Args = {}) {
  const args = withCode({ label: 'x', ...own }, { onClick: code }, own, () => {
    told += 1;
  });
  const onClick: unknown = args['onClick'];
  const call = (...given: unknown[]): unknown => {
    if (typeof onClick !== 'function') throw new Error('no function');
    return Reflect.apply(onClick, undefined, given);
  };
  return { args, call, onClick, error: () => codeOf(args)['onClick']?.error };
}

describe('what is wrong with a text', () => {
  test.each([
    '(e) => {}',
    'e => e',
    'async (e) => { await e; }',
    'async e => e',
    'function named() {}',
    '(e) => {\n  e;\n};\n',
    '// why\n/* and how */ (e) => e // done',
    firstCode('onClick').text,
    firstCode('renderItem').text,
  ])('nothing: %s', (text) => {
    expect(problemOf(text)).toBeUndefined();
  });
  test.each(['', 'alert(1)', 'location.reload()', '42', '// (e) => {}'])(
    'no function: %s',
    (text) => {
      expect(problemOf(text)).toContain('Write a function');
    },
  );
  test('half-written code is a syntax error, with the words of the browser', () => {
    expect(problemOf('(e) => {')).toContain('SyntaxError');
  });
  test('reading a text does not run it', () => {
    Reflect.set(globalThis, 'ran', 0);
    problemOf('(() => { globalThis.ran += 1; })()');
    handler('(() => { globalThis.ran += 1; })()');
    expect(Reflect.get(globalThis, 'ran')).toBe(0);
    Reflect.deleteProperty(globalThis, 'ran');
  });
});

describe('the function of a text', () => {
  test('takes the arguments and gives the result; the other args stay', () => {
    const { call, args, error } = handler('(a, b) => a + b');
    expect(call(1, 2)).toBe(3);
    expect(args['label']).toBe('x');
    expect(Object.keys(codeOf(args))).toEqual(['onClick']);
    expect(error()).toBeUndefined();
    expect(told).toBe(0);
  });
  test('its error stays out of the component, and is told until a call goes well', () => {
    const { call, error } = handler('(x) => x.y.z');
    expect(call({})).toBeUndefined();
    expect(error()).toContain('TypeError');
    call({});
    expect(told).toBe(1);
    expect(call({ y: { z: 1 } })).toBe(1);
    expect(error()).toBeUndefined();
    expect(told).toBe(2);
  });
  test('a rejected promise is told as well', async () => {
    const { call, error } = handler('async () => { throw new Error("late"); }');
    await expect(call()).rejects.toThrow('late');
    await Bun.sleep(0);
    expect(error()).toContain('late');
  });
  test('a text that cannot run does nothing', () => {
    const { call, error } = handler('(e) => {');
    expect(call()).toBeUndefined();
    expect(error()).toBeUndefined();
  });
  test('something else than a function is an error of the call', () => {
    const { call, error } = handler('(1 + 1)');
    call();
    expect(error()).toContain('not a function');
  });
  test('an arg that only looks like code is none', () => {
    expect(codeOf({ onClick: { text: '() => 1' }, other: () => 1 })).toEqual({});
  });
});

test("the story's own spy records the calls, and has its own code back after them", () => {
  const own = fn((_x?: number) => 'own');
  const { call, onClick } = handler('(x) => { if (x === 0) throw new Error("zero"); return x; }', {
    onClick: own,
  });
  expect(call(5)).toBe(5);
  expect(call(0)).toBeUndefined();
  expect(isMockFunction(onClick) && onClick.mock.calls).toEqual([[5], [0]]);
  expect(own.mock.calls).toEqual([[5], [0]]);
  expect(own()).toBe('own');
});
