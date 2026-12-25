/** The zip of an Office file: what is read, and what is refused before it can do harm. */
import { describe, expect, test } from 'bun:test';

import { zipOf } from '../../ui-catalog/stories/office/zip';
import { OfficeError } from '../src/errors';
import { LIMITS, openZip } from '../src/zip';
import { packedZip } from './packed';

const kindOf = async (run: () => unknown): Promise<string> => {
  try {
    await run();
  } catch (error) {
    return error instanceof OfficeError ? error.kind : String(error);
  }
  return 'nothing went wrong';
};

test('parts are read by their name, packed or not, in capitals or not', async () => {
  const plain = openZip(zipOf({ 'xl/a.xml': '<a/>', b: 'two' }));
  expect(plain.has('XL/A.xml')).toBe(true);
  expect(plain.has('/xl/a.xml')).toBe(true);
  expect(plain.has('xl/c.xml')).toBe(false);
  expect(await plain.text('xl/a.xml')).toBe('<a/>');
  const packed = openZip(packedZip({ 'xl\\a.xml': 'packed '.repeat(1000) }));
  expect(await packed.text('xl/a.xml')).toBe('packed '.repeat(1000));
  expect(await kindOf(() => plain.text('gone'))).toBe('invalid');
});

test('a text can be UTF-8 or UTF-16, with either end first', async () => {
  const little = new Uint8Array([0xff, 0xfe, 0x42, 0x30]);
  const large = new Uint8Array([0xfe, 0xff, 0x30, 0x42]);
  const zip = openZip(zipOf({ a: 'あ', little, large }));
  expect(await Promise.all(['a', 'little', 'large'].map(zip.text))).toEqual(['あ', 'あ', 'あ']);
});

test('sizes and places in 64 bits are read, as some tools write them for any size', async () => {
  expect(await openZip(packedZip({ a: 'one', b: 'two' }, { wide: true })).text('b')).toBe('two');
});

describe('a file made to fill the memory', () => {
  const limits = { ...LIMITS, part: 100_000, total: 150_000 };
  const zeros = new Uint8Array(1_000_000);

  test('is refused by the size it names', async () => {
    const zip = openZip(packedZip({ a: zeros }), limits);
    expect(await kindOf(() => zip.bytes('a'))).toBe('large');
  });

  test('is stopped while it unpacks, when it names a small size', async () => {
    const zip = openZip(packedZip({ a: zeros }, { named: 10 }), limits);
    expect(await kindOf(() => zip.bytes('a'))).toBe('large');
  });

  test('is stopped by what all its parts come to', async () => {
    const part = new Uint8Array(90_000);
    const zip = openZip(packedZip({ a: part, b: part }), limits);
    expect(await zip.bytes('a')).toHaveLength(90_000);
    expect(await kindOf(() => zip.bytes('b'))).toBe('large');
  });

  test('is stopped when several parts are read at once', async () => {
    const part = new Uint8Array(90_000);
    const zip = openZip(packedZip({ a: part, b: part }, { named: 1 }), limits);
    const kinds = await Promise.all(['a', 'b'].map((name) => kindOf(() => zip.bytes(name))));
    expect(kinds).toEqual(['nothing went wrong', 'large']);
  });

  test('is refused by the count of its parts', async () => {
    const zip = zipOf({ a: '', b: '', c: '' });
    expect(await kindOf(() => openZip(zip, { ...LIMITS, parts: 2 }))).toBe('large');
  });
});

describe('a file that is not what it should be', () => {
  const whole = packedZip({ a: 'some text that is packed', b: 'more' });

  test('is told from one that is a zip', async () => {
    expect(await kindOf(() => openZip(new Uint8Array()))).toBe('invalid');
    expect(await kindOf(() => openZip(new TextEncoder().encode('<!doctype html>')))).toBe(
      'invalid',
    );
  });

  test('a file cut off anywhere, or with a byte changed anywhere, fails as a damaged one or reads', async () => {
    const kinds = new Set<string>();
    // oxlint-disable-next-line no-restricted-syntax -- one after the other: there is a copy of the file for every byte of it
    for (let at = 0; at < whole.length; at += 1) {
      const changed = new Uint8Array(whole);
      changed[at] = 255 - (changed[at] ?? 0);
      // oxlint-disable-next-line no-restricted-syntax -- one after the other
      for (const bytes of [whole.slice(0, at), changed])
        // oxlint-disable-next-line no-await-in-loop -- as above
        kinds.add(await kindOf(() => openZip(bytes).bytes('a')));
    }
    // A flag that says "encrypted" and a size past the limit can come of a changed byte too
    expect([...kinds].toSorted()).toEqual(['invalid', 'large', 'nothing went wrong', 'password']);
  });

  test('an old file and one with a password are in another container, and are told apart', async () => {
    const start = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
    expect(await kindOf(() => openZip(new Uint8Array(start)))).toBe('old');
    const name = 'EncryptedPackage'.split('').flatMap((letter) => [letter.codePointAt(0) ?? 0, 0]);
    expect(await kindOf(() => openZip(new Uint8Array([...start, ...name])))).toBe('password');
  });
});
