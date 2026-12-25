/** Reads the polygons of a shapefile (.shp) and their attributes (.dbf), as Natural Earth ships them. */
export type Ring = [lon: number, lat: number][];
export type Feature = { rings: Ring[]; props: Record<string, string> };

/** Twice the area of a ring, in square degrees: enough to tell large from small. */
export function sizeOf(ring: Ring): number {
  let sum = 0;
  ring.forEach(([x, y], at) => {
    const [nextX, nextY] = ring[(at + 1) % ring.length] ?? [x, y];
    sum += x * nextY - nextX * y;
  });
  return Math.abs(sum);
}

/** One point: two numbers of eight bytes. */
function pointAt(shp: DataView, at: number): [number, number] {
  return [shp.getFloat64(at, true), shp.getFloat64(at + 8, true)];
}

function shapesOf(shp: DataView): Ring[][] {
  const shapes: Ring[][] = [];
  let at = 100;
  // oxlint-disable-next-line no-restricted-syntax -- 次の図形の位置は、前の図形の長さを読むまで分からない
  while (at < shp.byteLength) {
    const length = shp.getInt32(at + 4, false) * 2;
    const body = at + 8;
    const type = shp.getInt32(body, true);
    const rings: Ring[] = [];
    if (type === 5) {
      const parts = shp.getInt32(body + 36, true);
      const points = shp.getInt32(body + 40, true);
      const starts = Array.from({ length: parts }, (_, i) => shp.getInt32(body + 44 + i * 4, true));
      const first = body + 44 + parts * 4;
      starts.forEach((start, i) => {
        const count = (starts[i + 1] ?? points) - start;
        rings.push(Array.from({ length: count }, (_, k) => pointAt(shp, first + (start + k) * 16)));
      });
    } else if (type !== 0) throw new Error(`a shape of type ${type}: only polygons are read`);
    shapes.push(rings);
    at = body + length;
  }
  return shapes;
}

function rowsOf(bytes: Uint8Array): Record<string, string>[] {
  const dbf = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const [count, headerSize, rowSize] = [
    dbf.getInt32(4, true),
    dbf.getInt16(8, true),
    dbf.getInt16(10, true),
  ];
  const text = new TextDecoder('utf-8');
  const fields: { name: string; size: number }[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- 欄がいくつあるかは書かれておらず、終わりの印に当たるまで読む
  for (let at = 32; bytes[at] !== 0x0d; at += 32)
    fields.push({
      name: text.decode(bytes.subarray(at, at + 11)).replace(/\0.*$/u, ''),
      size: bytes[at + 16] ?? 0,
    });
  return Array.from({ length: count }, (_, row) => {
    let at = headerSize + row * rowSize + 1;
    const props: Record<string, string> = {};
    fields.forEach(({ name, size }) => {
      props[name] = text
        .decode(bytes.subarray(at, at + size))
        .replaceAll(String.fromCodePoint(0), '')
        .trim();
      at += size;
    });
    return props;
  });
}

/** The features of `<base>.shp` and `<base>.dbf`. */
export async function readShapefile(base: string): Promise<Feature[]> {
  const [shp, dbf] = await Promise.all([
    Bun.file(`${base}.shp`).arrayBuffer(),
    Bun.file(`${base}.dbf`).bytes(),
  ]);
  const shapes = shapesOf(new DataView(shp));
  return rowsOf(dbf).map((props, at) => ({ rings: shapes[at] ?? [], props }));
}
