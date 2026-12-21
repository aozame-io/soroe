import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

import { colourDelta, compareImages } from '../src/imageDiff';
import { decodePng, encodePng } from '../src/png';
import { solid } from './helpers';

/** Hand-made PNG: one filter type per row, so every unfilter path is exercised. */
function filteredPng(
  width: number,
  rows: number[][],
  channels: number,
  colourType: number,
): Uint8Array {
  const stride = width * channels;
  const raw: number[] = [];
  rows.forEach((row, y) => {
    const type = y % 5;
    raw.push(type);
    for (let x = 0; x < stride; x += 1) {
      const a = x >= channels ? (row[x - channels] ?? 0) : 0;
      const b = y > 0 ? (rows[y - 1]?.[x] ?? 0) : 0;
      const c = x >= channels && y > 0 ? (rows[y - 1]?.[x - channels] ?? 0) : 0;
      const p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      const pred = [0, a, b, (a + b) >> 1, paeth][type] ?? 0;
      raw.push(((row[x] ?? 0) - pred) & 0xff);
    }
  });
  const ihdr = new Uint8Array(13);
  new DataView(ihdr.buffer).setUint32(0, width);
  new DataView(ihdr.buffer).setUint32(4, rows.length);
  ihdr.set([8, colourType, 0, 0, 0], 8);
  const chunk = (type: string, body: Uint8Array): Uint8Array => {
    const out = new Uint8Array(12 + body.length);
    new DataView(out.buffer).setUint32(0, body.length);
    out.set(new TextEncoder().encode(type), 4);
    out.set(body, 8);
    return out;
  };
  return Buffer.concat([
    Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a),
    chunk('IHDR', ihdr),
    chunk('tEXt', new TextEncoder().encode('Comment\0ignored')),
    chunk('IDAT', deflateSync(Uint8Array.from(raw))),
    chunk('IEND', new Uint8Array(0)),
  ]);
}

describe('PNG codec', () => {
  test('decodes a Chrome screenshot (RGB) and round-trips through the encoder', async () => {
    const bytes = await Bun.file(join(import.meta.dir, 'fixtures/badge.png')).bytes();
    const image = await decodePng(bytes);
    expect([image.width, image.height]).toEqual([80, 54]);
    expect(image.data.length).toBe(80 * 54 * 4);
    expect(image.data[3]).toBe(255);
    const again = await decodePng(await encodePng(image));
    expect(again).toEqual(image);
  });

  test('undoes every filter type', async () => {
    const rows = Array.from({ length: 10 }, (_, y) =>
      Array.from({ length: 4 * 3 }, (_unused, x) => (x * 37 + y * 91) % 256),
    );
    const image = await decodePng(filteredPng(4, rows, 3, 2));
    expect(image.width).toBe(4);
    expect(image.height).toBe(10);
    for (let y = 0; y < 10; y += 1) {
      for (let x = 0; x < 4; x += 1) {
        const at = (y * 4 + x) * 4;
        const row = rows[y] ?? [];
        expect([...image.data.subarray(at, at + 4)]).toEqual([...row.slice(x * 3, x * 3 + 3), 255]);
      }
    }
  });

  test('expands grey and grey+alpha to RGBA', async () => {
    const grey = await decodePng(filteredPng(1, [[90]], 1, 0));
    const greyAlpha = await decodePng(filteredPng(1, [[90, 7]], 2, 4));
    expect([...grey.data]).toEqual([90, 90, 90, 255]);
    expect([...greyAlpha.data]).toEqual([90, 90, 90, 7]);
  });

  test('rejects what it does not read', async () => {
    await expect(decodePng(new Uint8Array(16))).rejects.toThrow('bad signature');
    const sixteenBit = filteredPng(1, [[1, 2, 3]], 3, 2);
    sixteenBit[24] = 16; // bit depth in IHDR
    await expect(decodePng(sixteenBit)).rejects.toThrow('only 8-bit');
  });
});

describe('compareImages', () => {
  const white: [number, number, number, number] = [255, 255, 255, 255];

  test('identical images have no difference', () => {
    const r = compareImages(solid(3, 2, white), solid(3, 2, white));
    expect(r).toMatchObject({ diffPixels: 0, diffRatio: 0, sameSize: true });
    expect([r.diff.width, r.diff.height]).toEqual([3, 2]);
  });

  test('counts and paints changed pixels', () => {
    const r = compareImages(solid(2, 2, white), solid(2, 2, white, { '1,0': [0, 0, 0, 255] }));
    expect(r.diffPixels).toBe(1);
    expect(r.diffRatio).toBe(0.25);
    expect([...r.diff.data.subarray(4, 8)]).toEqual([255, 0, 64, 255]);
    // unchanged pixels are a faded grey, not red
    expect(r.diff.data[0]).toBeGreaterThan(200);
  });

  test('threshold ignores faint differences', () => {
    const faint = solid(1, 1, [250, 250, 250, 255]);
    expect(compareImages(solid(1, 1, white), faint, 0.1).diffPixels).toBe(0);
    expect(compareImages(solid(1, 1, white), faint, 0).diffPixels).toBe(1);
  });

  test('transparent pixels count as white', () => {
    expect(compareImages(solid(1, 1, [0, 0, 0, 0]), solid(1, 1, white), 0).diffPixels).toBe(0);
    expect(colourDelta([255, 255, 255], [0, 0, 0])).toBeGreaterThan(30_000);
  });

  test('area that only one image has is a difference', () => {
    const r = compareImages(solid(2, 1, white), solid(2, 2, white));
    expect(r).toMatchObject({ sameSize: false, diffPixels: 2, diffRatio: 0.5 });
    expect(compareImages(solid(0, 0, white), solid(0, 0, white)).diffRatio).toBe(0);
  });
});
