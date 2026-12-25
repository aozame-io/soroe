/**
 * A file of Office is a zip, and every part comes out of it as it went in, whatever is in it. A copy that
 * was cut or changed on its way never holds the viewer up: it opens, or it fails with a reason.
 *
 * The files are packed by Bun's own deflate, not by the code that reads them.
 *
 * Not covered: zips of more than 4 GB, which are larger than any file the viewer opens.
 */
import { expect } from 'bun:test';

import { dictionary, integer, record, string, uint8Array } from 'fast-check';

import { OfficeError } from '../../../packages/office/src/errors';
import { openZip } from '../../../packages/office/src/zip';
import { packedZip } from '../../../packages/office/tests/packed';
import { oracle } from '../oracle';

const name = string({ minLength: 1, maxLength: 12 }).filter(
  (text) => text !== '__proto__' && text.isWellFormed(),
);
const parts = dictionary(name, uint8Array({ maxLength: 400 }), { minKeys: 1, maxKeys: 5 });

oracle<Record<string, Uint8Array>>({
  law: 'for every set of parts, each comes out of the zip as it went in',
  authority: 'APPNOTE.TXT of the ZIP format, which ECMA-376 builds the files of Office on',
  inputs: parts,
  edges: [
    { a: new Uint8Array() },
    { 'word/書類.xml': new Uint8Array([0]) },
    { long: new Uint8Array(200_000).fill(7) },
  ],
  async check(files) {
    const zip = openZip(packedZip(files));
    const read = await Promise.all(Object.keys(files).map((part) => zip.bytes(part)));
    expect(read.map((bytes) => bytes.toHex())).toEqual(
      Object.values(files).map((bytes) => bytes.toHex()),
    );
  },
});

type Damaged = { files: Record<string, Uint8Array>; at: number; to: number; cut: number };

oracle<Damaged>({
  law: 'for every damage to a zip, reading it ends, with the parts or with a reason',
  authority: 'docs/ui/office.md, "Loading and failures"',
  inputs: record({
    files: parts,
    at: integer({ min: 0, max: 5000 }),
    to: integer({ min: 0, max: 255 }),
    cut: integer({ min: 0, max: 60 }),
  }),
  edges: [
    { files: { a: new Uint8Array([1, 2, 3]) }, at: 0, to: 0, cut: 0 },
    { files: { a: new Uint8Array([1, 2, 3]) }, at: 0, to: 80, cut: 22 },
  ],
  async check({ files, at, to, cut }) {
    const packed = packedZip(files);
    packed[at % packed.length] = to;
    try {
      const zip = openZip(packed.slice(0, packed.length - cut));
      const kept = Object.keys(files).filter((part) => zip.has(part));
      await Promise.all(kept.map((part) => zip.bytes(part)));
    } catch (error) {
      expect(error).toBeInstanceOf(OfficeError);
    }
  },
});
