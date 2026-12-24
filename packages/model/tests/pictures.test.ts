/** The size of a picture, by its first bytes: what browsers would find, or nothing. */
import { describe, expect, test } from 'bun:test';

import { pixelsOf } from '../src/pictures';
import { png } from './pngHead';

const text = (value: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(value);
const many = <T>(count: number, make: (i: number) => T): T[] =>
  Array.from({ length: count }, (_, i) => make(i));

describe('the size of a picture', () => {
  const bytes = (...parts: (string | number[])[]): Uint8Array => {
    const each = parts.map((part) =>
      typeof part === 'string' ? text(part) : new Uint8Array(part),
    );
    return new Uint8Array(Buffer.concat([...each, new Uint8Array(40)]));
  };
  /** The part of a JPEG that says 300 by 200. */
  const frame = [0xff, 0xc2, 0, 17, 8, 0, 200, 1, 44];
  const box = (name: string, ...inside: Uint8Array[]): Uint8Array => {
    const own = Buffer.concat(inside);
    const head = new DataView(new ArrayBuffer(4));
    head.setUint32(0, own.length + 8);
    return new Uint8Array(Buffer.concat([new Uint8Array(head.buffer), text(name), own]));
  };
  const avif = (width: number, height: number): Uint8Array => {
    const size = new DataView(new ArrayBuffer(12));
    size.setUint32(4, width);
    size.setUint32(8, height);
    const sizes = box('ipco', box('ispe', new Uint8Array(size.buffer)));
    const meta = box('meta', new Uint8Array(4), box('iprp', sizes));
    return new Uint8Array(Buffer.concat([box('ftyp', text('avif'), new Uint8Array(4)), meta]));
  };
  const riff = [...text('RIFF'), 0, 0, 0, 0, ...text('WEBP')];
  test.each([
    ['PNG', png(300, 200), 60_000],
    [
      'JPEG, after a part with something else',
      bytes([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0], frame),
      60_000,
    ],
    ['WebP, large', bytes(riff, 'VP8X', [10, 0, 0, 0, 0, 0, 0, 0, 43, 1, 0, 199, 0, 0]), 60_000],
    [
      'WebP',
      bytes(
        riff,
        'VP8 ',
        many(10, () => 0),
        [44, 1, 200, 0],
      ),
      60_000,
    ],
    ['WebP without loss', bytes(riff, 'VP8L', [0, 0, 0, 0, 0x2f, 43, 193, 49, 0]), 60_000],
    ['JPEG, with 0xFF before its parts', bytes([0xff, 0xd8, 0xff, 0xff, 0xff], frame), 60_000],
    ['AVIF, no less than 4096 by 4096', avif(300, 200), 2 ** 24],
    ['AVIF, large', avif(9000, 5000), 45_000_000],
    ['WebP that does not tell', bytes(riff, 'What'), undefined],
    ['a RIFF of something else', bytes('RIFF', [0, 0, 0, 0], 'WAVEVP8X'), undefined],
    ['a PNG that begins with another part', bytes([0x89, 0x50, 0x4e, 0x47]), undefined],
    ['a JPEG that ends too early', bytes([0xff, 0xd8]), undefined],
    ['a JPEG with something between its parts', bytes([0xff, 0xd8, 0], frame), undefined],
    ['a JPEG with a part without a length', bytes([0xff, 0xd8, 0xff, 0xd0], frame), undefined],
    ['a JPEG with a part of no length', bytes([0xff, 0xd8, 0xff, 0xe0, 0, 0], frame), undefined],
    ['a JPEG without a height', bytes([0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0, 0, 1, 44]), undefined],
    ['a JPEG of nothing but 0xFF', new Uint8Array(1e6).fill(0xff).fill(0xd8, 1, 2), undefined],
    ['an AVIF with a box of no length', bytes([0, 0, 0, 16], 'ftypavif', [0, 0, 0, 0]), undefined],
    ['another kind', bytes('GIF89a'), undefined],
    ['nothing', new Uint8Array(3), undefined],
  ])('%s', (_, picture, pixels) => {
    expect(pixelsOf(picture)).toBe(pixels);
  });
});
