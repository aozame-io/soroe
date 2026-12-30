/**
 * Minimal PNG codec for visual tests: 8-bit, non-interlaced images in, RGBA out.
 * That covers what Chrome's screenshots produce, so no image library is needed.
 * zlib comes from the web-standard (De)CompressionStream ('deflate' is the zlib format PNG uses).
 */

function pipe(
  data: Uint8Array<ArrayBuffer>,
  through: CompressionStream | DecompressionStream,
): Promise<Uint8Array> {
  return new Response(new Blob([data]).stream().pipeThrough(through)).bytes();
}

/** RGBA pixels, 4 bytes each, row by row. */
export type RgbaImage = { width: number; height: number; data: Uint8Array };

const SIGNATURE = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
/** Bytes per pixel for each supported colour type (grey, RGB, grey+alpha, RGBA). */
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 4: 2, 6: 4 };

function u32(bytes: Uint8Array, at: number): number {
  return new DataView(bytes.buffer, bytes.byteOffset + at, 4).getUint32(0);
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

/** Undo the per-row filters (PNG spec §9) in place; returns the raw rows without filter bytes. */
function unfilter(raw: Uint8Array, width: number, height: number, bpp: number): Uint8Array {
  const stride = width * bpp;
  const out = new Uint8Array(stride * height);
  // oxlint-disable-next-line no-restricted-syntax -- speed: runs for every byte of a picture
  for (let y = 0; y < height; y += 1) {
    const type = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const row = y * stride;
    const prev = row - stride;
    // oxlint-disable-next-line no-restricted-syntax -- as above
    for (let x = 0; x < stride; x += 1) {
      const v = raw[src + x] ?? 0;
      const a = x >= bpp ? (out[row + x - bpp] ?? 0) : 0;
      const b = y > 0 ? (out[prev + x] ?? 0) : 0;
      const c = x >= bpp && y > 0 ? (out[prev + x - bpp] ?? 0) : 0;
      let pred = 0;
      if (type === 1) pred = a;
      else if (type === 2) pred = b;
      else if (type === 3) pred = (a + b) >> 1;
      else if (type === 4) pred = paeth(a, b, c);
      else if (type !== 0) throw new Error(`PNG: unknown filter type ${String(type)}`);
      out[row + x] = (v + pred) & 0xff;
    }
  }
  return out;
}

function toRgba(pixels: Uint8Array, count: number, channels: number): Uint8Array {
  if (channels === 4) return pixels;
  const out = new Uint8Array(count * 4);
  // oxlint-disable-next-line no-restricted-syntax -- speed: runs for every pixel of a picture
  for (let i = 0; i < count; i += 1) {
    const s = i * channels;
    const grey = channels <= 2;
    const r = pixels[s] ?? 0;
    out[i * 4] = r;
    out[i * 4 + 1] = grey ? r : (pixels[s + 1] ?? 0);
    out[i * 4 + 2] = grey ? r : (pixels[s + 2] ?? 0);
    out[i * 4 + 3] = channels === 2 ? (pixels[s + 1] ?? 0) : 255;
  }
  return out;
}

export async function decodePng(bytes: Uint8Array): Promise<RgbaImage> {
  if (!SIGNATURE.every((b, i) => bytes[i] === b)) throw new Error('PNG: bad signature');
  let width = 0;
  let height = 0;
  let channels = 0;
  const idat: Uint8Array[] = [];
  let at = SIGNATURE.length;
  // oxlint-disable-next-line no-restricted-syntax -- where the next chunk starts is known only from the length of this one
  while (at + 8 <= bytes.length) {
    const length = u32(bytes, at);
    const type = new TextDecoder().decode(bytes.subarray(at + 4, at + 8));
    const body = bytes.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') {
      width = u32(body, 0);
      height = u32(body, 4);
      const depth = body[8];
      const colour = body[9];
      const interlace = body[12];
      channels = CHANNELS[colour ?? -1] ?? 0;
      if (depth !== 8 || channels === 0 || interlace !== 0)
        throw new Error(
          `PNG: only 8-bit, non-interlaced grey/RGB(A) images are supported (depth ${String(depth)}, colour type ${String(colour)})`,
        );
    } else if (type === 'IDAT') {
      idat.push(body);
    } else if (type === 'IEND') {
      break;
    }
    at += 12 + length;
  }
  if (width === 0 || height === 0) throw new Error('PNG: missing IHDR');
  const raw = await pipe(Buffer.concat(idat), new DecompressionStream('deflate'));
  const pixels = unfilter(raw, width, height, channels);
  return { width, height, data: toRgba(pixels, width * height, channels) };
}

function chunk(type: string, body: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + body.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, body.length);
  out.set(new TextEncoder().encode(type), 4);
  out.set(body, 8);
  view.setUint32(8 + body.length, Bun.hash.crc32(out.subarray(4, 8 + body.length)));
  return out;
}

/** RGBA PNG with the "Up" filter on every row (cheap, and compresses UI screenshots well). */
export async function encodePng(image: RgbaImage): Promise<Uint8Array> {
  const { width, height, data } = image;
  const stride = width * 4;
  const raw = new Uint8Array((stride + 1) * height);
  // oxlint-disable-next-line no-restricted-syntax -- speed: runs for every byte of a picture
  for (let y = 0; y < height; y += 1) {
    const dst = y * (stride + 1);
    raw[dst] = 2;
    // oxlint-disable-next-line no-restricted-syntax -- as above
    for (let x = 0; x < stride; x += 1) {
      const up = y > 0 ? (data[(y - 1) * stride + x] ?? 0) : 0;
      raw[dst + 1 + x] = ((data[y * stride + x] ?? 0) - up) & 0xff;
    }
  }
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('IDAT', await pipe(raw, new CompressionStream('deflate'))),
    chunk('IEND', new Uint8Array(0)),
  ]);
}
