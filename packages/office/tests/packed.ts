/** Writes a zip the way tools do, with its parts packed, and the ways a broken or a bad one is written. */
import { zipOf } from '../../ui-catalog/stories/office/zip';

export type PackedOptions = {
  /** The size that each part says it has, where it is not the true one. */
  named?: number;
  /** Writes sizes and places in 64 bits. */
  wide?: boolean;
};

export function packedZip(
  files: Readonly<Record<string, string | Uint8Array>>,
  { named, wide = false }: PackedOptions = {},
): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const sources = Object.values(files).map((content) =>
    typeof content === 'string' ? encoder.encode(content) : content,
  );
  const zip = zipOf(
    Object.fromEntries(
      Object.keys(files).map((name, at) => [
        name,
        Bun.deflateSync(new Uint8Array(sources[at] ?? []), { windowBits: -15 }),
      ]),
    ),
  );
  const view = new DataView(zip.buffer);
  const end = zip.length - 22;
  let at = view.getUint32(end + 16, true);
  const extras: { at: number; size: number; packed: number; from: number }[] = [];
  sources.forEach((source) => {
    const from = view.getUint32(at + 42, true);
    // Packed, in the list and in front of the part itself
    view.setUint16(at + 10, 8, true);
    view.setUint16(from + 8, 8, true);
    view.setUint32(at + 24, named ?? source.length, true);
    view.setUint32(from + 22, named ?? source.length, true);
    extras.push({ at, size: source.length, packed: view.getUint32(at + 20, true), from });
    at += 46 + view.getUint16(at + 28, true);
  });
  return wide ? widened(zip, view.getUint32(end + 16, true), extras) : zip;
}

function widened(
  zip: Uint8Array<ArrayBuffer>,
  list: number,
  entries: readonly { at: number; size: number; packed: number; from: number }[],
): Uint8Array<ArrayBuffer> {
  const pieces: Uint8Array[] = [zip.slice(0, list)];
  entries.forEach(({ at, size, packed, from }) => {
    const length = new DataView(zip.buffer).getUint16(at + 28, true);
    const entry = zip.slice(at, at + 46 + length);
    const view = new DataView(entry.buffer);
    [20, 24, 42].forEach((field) => {
      view.setUint32(field, 0xff_ff_ff_ff, true);
    });
    // Another extra field stands in front of the one with the sizes
    const extra = new DataView(new ArrayBuffer(4 + 2 + 4 + 24));
    extra.setUint16(0, 0x54_55, true);
    extra.setUint16(2, 2, true);
    extra.setUint16(6, 1, true);
    extra.setUint16(8, 24, true);
    [size, packed, from].forEach((value, index) => {
      extra.setBigUint64(10 + index * 8, BigInt(value), true);
    });
    view.setUint16(30, extra.byteLength, true);
    pieces.push(entry, new Uint8Array(extra.buffer));
  });
  const place = pieces.reduce((sum, { length }) => sum + length, 0);
  const end = new DataView(new ArrayBuffer(56 + 20 + 22));
  end.setUint32(0, 0x06_06_4b_50, true);
  end.setBigUint64(32, BigInt(entries.length), true);
  end.setBigUint64(48, BigInt(list), true);
  end.setUint32(56, 0x07_06_4b_50, true);
  end.setBigUint64(64, BigInt(place), true);
  end.setUint32(76, 0x06_05_4b_50, true);
  end.setUint16(86, 0xff_ff, true);
  end.setUint32(92, 0xff_ff_ff_ff, true);
  return new Uint8Array(Buffer.concat([...pieces, new Uint8Array(end.buffer)]));
}
