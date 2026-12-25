/** The small XML reader: what it understands, and what it refuses. */
import { describe, expect, test } from 'bun:test';

import {
  deep,
  elements,
  flag,
  inside,
  numberOf,
  parseXml,
  scanCalmly,
  textOf,
  type Attrs,
} from '../src/xml';

test('names lose their prefix, and texts and attributes their escapes', async () => {
  const root = await parseXml(
    `\uFEFF<?xml version="1.0"?><!-- a > b --><w:p xmlns:id="x" r:id='1 > 0' b="&quot;&#x3042;&#12356;&amp;lt;&unknown;">x &lt; y<w:r/><![CDATA[<z>]]></w:p >`,
  );
  expect(root.name).toBe('p');
  expect(root.attrs).toEqual({ id: '1 > 0', b: '"あい&lt;&unknown;' });
  expect(textOf(root)).toBe('x < y<z>');
});

test('elements are found by their name, near and deep', async () => {
  const root = await parseXml('<a><b><c n="1"/></b>text<c n="2"/><b><c n="3"/></b></a>');
  expect(elements(root).map(({ name }) => name)).toEqual(['b', 'c', 'b']);
  expect(elements(root, 'b')).toHaveLength(2);
  expect(inside(root, 'b', 'c')?.attrs['n']).toBe('1');
  expect(inside(root, 'x', 'c')).toBeUndefined();
  expect(Array.from(deep(root, 'c'), ({ attrs }) => attrs['n'])).toEqual(['1', '2', '3']);
});

test('a flag is on when it is there, unless it says no', async () => {
  const root = await parseXml('<a><b/><i val="0"/><u val="none"/><s val="1"/></a>');
  expect(['b', 'i', 'u', 's', 'x'].map((name) => flag(root, name))).toEqual([
    true,
    false,
    false,
    true,
    undefined,
  ]);
  expect([numberOf('1.5'), numberOf('x'), numberOf(' '), numberOf(undefined)]).toEqual([
    1.5,
    undefined,
    undefined,
    undefined,
  ]);
});

describe('what Office does not write is refused', () => {
  test.each([
    ['', 'an empty part'],
    ['<a><b></a></b>', 'closes nothing'],
    ['<a>', 'cut off'],
    ['<a b="1', 'does not end'],
    ['<a><!-- ', 'cut off'],
    ['< a/>', 'without a name'],
    [`${'<a>'.repeat(500)}${'</a>'.repeat(500)}`, 'too deep'],
    // The start of a text that grows to gigabytes by entities of its own
    ['<!DOCTYPE a [<!ENTITY b "bbbb"><!ENTITY c "&b;&b;">]><a>&c;</a>', 'DOCTYPE'],
  ])('%p', async (xml, message) => {
    await expect(parseXml(xml)).rejects.toThrow(message);
  });
});

test('a large part is read in pieces, and the page can do other things in between', async () => {
  const xml = `<a>${'<b c="1">text</b>'.repeat(200_000)}</a>`;
  let [count, turns] = [0, 0];
  const reading = { isDone: false };
  const other = (async () => {
    // oxlint-disable-next-line no-restricted-syntax -- one turn after the other
    while (!reading.isDone) {
      turns += 1;
      // oxlint-disable-next-line no-await-in-loop -- as above
      await Bun.sleep(0);
    }
  })();
  const open = (_: string, attrs: Attrs): void => {
    count += Number(attrs['c'] ?? 0);
  };
  await scanCalmly(xml, { open, close: () => undefined }, undefined);
  reading.isDone = true;
  await other;
  expect(count).toBe(200_000);
  expect(turns).toBeGreaterThan(2);
  const stopped = scanCalmly(xml, { open, close: () => undefined }, AbortSignal.abort());
  await expect(stopped).rejects.toThrow();
});
