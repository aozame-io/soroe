/**
 * Turns a text into numbers (a vector) that are near those of texts with a like meaning. Runs in
 * builds (Bun) and in the browser. The model was made smaller by scripts/site/searchModel.ts.
 */
import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm';

/** The length of a vector. */
export const DIMENSIONS = 384;
/** The input of the model that takes the rows of the word table. */
export const WORDS_INPUT = 'embeddings.tok_embeddings.weight_quantized';
/** Row 0 of the table starts a text and row 1 ends it: the words start here. */
export const FIRST_WORD = 2;
/** Where zero is in the original table (scripts/site/searchModel.ts prints it). */
const ZERO = 128;
/** Words read of one text: only the start of a long one. */
const LONGEST = 160;
const HALF = DIMENSIONS / 2;

export type ModelFiles = {
  /** The wasm of ONNX Runtime. */
  runtime: Uint8Array<ArrayBuffer>;
  encoder: Uint8Array<ArrayBuffer>;
  /** The word table, 4 bits for each value. */
  words: Uint8Array;
  /** The size of one step, for each row. */
  steps: Float32Array<ArrayBuffer>;
  /** The words, in the order of the table. */
  names: readonly string[];
};

/** Cuts a word into words of the table: joins neighbours, those that are first in the table first (BPE). */
function split(word: string, order: ReadonlyMap<string, number>): string[] {
  // oxlint-disable-next-line typescript/no-misused-spread -- the table counts code points too
  const parts = [...word];
  // oxlint-disable-next-line no-restricted-syntax -- each join changes which pairs are next
  while (parts.length > 1) {
    const ranks = parts.map((part, i) => order.get(part + (parts[i + 1] ?? '\0')) ?? Infinity);
    const best = Math.min(...ranks);
    if (best === Infinity) break;
    const at = ranks.indexOf(best);
    parts.splice(at, 2, `${parts[at]}${parts[at + 1]}`);
  }
  return parts;
}

export async function createEncoder(
  files: ModelFiles,
): Promise<(text: string) => Promise<Float32Array>> {
  // Threads need headers that static hosts such as GitHub Pages do not send
  env.wasm.numThreads = 1;
  env.wasm.wasmBinary = files.runtime.buffer;
  const session = await InferenceSession.create(files.encoder, {
    executionProviders: ['wasm'],
  });
  const order = new Map(files.names.map((name, i) => [name, i]));

  return async (text) => {
    const words = text
      .trim()
      .split(/\s+/u)
      .flatMap((word) => split(`▁${word}`, order))
      .flatMap((word) => order.get(word) ?? [])
      .slice(0, LONGEST);
    const rows = [0, ...words.map((word) => word + FIRST_WORD), 1];
    const table = new Uint8Array(rows.length * DIMENSIONS);
    rows.forEach((row, i) => {
      const step = files.steps[row] ?? 0;
      files.words.subarray(row * HALF, (row + 1) * HALF).forEach((pair, k) => {
        table[i * DIMENSIONS + k * 2] = Math.round(((pair & 15) - 7) * step) + ZERO;
        table[i * DIMENSIONS + k * 2 + 1] = Math.round(((pair >> 4) - 7) * step) + ZERO;
      });
    });
    const size = [1, rows.length];
    const { last_hidden_state: output } = await session.run({
      input_ids: new Tensor(
        'int64',
        BigInt64Array.from(rows, (_, i) => BigInt(i)),
        size,
      ),
      attention_mask: new Tensor(
        'int64',
        BigInt64Array.from(rows, () => 1n),
        size,
      ),
      [WORDS_INPUT]: new Tensor('uint8', table, [rows.length, DIMENSIONS]),
    });
    const sum = new Float32Array(DIMENSIONS);
    if (output?.data instanceof Float32Array) {
      output.data.forEach((value, i) => {
        sum[i % DIMENSIONS] = (sum[i % DIMENSIONS] ?? 0) + value;
      });
    }
    const length = Math.hypot(...sum);
    return sum.map((value) => value / length);
  };
}
