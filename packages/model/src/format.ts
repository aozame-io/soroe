/** What sort of model the bytes are, told from the bytes: names and addresses are often wrong or missing. */
import type { ModelFormat } from './engine';

/** So much of the start is looked at: a comment of an OBJ or the header of an STL may be long. */
const START = 4096;

const startsWith = (bytes: Uint8Array, start: readonly number[]): boolean =>
  start.every((byte, at) => bytes[at] === byte);

/**
 * An STL in binary says how many triangles it has: 50 bytes for each, after 84. How long it is by
 * that, or nothing where it is no such file.
 */
export function binaryStl(bytes: Uint8Array): number | undefined {
  if (bytes.byteLength < 84) return undefined;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getUint32(80, true);
  // Some programs write a few bytes more at the end
  const length = 84 + count * 50;
  return count > 0 && length <= bytes.byteLength ? length : undefined;
}

/** The format, or nothing for a file that is none of those we know. */
export function formatOf(bytes: Uint8Array): ModelFormat | undefined {
  if (startsWith(bytes, [0x67, 0x6c, 0x54, 0x46])) return 'glb';
  // A ZIP: of the models only 3MF is one
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) return '3mf';
  const start = new TextDecoder()
    .decode(bytes.subarray(0, START))
    .replace(/^\uFEFF/u, '')
    .trimStart();
  if (/^ply\s/u.test(start)) return 'ply';
  if (start.startsWith('{')) return 'gltf';
  if (/^solid\b/u.test(start) && /\bfacet\b/u.test(start)) return 'stl';
  // The header of a binary STL may be any text, also `solid`
  if (binaryStl(bytes) !== undefined) return 'stl';
  return /^v[ \t]+[-+.\d]/mu.test(start) || /^(?:mtllib|o|g)[ \t]+\S/mu.test(start)
    ? 'obj'
    : undefined;
}

/** Programs for making things have z up, and so do the formats that they write. */
export const upOf = (format: ModelFormat): 'y' | 'z' =>
  format === 'stl' || format === '3mf' ? 'z' : 'y';
