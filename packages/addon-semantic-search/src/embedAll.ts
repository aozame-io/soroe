/** Turns texts into vectors when a catalog (or the guide site) is built, on several cores. */
import { DIMENSIONS } from './encoder';

/** The model reads the first 160 words or so. */
const READ = 1500;
/** Loading the model takes longer than this many texts. */
const PER_WORKER = 40;

async function embedPart(texts: readonly string[]): Promise<Float32Array[]> {
  const worker = new Worker(new URL('embedWorker.ts', import.meta.url));
  const { promise, resolve, reject } = Promise.withResolvers<Float32Array[]>();
  worker.addEventListener('message', ({ data }: MessageEvent<Float32Array[]>) => {
    resolve(data);
  });
  worker.addEventListener('error', ({ message }) => {
    reject(new Error(message));
  });
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- worker の postMessage には宛先が無い
  worker.postMessage(texts.map((text) => text.slice(0, READ)));
  try {
    return await promise;
  } finally {
    worker.terminate();
  }
}

export async function embedAll(texts: readonly string[]): Promise<Float32Array[]> {
  const count = Math.min(navigator.hardwareConcurrency, 8, Math.ceil(texts.length / PER_WORKER));
  const parts = await Promise.all(
    Array.from({ length: count }, (_, i) => embedPart(texts.filter((__, at) => at % count === i))),
  );
  return texts.map((_, at) => parts[at % count]?.[Math.floor(at / count)] ?? new Float32Array());
}

/** Rows × 384 in 8 bits. One scale for all of them, so what is near stays near. */
export function packVectors(vectors: readonly Float32Array[]): Int8Array<ArrayBuffer> {
  const largest = vectors.reduce(
    (max, vector) => vector.reduce((m, value) => Math.max(m, Math.abs(value)), max),
    0,
  );
  const packed = new Int8Array(vectors.length * DIMENSIONS);
  vectors.forEach((vector, row) => {
    packed.set(
      vector.map((value) => Math.round((value / largest) * 127)),
      row * DIMENSIONS,
    );
  });
  return packed;
}
