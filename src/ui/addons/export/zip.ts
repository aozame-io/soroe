/**
 * Writes a ZIP archive in the browser, file by file, without holding the whole of it in one piece of
 * memory. Files are deflated where that makes them smaller. No ZIP64: 65,535 files and 4 GB at most.
 */

const TABLE = Uint32Array.from({ length: 256 }, (_, i) => {
  let c = i;
  // oxlint-disable-next-line no-restricted-syntax -- fixed 8 turns of bit arithmetic: a list would say nothing more
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xed_b8_83_20 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(data: Uint8Array): number {
  let crc = 0xff_ff_ff_ff;
  // oxlint-disable-next-line no-restricted-syntax -- speed: runs for every byte of every exported file
  for (const byte of data) crc = (TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ 0xff_ff_ff_ff) >>> 0;
}

async function deflate(data: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** A date as MS-DOS wrote it: two seconds to a step, no time zone, no year before 1980. */
function dosTime(date: Date): { time: number; day: number } {
  const year = Math.max(1980, date.getFullYear());
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
    day: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
}

const MOST_FILES = 0xff_ff;
const MOST_BYTES = 0xff_ff_ff_ff;

/** Little-endian fields, each `[bytes, value]`, followed by `tail`. */
function record(fields: [size: 2 | 4, value: number][], tail: Uint8Array): Uint8Array<ArrayBuffer> {
  const head = fields.reduce((sum, [size]) => sum + size, 0);
  const out = new Uint8Array(head + tail.length);
  const view = new DataView(out.buffer);
  let at = 0;
  fields.forEach(([size, value]) => {
    if (size === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += size;
  });
  out.set(tail, head);
  return out;
}

export type ZipWriter = {
  /** `name` has `/` between folders. */
  add: (name: string, data: Uint8Array<ArrayBuffer>) => Promise<void>;
  finish: () => Blob;
};

export function zipWriter(now = new Date()): ZipWriter {
  const { time, day } = dosTime(now);
  const parts: BlobPart[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;
  // One file after the other, also when `add` is called for several at once
  let queue = Promise.resolve();

  const write = async (name: string, data: Uint8Array<ArrayBuffer>): Promise<void> => {
    const packed = await deflate(data);
    const stored = packed.length < data.length ? packed : data;
    const path = new TextEncoder().encode(name);
    if (directory.length >= MOST_FILES || offset + stored.length + path.length + 30 > MOST_BYTES)
      throw new Error('The catalog is too large for a ZIP archive without ZIP64');
    // 0x0800: the name is UTF-8. Method 8 is deflate, 0 is stored as it is
    const common: [2 | 4, number][] = [
      [2, 20],
      [2, 0x08_00],
      [2, stored === data ? 0 : 8],
      [2, time],
      [2, day],
      [4, crc32(data)],
      [4, stored.length],
      [4, data.length],
      [2, path.length],
      [2, 0],
    ];
    const local = record([[4, 0x04_03_4b_50], ...common], path);
    directory.push(
      record(
        [[4, 0x02_01_4b_50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]],
        path,
      ),
    );
    parts.push(local, stored);
    offset += local.length + stored.length;
  };

  return {
    add: (name, data) => {
      const before = queue;
      queue = (async () => {
        await before;
        await write(name, data);
      })();
      return queue;
    },
    finish: () => {
      const size = directory.reduce((sum, entry) => sum + entry.length, 0);
      const end = record(
        [
          [4, 0x06_05_4b_50],
          [2, 0],
          [2, 0],
          [2, directory.length],
          [2, directory.length],
          [4, size],
          [4, offset],
          [2, 0],
        ],
        new Uint8Array(0),
      );
      return new Blob([...parts, ...directory, end], { type: 'application/zip' });
    },
  };
}
