/** Reads QR codes and barcodes with ZXing, which shares no code with ours: what a scanner would get. */
import { prepareZXingModule, readBarcodes, type ReadResult } from 'zxing-wasm/reader';

import { range } from './range';

const wasmBinary = await Bun.file(
  Bun.resolveSync('zxing-wasm/reader/zxing_reader.wasm', import.meta.dir),
).arrayBuffer();
await prepareZXingModule({ overrides: { wasmBinary }, fireImmediately: true });

/** Four pixels for each cell. */
const SCALE = 4;

type Formats = NonNullable<NonNullable<Parameters<typeof readBarcodes>[1]>['formats']>;

/** Reads rows of `1` (dark) and `0`, on a light page. */
export async function readRows(
  rows: readonly string[],
  formats: Formats,
): Promise<ReadResult | undefined> {
  const edge = 12;
  const width = ((rows[0]?.length ?? 0) + edge * 2) * SCALE;
  const height = (rows.length + edge * 2) * SCALE;
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  range(0, height).forEach((y) => {
    const row = rows[Math.floor(y / SCALE) - edge] ?? '';
    range(0, width).forEach((x) => {
      if (row[Math.floor(x / SCALE) - edge] === '1')
        data.fill(0, (y * width + x) * 4, (y * width + x) * 4 + 3);
    });
  });
  const [found] = await readBarcodes(
    { data, width, height, colorSpace: 'srgb' },
    { formats, textMode: 'Plain' },
  );
  return found;
}
