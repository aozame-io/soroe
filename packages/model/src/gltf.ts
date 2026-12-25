/** What a glTF says of itself before it is opened: the files it needs, and how it is packed. */
import { ModelError } from './engine';

/** What is looked at, whatever it is: the file may be made by anyone. */
type Key =
  | 'accessors'
  | 'animations'
  | 'buffers'
  | 'bufferViews'
  | 'extensions'
  | 'extensionsRequired'
  | 'extensionsUsed'
  | 'images'
  | 'meshes'
  | 'nodes'
  | 'scenes'
  | 'skins';
export type Gltf = Readonly<Record<Key, unknown>> & {
  /** What a `.glb` has beside the JSON. */
  body?: Uint8Array | undefined;
};

/** `JSON` and `BIN` */
const [TEXT, BODY] = [0x4e_4f_53_4a, 0x00_4e_49_42];

export const isObject = (value: unknown): value is object =>
  typeof value === 'object' && value !== null;

/** A `.glb` is a row of parts: the JSON, then what it names. Others are passed over. */
function partsOfGlb(bytes: Uint8Array): { json: Uint8Array; body?: Uint8Array | undefined } {
  if (bytes.byteLength < 20) throw new ModelError('invalid', 'The file ends too early');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(4, true) !== 2) throw new ModelError('invalid', 'Not version 2 of glTF');
  const found: { json: Uint8Array[]; body?: Uint8Array } = { json: [] };
  // oxlint-disable-next-line no-restricted-syntax -- the next part begins where this one ends
  for (let at = 12; at < view.getUint32(8, true);) {
    if (at + 8 > bytes.byteLength) throw new ModelError('invalid', 'The file ends too early');
    const [length, kind] = [view.getUint32(at, true), view.getUint32(at + 4, true)];
    const part = bytes.subarray(at + 8, at + 8 + length);
    if (kind === TEXT) found.json.push(part);
    if (kind === BODY) found.body = part;
    at += 8 + length;
  }
  const [json, second] = found.json;
  // three.js reads the last one: what is checked here must be what is opened there
  if (json === undefined || second !== undefined)
    throw new ModelError('invalid', 'Not one JSON in the file');
  return { json, body: found.body };
}

/** The JSON of a glTF: the whole of a `.gltf`, the first part of a `.glb`. */
export function gltfOf(bytes: Uint8Array): Gltf {
  const { json, body } = bytes[0] === 0x67 ? partsOfGlb(bytes) : { json: bytes };
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder().decode(json));
  } catch (error) {
    throw new ModelError('invalid', error);
  }
  if (!isObject(value) || !('asset' in value)) throw new ModelError('invalid', 'Not a glTF');
  const all: Record<string, unknown> = { ...value };
  return {
    accessors: all['accessors'],
    animations: all['animations'],
    buffers: all['buffers'],
    bufferViews: all['bufferViews'],
    extensions: all['extensions'],
    extensionsRequired: all['extensionsRequired'],
    extensionsUsed: all['extensionsUsed'],
    images: all['images'],
    meshes: all['meshes'],
    nodes: all['nodes'],
    scenes: all['scenes'],
    skins: all['skins'],
    body,
  };
}

/**
 * A list, or an empty one where there is none. An object with a length and numbers for names is refused:
 * three.js would go through it as through a list.
 */
export function listOf(value: unknown): unknown[] {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) return value;
  throw new ModelError('invalid', 'Something else where a list should be');
}

/** The addresses of the files that are not inside it. */
export function partsOf(gltf: Gltf): string[] {
  return [...listOf(gltf.buffers), ...listOf(gltf.images)].flatMap((part) =>
    isObject(part) && 'uri' in part && typeof part.uri === 'string' && !/^data:/iu.test(part.uri)
      ? [part.uri]
      : [],
  );
}

export const uses = (gltf: Gltf, extension: string): boolean =>
  listOf(gltf.extensionsUsed).includes(extension);

/** An extension that is used but not needed comes with something else for who does not know it. */
export const needs = (gltf: Gltf, extension: string): boolean =>
  listOf(gltf.extensionsRequired).includes(extension);

/**
 * Whether a file that a model names may be fetched: only from the site that the model itself came
 * from. A model that someone sent must not make the reader's browser ask other sites for anything.
 */
export function isBeside(address: string, base: string | undefined): boolean {
  if (/^(?:data|blob):/iu.test(address)) return true;
  if (base === undefined) return false;
  try {
    const [part, model] = [new URL(address, base), new URL(base)];
    return part.origin === model.origin && /^https?:$/u.test(part.protocol);
  } catch {
    return false;
  }
}
