/**
 * 文を、意味の近さを比べられる数の並び（ベクトル）にする。ビルド（Bun）とブラウザーの両方で動く。
 * モデルは scripts/searchModel.ts が切り詰めたもの。
 */
import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm';

/** ベクトルの長さ */
export const DIMENSIONS = 384;
/** 切り詰めたモデルで、語の表の行を渡す入力の名前 */
export const WORDS_INPUT = 'embeddings.tok_embeddings.weight_quantized';
/** 表の行 0 は文の始まり、1 は終わり。語はこの行から */
export const FIRST_WORD = 2;
/** 元の表の 0 の位置（scripts/searchModel.ts が出す） */
const ZERO = 128;
/** 1 つの文から読む語の数。長い節は初めだけを読む */
const LONGEST = 160;
const HALF = DIMENSIONS / 2;

export type ModelFiles = {
  /** ONNX Runtime の wasm */
  runtime: Uint8Array<ArrayBuffer>;
  encoder: Uint8Array<ArrayBuffer>;
  /** 語の表（1 つの値が 4 ビット） */
  words: Uint8Array;
  /** 行ごとの 1 目盛りの大きさ */
  steps: Float32Array<ArrayBuffer>;
  /** 表の順に並んだ語 */
  names: readonly string[];
};

/** 言葉を、表にある語に分ける。隣どうしを、表で先に出るものからつないでいく（BPE） */
function split(word: string, order: ReadonlyMap<string, number>): string[] {
  // oxlint-disable-next-line typescript/no-misused-spread -- 表も 1 文字をコードポイントで数える
  const parts = [...word];
  // oxlint-disable-next-line no-restricted-syntax -- つなぐたびに、次につなげる組が変わる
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
  // GitHub Pages では、スレッドに要るヘッダーを付けられない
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
