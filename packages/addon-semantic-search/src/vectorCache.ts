/** Keeps the vectors of a project's texts between builds: only new texts go through the model. */
import { join } from 'node:path';

import { embedAll } from './embedAll';
import { DIMENSIONS } from './encoder';

/** Changes with the model, so that vectors of another one are never compared. */
const MODEL = 'bekko-a8m-1';
const FILE = `vectors-${MODEL}.bin`;
/** Each record: the hash of the text, then its vector. */
const HASH = 8;
const RECORD = HASH + DIMENSIONS * 4;

const hashOf = (text: string): bigint => Bun.hash.xxHash64(text);

async function readCache(file: string): Promise<Map<bigint, Float32Array>> {
  const bytes = await Bun.file(file)
    .bytes()
    .catch(() => new Uint8Array());
  // A file that was cut short is made anew
  const count = bytes.length % RECORD === 0 ? bytes.length / RECORD : 0;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return new Map(
    Array.from({ length: count }, (_, i) => {
      const from = i * RECORD + HASH;
      return [
        view.getBigUint64(i * RECORD, true),
        new Float32Array(bytes.slice(from, from + RECORD - HASH).buffer),
      ];
    }),
  );
}

/** The vectors of `texts`, in their order. `dir`: the cache folder; what is no longer used leaves it. */
export async function cachedVectors(
  texts: readonly string[],
  dir: string,
): Promise<Float32Array[]> {
  const file = join(dir, FILE);
  const known = await readCache(file);
  const missing = new Map(
    texts.map((text) => [hashOf(text), text] as const).filter(([hash]) => !known.has(hash)),
  );
  const made = await embedAll([...missing.values()]);
  [...missing.keys()].forEach((hash, i) => {
    known.set(hash, made[i] ?? new Float32Array(DIMENSIONS));
  });
  const used = new Map(
    texts.map((text) => {
      const hash = hashOf(text);
      return [hash, known.get(hash) ?? new Float32Array(DIMENSIONS)] as const;
    }),
  );
  if (missing.size > 0 || used.size !== known.size) {
    const bytes = new Uint8Array(used.size * RECORD);
    const view = new DataView(bytes.buffer);
    [...used].forEach(([hash, vector], i) => {
      view.setBigUint64(i * RECORD, hash, true);
      bytes.set(
        new Uint8Array(vector.buffer, vector.byteOffset, vector.byteLength),
        i * RECORD + HASH,
      );
    });
    await Bun.write(file, bytes);
  }
  return texts.map((text) => used.get(hashOf(text)) ?? new Float32Array(DIMENSIONS));
}
