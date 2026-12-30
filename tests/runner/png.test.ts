import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

import { colourDelta, compareImages, isAntiAliased } from '../../src/server/visual/imageDiff';
import { decodePng, encodePng } from '../../src/server/visual/png';
import { solid } from '../support/helpers';
import { range } from '../support/range';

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
    range(0, stride).forEach((x) => {
      const a = x >= channels ? (row[x - channels] ?? 0) : 0;
      const b = y > 0 ? (rows[y - 1]?.[x] ?? 0) : 0;
      const c = x >= channels && y > 0 ? (rows[y - 1]?.[x - channels] ?? 0) : 0;
      const p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      const pred = [0, a, b, (a + b) >> 1, paeth][type] ?? 0;
      raw.push(((row[x] ?? 0) - pred) & 0xff);
    });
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
    const bytes = await Bun.file(join(import.meta.dir, '../fixtures/badge.png')).bytes();
    const image = await decodePng(bytes);
    expect([image.width, image.height]).toEqual([80, 54]);
    expect(image.data.length).toBe(80 * 54 * 4);
    expect(image.data[3]).toBe(255);
    const again = await decodePng(await encodePng(image));
    expect(again).toEqual(image);
  });

  test('undoes every filter type', async () => {
    const rows = Array.from({ length: 10 }, (_, y) =>
      // not a linear ramp: on a ramp every predictor guesses alike, and a wrong neighbour goes unseen
      Array.from(
        { length: 4 * 3 },
        (_unused, x) => (x * 37 + y * 91 + ((x * y * 53) ^ (y * 29))) % 256,
      ),
    );
    const image = await decodePng(filteredPng(4, rows, 3, 2));
    expect(image.width).toBe(4);
    expect(image.height).toBe(10);
    range(0, 10).forEach((y) => {
      range(0, 4).forEach((x) => {
        const at = (y * 4 + x) * 4;
        const row = rows[y] ?? [];
        expect([...image.data.subarray(at, at + 4)]).toEqual([...row.slice(x * 3, x * 3 + 3), 255]);
      });
    });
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
  const black: [number, number, number, number] = [0, 0, 0, 255];
  const grey: [number, number, number, number] = [128, 128, 128, 255];

  test('identical images have no difference (and no diff image unless asked)', () => {
    const r = compareImages(solid(3, 2, white), solid(3, 2, white));
    expect(r).toMatchObject({ diffPixels: 0, diffRatio: 0, sameSize: true, antiAliasedPixels: 0 });
    expect(r.diff).toBeUndefined();
    expect(r.area).toBeUndefined();
    const painted = compareImages(solid(3, 2, white), solid(3, 2, white), { diffImage: true });
    expect([painted.diff?.width, painted.diff?.height]).toEqual([3, 2]);
  });

  test('counts and paints changed pixels', () => {
    const r = compareImages(solid(2, 2, white), solid(2, 2, white, { '1,0': black }), {
      diffImage: true,
    });
    expect(r.diffPixels).toBe(1);
    expect(r.diffRatio).toBe(0.25);
    expect(r.area).toEqual({ x: 1, y: 0, width: 1, height: 1 });
    // the box holds every changed pixel: (1,3) and (4,1) span 4 columns and 3 rows
    const two = solid(6, 5, white, { '1,3': black, '4,1': black });
    expect(compareImages(solid(6, 5, white), two).area).toEqual({
      x: 1,
      y: 1,
      width: 4,
      height: 3,
    });
    expect([...(r.diff?.data.subarray(4, 8) ?? [])]).toEqual([255, 0, 64, 255]);
    // unchanged pixels are a faded grey, not red
    expect(r.diff?.data[0]).toBeGreaterThan(200);
  });

  test('threshold ignores faint differences', () => {
    const faint = solid(1, 1, [250, 250, 250, 255]);
    expect(compareImages(solid(1, 1, white), faint, { threshold: 0.1 }).diffPixels).toBe(0);
    expect(compareImages(solid(1, 1, white), faint, { threshold: 0 }).diffPixels).toBe(1);
  });

  describe('faint changes of an area', () => {
    const page: [number, number, number, number] = [255, 255, 255, 255];
    const brand: [number, number, number, number] = [0x5b, 0x5b, 0xd6, 255];
    /** One channel off: below the default threshold. */
    const off: [number, number, number, number] = [0x6b, 0x5b, 0xd6, 255];
    /** A 40×40 page with a square of `size` pixels in `colour`. */
    const square = (size: number, colour: [number, number, number, number]) =>
      solid(
        40,
        40,
        page,
        Object.fromEntries(
          Array.from({ length: size * size }, (_, i) => [
            `${String(5 + (i % size))},${String(5 + Math.floor(i / size))}`,
            colour,
          ]),
        ),
      );
    const compare = (size: number, options = {}) =>
      compareImages(square(size, brand), square(size, off), { faintAreas: true, ...options });

    test('count, and are painted, when they fill an area', () => {
      expect(compare(20, { faintAreas: false })).toMatchObject({ diffPixels: 0, faintPixels: 0 });
      // 20 × 20 without its border, whose pixels touch another colour
      const r = compare(20, { diffImage: true });
      expect(r).toMatchObject({ diffPixels: 324, faintPixels: 324, diffRatio: 324 / 1600 });
      expect(r.area).toEqual({ x: 6, y: 6, width: 18, height: 18 });
      const at = (x: number, y: number) => [
        ...(r.diff?.data.subarray((y * 40 + x) * 4, (y * 40 + x) * 4 + 3) ?? []),
      ];
      expect(at(15, 15)).toEqual([255, 0, 64]);
      expect(at(5, 5)).not.toEqual([255, 0, 64]);
    });

    test('do not count for a spot, a gradient, noise or an ignored area', () => {
      expect(compare(12).diffPixels).toBe(100);
      expect(compare(11).diffPixels).toBe(0);
      const ignore = [{ x: 5, y: 5, width: 20, height: 20 }];
      expect(compare(20, { ignore }).diffPixels).toBe(0);
      const gradient = (red: number) =>
        solid(
          40,
          40,
          page,
          Object.fromEntries(
            Array.from({ length: 1600 }, (_, i) => [
              `${String(i % 40)},${String(Math.floor(i / 40))}`,
              [red + (i % 40), 0x5b, 0xd6, 255] as [number, number, number, number],
            ]),
          ),
        );
      expect(compareImages(gradient(0x5b), gradient(0x6b), { faintAreas: true }).diffPixels).toBe(
        0,
      );
      const slight = compareImages(square(20, brand), square(20, [0x5f, 0x5b, 0xd6, 255]), {
        faintAreas: true,
      });
      expect(slight.diffPixels).toBe(0);
    });
  });

  test('transparent pixels count as white', () => {
    const r = compareImages(solid(1, 1, [0, 0, 0, 0]), solid(1, 1, white), { threshold: 0 });
    expect(r.diffPixels).toBe(0);
    expect(colourDelta([255, 255, 255], [0, 0, 0])).toBeGreaterThan(30_000);
  });

  test('area that only one image has is a difference', () => {
    const r = compareImages(solid(2, 1, white), solid(2, 2, white), { diffImage: true });
    expect(r).toMatchObject({ sameSize: false, diffPixels: 2, diffRatio: 0.5 });
    expect([...(r.diff?.data.subarray(8, 12) ?? [])]).toEqual([255, 0, 64, 255]);
    expect(compareImages(solid(0, 0, white), solid(0, 0, white)).diffRatio).toBe(0);
    [black, [0, 0, 0, 0] as typeof black].forEach((colour) => {
      expect(compareImages(solid(2, 1, colour), solid(2, 2, colour)).diffPixels).toBe(2);
      expect(compareImages(solid(2, 2, colour), solid(1, 2, colour)).diffPixels).toBe(2);
    });
  });

  // A black square on white whose left edge moved by a sub-pixel: the edge column turns grey.
  const edge = (column: [number, number, number, number]) => {
    const pixels: Record<string, [number, number, number, number]> = {};
    range(0, 8).forEach((y) => {
      Object.assign(pixels, Object.fromEntries([4, 5, 6, 7].map((x) => [`${x},${y}`, black])));
      pixels[`3,${String(y)}`] = column;
    });
    return solid(8, 8, white, pixels);
  };

  test('anti-aliased edges are ignored unless diffIncludeAntiAliasing', () => {
    const before = edge(white);
    const after = edge(grey);
    const r = compareImages(before, after, { diffImage: true });
    expect(r.diffPixels).toBe(0);
    expect(r.antiAliasedPixels).toBe(8);
    // painted yellow, not red
    expect([...(r.diff?.data.subarray((3 * 8 + 3) * 4, (3 * 8 + 3) * 4 + 4) ?? [])]).toEqual([
      255, 200, 0, 255,
    ]);
    expect(compareImages(before, after, { includeAntiAliasing: true }).diffPixels).toBe(8);
  });

  test('a new shape is a change, not anti-aliasing', () => {
    // a lone grey dot in a flat white area has no darker and brighter neighbour pair
    const r = compareImages(solid(5, 5, white), solid(5, 5, white, { '2,2': grey }));
    expect(r).toMatchObject({ diffPixels: 1, antiAliasedPixels: 0 });
    // a 3×3 block: its centre has 8 identical neighbours
    const block: Record<string, [number, number, number, number]> = {};
    ['1,1', '2,1', '3,1', '1,2', '2,2', '3,2', '1,3', '2,3', '3,3'].forEach((at) => {
      block[at] = black;
    });
    expect(compareImages(solid(5, 5, white), solid(5, 5, white, block)).diffPixels).toBe(9);
  });

  test('isAntiAliased needs a flat area on both sides in both images', () => {
    const before = edge(white);
    const after = edge(grey);
    expect(isAntiAliased(after, 3, 3, before)).toBe(true);
    // a noisy photo-like area: every pixel a different grey, so no flat area anchors an edge
    const noise: Record<string, [number, number, number, number]> = {};
    range(0, 5).forEach((y) => {
      range(0, 5).forEach((x) => {
        const v = ((x * 7 + y * 3) % 25) * 10;
        noise[`${String(x)},${String(y)}`] = [v, v, v, 255];
      });
    });
    const busy = solid(5, 5, white, noise);
    expect(isAntiAliased(busy, 2, 2, busy)).toBe(false);
    // the edge pixel of the image: one neighbour row fewer
    expect(isAntiAliased(before, 0, 0, after)).toBe(false);
  });

  test('ignored areas are left out and painted blue', () => {
    const r = compareImages(
      solid(4, 4, white),
      solid(4, 4, white, { '1,1': black, '3,3': black }),
      {
        ignore: [{ x: 0.5, y: 0.5, width: 1, height: 1 }],
        diffImage: true,
      },
    );
    expect(r.diffPixels).toBe(1);
    expect([...(r.diff?.data.subarray((1 * 4 + 1) * 4, (1 * 4 + 1) * 4 + 4) ?? [])]).toEqual([
      140, 170, 255, 255,
    ]);
    // an area fully outside the image is harmless
    expect(
      compareImages(solid(2, 2, white), solid(2, 2, black), {
        ignore: [{ x: 10, y: 10, width: 5, height: 5 }],
      }).diffPixels,
    ).toBe(4);
  });

  test('images whose bytes are not 4-aligned still compare', () => {
    const a = solid(1, 1, white);
    const shifted = new Uint8Array(5);
    shifted.set(a.data, 1);
    const b = { width: 1, height: 1, data: shifted.subarray(1) };
    expect(compareImages(a, b).diffPixels).toBe(0);
    shifted[2] = 0;
    expect(compareImages(a, b, { threshold: 0 }).diffPixels).toBe(1);
  });
});
