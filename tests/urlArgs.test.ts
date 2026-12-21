import { describe, expect, test } from 'bun:test';

import { buildArgsParam, mergeArgs, parseArgsParam } from '../src/urlArgs';

// Expected strings are what Storybook 11.0.7's router `buildArgsParam` returns for the same input.
describe('URL args in Storybook format', () => {
  test('flat values and special values', () => {
    expect(
      buildArgsParam(
        {},
        {
          label: 'Hello world',
          size: 'large',
          disabled: true,
          color: '#ff0000',
          n: 5,
          x: null,
          u: undefined,
        },
      ),
    ).toBe('label:Hello+world;size:large;disabled:!true;color:!hex(ff0000);n:5;x:!null');
  });

  test('only the changed leaves of objects and arrays', () => {
    expect(
      buildArgsParam(
        { obj: { a: 1, b: 'x' }, list: ['a', 'b', 'c'] },
        { obj: { a: 2, b: 'x' }, list: ['a', 'z', 'c'] },
      ),
    ).toBe('obj.a:2;list[1]:z');
    expect(buildArgsParam({ a: 1 }, { a: 1 })).toBe('');
  });

  test('unsafe values are dropped; colors and dates are encoded', () => {
    expect(
      buildArgsParam(
        {},
        { bad: 'a&b', ok: 'rgba(1, 2, 3, 0.5)', d: new Date('2020-01-01T00:00:00Z') },
      ),
    ).toBe('ok:!rgba(1,2,3,0.5);d:!date(2020-01-01T00:00:00.000Z)');
  });

  test('globals', () => {
    expect(buildArgsParam({}, { backgrounds: { value: 'dark', grid: true } })).toBe(
      'backgrounds.value:dark;backgrounds.grid:!true',
    );
  });

  test('parse is the inverse', () => {
    expect(
      parseArgsParam(
        'label:Hello world;disabled:!true;color:!hex(ff0000);n:5;x:!null;u:!undefined;c:!rgba(1,2,3,0.5);hsl:!hsla(1,2,3)',
      ),
    ).toEqual({
      label: 'Hello world',
      disabled: true,
      color: '#ff0000',
      n: 5,
      x: null,
      u: undefined,
      c: 'rgba(1, 2, 3, 0.5)',
      hsl: 'hsla(1, 2%, 3%)',
    });
    expect(parseArgsParam('obj.a:2;list[1]:z;arr[]:p;arr[]:q')).toEqual({
      obj: { a: 2 },
      // oxlint-disable-next-line no-sparse-arrays -- 変わった添字だけが URL に来る
      list: [, 'z'],
      arr: ['p', 'q'],
    });
    expect(parseArgsParam('d:!date(2020-01-01T00:00:00.000Z)')['d']).toEqual(
      new Date('2020-01-01T00:00:00Z'),
    );
    expect(parseArgsParam('n:007;bad:a<b;__proto__.x:1;nocolon')).toEqual({ n: '007' });
    expect(parseArgsParam(null)).toEqual({});
  });

  test('URL args merge into the story args like combineArgs', () => {
    expect(
      mergeArgs(
        { obj: { a: 1, b: 'x' }, list: ['a', 'b', 'c'], keep: 1, drop: 2 },
        // oxlint-disable-next-line no-sparse-arrays -- parseArgsParam の結果と同じ形
        { obj: { a: 2 }, list: [, 'z'], drop: undefined },
      ),
    ).toEqual({ obj: { a: 2, b: 'x' }, list: ['a', 'z', 'c'], keep: 1 });
  });
});
