/** The drawing that a PNG file carries. */
import { expect, test } from 'bun:test';
import { crc32, deflateSync } from 'node:zlib';

import { DiagramError } from '../src/file/error';
import { formatOf, readDiagram } from '../src/file/open';
import { textInPng, withPngText } from '../src/file/pngText';
import { textsOf } from './editorStage';
import { cells, fileOf, PAIR } from './samples';

/** A chunk as the standard has it, made without the code under test. */
function chunk(type: string, data: Uint8Array): Buffer {
  const inside = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const [length, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
  length.writeUInt32BE(data.length);
  sum.writeUInt32BE(crc32(inside));
  return Buffer.concat([length, inside, sum]);
}
/** One black pixel, with chunks of the test's own before the end. */
const png = (...more: readonly Buffer[]): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', Uint8Array.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 0, 0, 0, 0])),
      chunk('IDAT', deflateSync(Uint8Array.from([0, 0]))),
      ...more,
      chunk('IEND', new Uint8Array()),
    ]),
  );
const DRAWING = encodeURIComponent(fileOf(cells(PAIR)));

test('a text is put behind the first chunk, as the standard has it', () => {
  const out = withPngText(png(), 'mxfile', 'a%20b');
  const text = chunk('tEXt', Buffer.from('mxfile\0a%20b', 'latin1'));
  expect(Buffer.from(out).toString('latin1', 33, 33 + text.length)).toBe(text.toString('latin1'));
  expect(out).toHaveLength(png().length + text.length);
});
test('a drawing is read from a plain and from a packed text', async () => {
  const plain = chunk('tEXt', Buffer.from(`mxfile\0${DRAWING}`, 'latin1'));
  const packed = chunk(
    'zTXt',
    Buffer.concat([Buffer.from('mxfile\0\0', 'latin1'), Uint8Array.from(deflateSync(DRAWING))]),
  );
  const drawings = await Promise.all(
    [plain, packed].map((one) => readDiagram(new Blob([png(one)]))),
  );
  for (const drawing of drawings) {
    expect(textsOf(drawing)).toEqual(['One', 'Two', 'goes']);
    expect(formatOf(drawing)).toBe('drawio');
  }
});
test('a picture without a drawing, or with a damaged one, is refused', async () => {
  const other = png(chunk('tEXt', Buffer.from('Title\0mxfile', 'latin1')));
  expect(await textInPng(other, 'mxfile')).toBeUndefined();
  const damaged = png(chunk('tEXt', Buffer.from('mxfile\0%E0%A4', 'latin1')));
  const answers = await Promise.allSettled(
    [other, damaged].map((bytes) => readDiagram(new Blob([bytes]))),
  );
  for (const answer of answers)
    expect(answer.status === 'rejected' && answer.reason instanceof DiagramError).toBe(true);
});
test('a file with a text in it is read by what is in it, whatever its name', async () => {
  const file = new File([fileOf(cells(PAIR))], 'a.txt');
  expect(textsOf(await readDiagram(file))).toEqual(['One', 'Two', 'goes']);
});
