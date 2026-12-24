/** Texts inside a PNG file: `.drawio.png` is a picture that carries its drawing in one. */
import { through } from './deflate';

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
export const isPng = (bytes: Uint8Array): boolean =>
  SIGNATURE.every((byte, i) => bytes[i] === byte);

const CRCS = Uint32Array.from({ length: 256 }, (_, n) => {
  let crc = n;
  for (let bit = 0; bit < 8; bit += 1)
    crc = (crc & 1) === 1 ? 0xed_b8_83_20 ^ (crc >>> 1) : crc >>> 1;
  return crc;
});
function crcOf(bytes: Uint8Array): number {
  let crc = 0xff_ff_ff_ff;
  for (const byte of bytes) crc = (CRCS[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ 0xff_ff_ff_ff) >>> 0;
}

const latin = (bytes: Uint8Array): string => {
  let text = '';
  for (const byte of bytes) text += String.fromCodePoint(byte);
  return text;
};
const viewOf = (bytes: Uint8Array): DataView =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

type Chunk = { readonly type: string; readonly data: Uint8Array<ArrayBuffer> };
function* chunksOf(bytes: Uint8Array<ArrayBuffer>): Generator<Chunk> {
  const view = viewOf(bytes);
  let at = SIGNATURE.length;
  while (at + 12 <= bytes.length) {
    const length = view.getUint32(at);
    yield {
      type: latin(bytes.subarray(at + 4, at + 8)),
      data: bytes.subarray(at + 8, at + 8 + length),
    };
    at += length + 12;
  }
}

/** The text of this name, or nothing when the picture has none. */
export async function textInPng(
  bytes: Uint8Array<ArrayBuffer>,
  name: string,
): Promise<string | undefined> {
  const found = [...chunksOf(bytes)].find(
    ({ type, data }) =>
      (type === 'tEXt' || type === 'zTXt') && latin(data.subarray(0, data.indexOf(0))) === name,
  );
  if (found === undefined) return undefined;
  const { type, data } = found;
  if (type === 'tEXt') return latin(data.subarray(name.length + 1));
  // After the name stands how it was packed, for which there is only one way
  return latin(await through(data.slice(name.length + 2), new DecompressionStream('deflate')));
}

/** The picture with a text in it. The text has to be of ASCII characters. */
export function withPngText(
  bytes: Uint8Array<ArrayBuffer>,
  name: string,
  text: string,
): Uint8Array<ArrayBuffer> {
  const inside = new TextEncoder().encode(`tEXt${name}\0${text}`);
  const chunk = new Uint8Array(inside.length + 8);
  const view = viewOf(chunk);
  view.setUint32(0, inside.length - 4);
  chunk.set(inside, 4);
  view.setUint32(inside.length + 4, crcOf(inside));
  // Behind the first chunk, which says how large the picture is and is 25 bytes long
  const first = SIGNATURE.length + 25;
  const out = new Uint8Array(bytes.length + chunk.length);
  out.set(bytes.subarray(0, first));
  out.set(chunk, first);
  out.set(bytes.subarray(first), first + chunk.length);
  return out;
}
