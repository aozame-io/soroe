/**
 * The ZIP archives that the export addon writes (src/ui/addons/export/zip.ts), read back by a reader written
 * here from the format's description (PKWARE's APPNOTE.TXT, sections 4.3.7, 4.3.12 and 4.3.16) with
 * node:zlib for the inflating, and with the checksum of `Bun.hash.crc32`.
 */
import { expect } from 'bun:test';
import { inflateRawSync } from 'node:zlib';

import { array, constantFrom, record, string, tuple, uint8Array } from 'fast-check';

import { zipWriter } from '../../../src/ui/addons/export/zip';
import { range } from '../../support/range';
import { oracle } from '../oracle';

type Entry = { name: string; data: Uint8Array };

/** Reads an archive from its end: the end record names the directory, which names each file. */
function read(bytes: Uint8Array): Entry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06_05_4b_50);
  const count = view.getUint16(end + 10, true);
  expect(view.getUint16(end + 8, true)).toBe(count);
  let at = view.getUint32(end + 16, true);
  expect(at + view.getUint32(end + 12, true)).toBe(end);
  const entries: Entry[] = [];
  range(0, count).forEach(() => {
    expect(view.getUint32(at, true)).toBe(0x02_01_4b_50);
    const utf8 = (view.getUint16(at + 8, true) & 0x08_00) !== 0;
    const method = view.getUint16(at + 10, true);
    const crc = view.getUint32(at + 16, true);
    const packed = view.getUint32(at + 20, true);
    const size = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    // The local header says the same again, before the file's bytes
    expect(view.getUint32(local, true)).toBe(0x04_03_4b_50);
    expect(view.getUint32(local + 14, true)).toBe(crc);
    expect(view.getUint16(local + 26, true)).toBe(nameLength);
    const from = local + 30 + nameLength + view.getUint16(local + 28, true);
    const stored = bytes.subarray(from, from + packed);
    const data = method === 8 ? new Uint8Array(inflateRawSync(stored)) : stored;
    expect([0, 8]).toContain(method);
    expect(utf8).toBe(true);
    expect(data.length).toBe(size);
    expect(Bun.hash.crc32(data)).toBe(crc);
    entries.push({ name, data });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  });
  expect(at).toBe(end);
  return entries;
}

const names = constantFrom('index.html', 'assets/a b.js', 'assets/深い/名前.css', 'x', 'é#?.txt');
const files = array(
  record({ name: tuple(names, string({ maxLength: 4 })), data: uint8Array({ maxLength: 600 }) }),
  { maxLength: 8 },
);

oracle({
  law: 'For every list of files, the archive read back holds the same names and the same bytes, in the same order',
  authority:
    'docs/addons/bundled/export.md ("The catalog itself"); the ZIP format, APPNOTE.TXT 4.3',
  inputs: files,
  edges: [
    [],
    [{ name: ['x', ''], data: new Uint8Array(0) }],
    // Compresses well: stored deflated. Random bytes do not: stored as they are
    [{ name: ['index.html', ''], data: new Uint8Array(5000).fill(97) }],
    [
      { name: ['assets/深い/名前.css', ''], data: new TextEncoder().encode('a{}') },
      { name: ['assets/深い/名前.css', '2'], data: new Uint8Array([0, 255, 0, 255]) },
    ],
  ],
  check: async (input) => {
    const zip = zipWriter(new Date(2026, 11, 23, 12, 34, 56));
    // All at once: the writer still puts one after the other
    await Promise.all(input.map(({ name, data }) => zip.add(name.join(''), new Uint8Array(data))));
    const bytes = new Uint8Array(await zip.finish().arrayBuffer());
    expect(read(bytes)).toEqual(
      input.map(({ name, data }) => ({ name: name.join(''), data: new Uint8Array(data) })),
    );
  },
});
