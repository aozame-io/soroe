/** Writes a zip without packing its parts: enough for the small Office files of the stories. */

function crcOf(bytes: Uint8Array): number {
  let crc = 0xff_ff_ff_ff;
  // oxlint-disable-next-line no-restricted-syntax -- runs once for every byte of the file
  for (const byte of bytes) {
    crc ^= byte;
    // oxlint-disable-next-line no-restricted-syntax -- eight times for every byte: a list for each would be thrown away at once
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? (crc >>> 1) ^ 0xed_b8_83_20 : crc >>> 1;
  }
  return ~crc >>> 0;
}

/** A row of numbers, each in as many bytes as it says, the small end first. */
function fields(...parts: readonly (readonly [bytes: 2 | 4, value: number])[]): Uint8Array {
  const view = new DataView(new ArrayBuffer(parts.reduce((sum, [bytes]) => sum + bytes, 0)));
  let at = 0;
  parts.forEach(([bytes, value]) => {
    if (bytes === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += bytes;
  });
  return new Uint8Array(view.buffer);
}

function joined(parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> {
  const whole = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  parts.forEach((part) => {
    whole.set(part, at);
    at += part.length;
  });
  return whole;
}

export function zipOf(
  files: Readonly<Record<string, string | Uint8Array>>,
): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const [bodies, list]: [Uint8Array[], Uint8Array[]] = [[], []];
  let at = 0;
  Object.entries(files).forEach(([path, content]) => {
    const name = encoder.encode(path);
    const bytes = typeof content === 'string' ? encoder.encode(content) : content;
    // Needs version 2.0, no flags, not packed, January 1, 1980
    const about = fields(
      [2, 20],
      [2, 0],
      [2, 0],
      [2, 0],
      [2, 33],
      [4, crcOf(bytes)],
      [4, bytes.length],
      [4, bytes.length],
      [2, name.length],
      [2, 0],
    );
    bodies.push(fields([4, 0x04_03_4b_50]), about, name, bytes);
    list.push(
      fields([4, 0x02_01_4b_50], [2, 20]),
      about,
      fields([2, 0], [2, 0], [2, 0], [4, 0], [4, at]),
      name,
    );
    at += 30 + name.length + bytes.length;
  });
  const directory = joined(list);
  const count = Object.keys(files).length;
  const end = fields(
    [4, 0x06_05_4b_50],
    [2, 0],
    [2, 0],
    [2, count],
    [2, count],
    [4, directory.length],
    [4, at],
    [2, 0],
  );
  return joined([...bodies, directory, end]);
}
