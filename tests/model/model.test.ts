/** The parts that models are made of (src/shared/model, docs/DATA.md). */
import { describe, expect, test } from 'bun:test';

import { object, picklist } from '#vendor/valibot.js';

import { listOf, tableOf } from '../../src/shared/model/lists';
import { read, readBody, readJson } from '../../src/shared/model/read';
import { amount, shownText, text } from '../../src/shared/model/text';

const Name = text('Name', { min: 1, max: 5 });
const Label = shownText('Label', { max: 5 });

describe('text and numbers', () => {
  test('text outside its limits is refused, the limits themselves are not', () => {
    expect(['', 'a', '12345', '123456', 1, undefined].map((v) => read(Name, v))).toEqual<unknown>([
      undefined,
      'a',
      '12345',
      undefined,
      undefined,
      undefined,
    ]);
  });

  test('text that is only shown is cut instead, without leaving half an emoji', () => {
    expect(['', '12345', '123456', '123😀5', 1].map((v) => read(Label, v))).toEqual<unknown>([
      '',
      '12345',
      '1234…',
      '123…',
      '',
    ]);
    expect(read(object({ label: Label }), {})).toEqual<unknown>({ label: '' });
  });

  test('a number has to be within its limits, and whole where that is asked', () => {
    const Port = amount('Port', { min: 0, max: 65_535, whole: true });
    const Zoom = amount('Zoom', { min: 0.25, max: 4, whole: false });
    const values = [0, 65_535, -1, 65_536, 1.5, Number.NaN, '1'];
    expect(values.map((v) => read(Port, v) !== undefined)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
      false,
    ]);
    expect([0.25, 1.5, Number.POSITIVE_INFINITY].map((v) => read(Zoom, v))).toEqual<unknown>([
      0.25,
      1.5,
      undefined,
    ]);
  });
});

describe('lists', () => {
  const Pet = object({ name: Name, kind: picklist(['cat', 'dog']) });
  const cat = { name: 'Tama', kind: 'cat' };

  test('keep the items that fit, and are empty for anything else', () => {
    const Pets = object({ pets: listOf(Pet) });
    expect(read(Pets, { pets: [cat, { ...cat, kind: 'fox' }, 1] })).toEqual<unknown>({
      pets: [cat],
    });
    expect([{}, { pets: 'none' }].map((v) => read(Pets, v))).toEqual<unknown>([
      { pets: [] },
      { pets: [] },
    ]);
  });

  test('tables check their keys too', () => {
    const Pets = tableOf(Name, Pet);
    expect(read(Pets, { a: cat, toolong: cat, b: 1 })).toEqual<unknown>({ a: cat });
    expect(read(Pets, [cat])).toBeUndefined();
  });
});

test('JSON that cannot be read is like a value that does not fit', async () => {
  expect(readJson(Name, '"abc"')).toBe<string | undefined>('abc');
  expect([readJson(Name, '{'), readJson(Name, '1')]).toEqual([undefined, undefined]);
  expect(await readBody(Name, new Response('"abc"'))).toBe<string | undefined>('abc');
  expect(await readBody(Name, new Response('<html>'))).toBeUndefined();
});
