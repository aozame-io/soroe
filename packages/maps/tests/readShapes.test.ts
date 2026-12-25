/** Reading Natural Earth's files, and joining what they cut at 180°: the first steps of `mise run maps:data`. */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { joinAtSeam } from '../../../scripts/maps/seam';
import { readShapefile, type Ring } from '../../../scripts/maps/shapefile';

const dir = await mkdtemp(join(tmpdir(), 'soroe-shapefile-'));
afterAll(() => rm(dir, { recursive: true, force: true }));

/** One record of a .shp file. The layout is that of ESRI's description of the format. */
function record(type: number, rings: readonly Ring[]): Uint8Array<ArrayBuffer> {
  const points = rings.flat();
  const size = type === 5 ? 44 + rings.length * 4 + points.length * 16 : 4;
  const view = new DataView(new ArrayBuffer(8 + size));
  view.setInt32(4, size / 2, false);
  view.setInt32(8, type, true);
  if (type !== 5) return new Uint8Array(view.buffer);
  view.setInt32(8 + 36, rings.length, true);
  view.setInt32(8 + 40, points.length, true);
  let start = 0;
  rings.forEach((ring, at) => {
    view.setInt32(8 + 44 + at * 4, start, true);
    start += ring.length;
  });
  points.forEach(([lon, lat], at) => {
    const from = 8 + 44 + rings.length * 4 + at * 16;
    view.setFloat64(from, lon, true);
    view.setFloat64(from + 8, lat, true);
  });
  return new Uint8Array(view.buffer);
}

/** A .dbf file with one field, `name`, 12 bytes wide. */
function table(names: readonly string[]): Uint8Array<ArrayBuffer> {
  const [header, row] = [32 + 32 + 1, 1 + 12];
  const bytes = new Uint8Array(header + names.length * row).fill(0x20);
  bytes.fill(0, 0, 64);
  const view = new DataView(bytes.buffer);
  view.setInt32(4, names.length, true);
  view.setInt16(8, header, true);
  view.setInt16(10, row, true);
  const text = new TextEncoder();
  bytes.set(text.encode('name'), 32);
  bytes[32 + 16] = 12;
  bytes[64] = 0x0d;
  names.forEach((name, at) => bytes.set(text.encode(name), header + at * row + 1));
  return bytes;
}

async function write(
  name: string,
  records: readonly Uint8Array<ArrayBuffer>[],
  names: readonly string[],
) {
  const base = join(dir, name);
  await Bun.write(`${base}.shp`, new Blob([new Uint8Array(100), ...records]));
  await Bun.write(`${base}.dbf`, table(names));
  return base;
}

const SQUARE: Ring = [
  [0, 0],
  [0, 1],
  [1.5, 1],
  [1.5, -0.25],
];

describe('a shapefile', () => {
  test('gives the rings and the attributes of each feature', async () => {
    const second: Ring = SQUARE.map(([lon, lat]) => [lon + 10, lat]);
    const base = await write(
      'two',
      [record(5, [SQUARE, second]), record(0, []), record(5, [second])],
      ['Réunion', 'Nowhere', 'Bayern'],
    );
    expect(await readShapefile(base)).toEqual([
      { props: { name: 'Réunion' }, rings: [SQUARE, second] },
      { props: { name: 'Nowhere' }, rings: [] },
      { props: { name: 'Bayern' }, rings: [second] },
    ]);
  });

  test('is not read when it has lines in place of polygons', async () => {
    const base = await write('lines', [record(3, [])], ['Road']);
    await expect(readShapefile(base)).rejects.toThrow('only polygons are read');
  });
});

describe('what is cut at 180°', () => {
  const EAST: Ring = [
    [170, 60],
    [170, 70],
    [180, 70],
    [180, 60],
  ];
  const WEST: Ring = [
    [-180, 60],
    [-180, 70],
    [-175, 70],
    [-175, 60],
  ];

  test('is one ring again', () => {
    const joined = joinAtSeam([EAST, WEST]);
    expect(joined).toHaveLength(1);
    [EAST[0], EAST[1], WEST[2], WEST[3]].forEach((corner) => {
      expect(joined[0]).toContainEqual(corner ?? [0, 0]);
    });
    expect(joined[0]).toHaveLength(6);
  });

  test('stays apart when the pieces do not lie side by side, and so does what is not cut', () => {
    const farSouth: Ring = WEST.map(([lon, lat]) => [lon, lat - 80]);
    const joined = joinAtSeam([EAST, farSouth, SQUARE]);
    expect(joined).toHaveLength(3);
    expect(joined).toContainEqual(SQUARE);
  });

  test('Antarctica is its coast, without the edge of the sheet', () => {
    const [coast, ...others] = joinAtSeam([
      [
        [-180, -80],
        [0, -70],
        [180, -80],
        [180, -90],
        [-180, -90],
      ],
    ]);
    expect(others).toEqual([]);
    expect(coast).toEqual([
      [0, -70],
      [180, -80],
    ]);
  });
});
