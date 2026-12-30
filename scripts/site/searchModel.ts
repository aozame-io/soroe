/**
 * ガイドの検索と意味検索のアドオンが使うモデルを、ブラウザーに送れる大きさに切り詰める（`bun scripts/site/searchModel.ts`）。
 * 出したもの（packages/addon-semantic-search/model/）はコミットする。サイトのビルドは Hugging Face に頼らず、同じモデルを使い続ける。
 * モデルを替えるときだけ動かす。
 *
 * 元は bekko-embedding-v1-a8m（MIT）。106 MB のうち 98 MB は 25 万 6 千語の表なので、
 * - 表をモデルから外し、読む文に出てくる語の行だけを毎回渡す
 * - 日本語・中国語・英語に使う語のうち、よく出るもの（番号の若いもの）だけを、4 ビットにして残す
 */
import { join, resolve } from 'node:path';

import { array, custom, object, pipe, transform, tuple } from '#vendor/valibot.js';

import {
  DIMENSIONS,
  FIRST_WORD,
  WORDS_INPUT,
} from '../../packages/addon-semantic-search/src/encoder';
import { readJson } from '../../src/shared/model/read';
import { amount, text } from '../../src/shared/model/text';

const FROM =
  'https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m/resolve/c721113d59a1d91b447450324f51c4b3332c924a/';
const MODEL = {
  file: 'onnx/model_quint8_avx2_not_recommended.onnx',
  sha256: 'ecb15e5355610feb7f5565bbaa2c77b145b78ef646942d2eae41d0f7c279f0ce',
};
const TOKENIZER = {
  file: 'tokenizer.json',
  sha256: '8bd47075711f75a143d1b78e01a41cc65c1c591b00d3cfeffc23db07adce1392',
};
const TOKENIZER_JSON = object({
  model: object({
    // record にすると、`constructor` や `prototype` という語が捨てられる
    vocab: pipe(
      custom<object>((words) => typeof words === 'object' && words !== null),
      transform((words): [string, unknown][] => Object.entries(words)),
      array(
        tuple([
          text('ModelWord', { min: 1, max: 1000 }),
          amount('ModelWordId', { min: 0, max: 1_000_000, whole: true }),
        ]),
      ),
    ),
  }),
});
const OUT = resolve(import.meta.dir, '../../packages/addon-semantic-search/model');

/** 2 文字以上の語を残す数。1 文字の語は全部残し、知らない言葉も 1 文字ずつなら読めるようにする */
const KEPT = 24_000;
const LATIN = /^▁?[ -~]+$/u;
const CJK = /^▁?[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}ー々、。・「」（）]+$/u;
const CHARACTER = /^[ -~▁\u3000-\u30FF\u4E00-\u9FFF\uFF01-\uFF9F]$/u;

async function fetched({ file, sha256 }: typeof MODEL): Promise<Uint8Array<ArrayBuffer>> {
  const local = process.env['SEARCH_MODEL_FILES'];
  const name = file.split('/').at(-1) ?? file;
  const bytes = await (
    local === undefined ? await fetch(FROM + file) : Bun.file(join(local, name))
  ).bytes();
  const found = new Bun.CryptoHasher('sha256').update(bytes).digest('hex');
  if (found !== sha256) throw new Error(`${file} の中身が決めたものと違う（${found}）`);
  return bytes;
}

type Field = { number: number; whole: Uint8Array; body: Uint8Array };

/** protobuf の数（varint）を 1 つ読む */
function varint(bytes: Uint8Array, start: number): { value: number; next: number } {
  const length = bytes.subarray(start).findIndex((byte) => byte < 128) + 1;
  const value = bytes
    .subarray(start, start + length)
    .reduce((sum, byte, i) => sum + (byte & 127) * 2 ** (7 * i), 0);
  return { value, next: start + length };
}

/** protobuf のメッセージを項目に分ける。数の項目の body は空 */
function fields(bytes: Uint8Array): Field[] {
  const found: Field[] = [];
  let at = 0;
  // oxlint-disable-next-line no-restricted-syntax -- 前の項目の長さが分からないと、次の始まりが分からない
  while (at < bytes.length) {
    const key = varint(bytes, at);
    const kind = key.value % 8;
    const first = kind === 2 || kind === 0 ? varint(bytes, key.next) : undefined;
    const from = first?.next ?? key.next;
    const sizes: Record<number, number> = { 0: 0, 1: 8, 2: first?.value ?? 0, 5: 4 };
    const to = from + (sizes[kind] ?? 0);
    found.push({
      number: Math.floor(key.value / 8),
      whole: bytes.subarray(at, to),
      body: bytes.subarray(kind === 2 ? from : to, to),
    });
    at = to;
  }
  return found;
}

function encodeVarint(value: number): number[] {
  return value < 128 ? [value] : [(value % 128) + 128, ...encodeVarint(Math.floor(value / 128))];
}
const joined = (parts: Uint8Array[]): Uint8Array<ArrayBuffer> =>
  new Uint8Array(Buffer.concat(parts));
const field = (number: number, body: Uint8Array): Uint8Array<ArrayBuffer> =>
  joined([new Uint8Array([...encodeVarint(number * 8 + 2), ...encodeVarint(body.length)]), body]);
const bytesOf = (value: string): Uint8Array => new TextEncoder().encode(value);
const read = (bytes: Uint8Array | undefined): string => new TextDecoder().decode(bytes);

const GRAPH = 7;
const INITIALIZER = 5;
const INPUT = 11;
/** 数が 1 つだけの値は raw ではなく integers に入る */
const TENSOR = { integers: 5, name: 8, raw: 9 };

/** 語の表をモデルから外して、入力に替える */
function withoutWords(model: Uint8Array): {
  encoder: Uint8Array;
  tensor: (name: string) => Uint8Array;
} {
  const parts = fields(model);
  const graph = fields(parts.find(({ number }) => number === GRAPH)?.body ?? new Uint8Array());
  const tensors = new Map(
    graph
      .filter(({ number }) => number === INITIALIZER)
      .map(({ body }) => {
        const inside = fields(body);
        return [read(inside.find(({ number }) => number === TENSOR.name)?.body), inside] as const;
      }),
  );
  const isWords = ({ number, body }: Field): boolean =>
    number === INITIALIZER &&
    read(fields(body).find((inside) => inside.number === TENSOR.name)?.body) === WORDS_INPUT;
  // ValueInfoProto: name と、型（uint8 の [語の数, 384]）
  const dimension = (body: Uint8Array): Uint8Array => field(1, body);
  const shape = joined([
    dimension(field(2, bytesOf('words'))),
    dimension(new Uint8Array([8, ...encodeVarint(DIMENSIONS)])),
  ]);
  const type = field(1, joined([new Uint8Array([8, 2]), field(2, shape)]));
  const input = field(INPUT, joined([field(1, bytesOf(WORDS_INPUT)), field(2, type)]));
  const smaller = joined([
    ...graph.filter((part) => !isWords(part)).map(({ whole }) => whole),
    input,
  ]);
  return {
    encoder: joined(
      parts.map(({ number, whole }) => (number === GRAPH ? field(GRAPH, smaller) : whole)),
    ),
    tensor: (name) => {
      const inside = tensors.get(name) ?? [];
      const body = inside.find(
        ({ number, body: value }) =>
          (number === TENSOR.raw || number === TENSOR.integers) && value.length > 0,
      )?.body;
      if (body === undefined) throw new Error(`モデルに ${name} が無い`);
      return body;
    },
  };
}

function keptWords(vocabulary: readonly (readonly [string, number])[]): [string, number][] {
  const words = vocabulary.toSorted(([, a], [, b]) => a - b);
  const common = words
    .filter(([word]) => /^..+$/u.test(word) && (LATIN.test(word) || CJK.test(word)))
    .slice(0, KEPT);
  const characters = words.filter(([word]) => CHARACTER.test(word));
  return [...new Map([...common, ...characters])].toSorted(([, a], [, b]) => a - b);
}

const [model, tokenizer] = await Promise.all([fetched(MODEL), fetched(TOKENIZER)]);
const { encoder, tensor } = withoutWords(model);
const found = readJson(TOKENIZER_JSON, new TextDecoder().decode(tokenizer));
if (found === undefined) throw new Error('tokenizer.json の形が思ったものと違う');
const { vocab } = found.model;
const ids = new Map<string, number>(vocab);
const kept = keptWords(vocab);
const table = tensor(WORDS_INPUT);
const zero = varint(tensor('embeddings.tok_embeddings.weight_zero_point'), 0).value;
// 文の始まりと終わりの行を先頭に置く
const rows = [ids.get('<bos>') ?? 0, ids.get('<eos>') ?? 0, ...kept.map(([, id]) => id)];
if (rows.length !== kept.length + FIRST_WORD) throw new Error('行の数が合わない');

const HALF = DIMENSIONS / 2;
const packed = new Uint8Array(rows.length * HALF);
/** 行ごとの 1 目盛りの大きさ（元の目盛りで数えて） */
const steps = new Float32Array(rows.length);
rows.forEach((id, row) => {
  const values = Array.from(
    table.subarray(id * DIMENSIONS, (id + 1) * DIMENSIONS),
    (v) => v - zero,
  );
  const step = Math.max(...values.map(Math.abs), 1) / 7;
  steps[row] = step;
  const small = values.map((value) => Math.round(value / step) + 7);
  packed.set(
    Array.from({ length: HALF }, (_, i) => (small[i * 2] ?? 0) + (small[i * 2 + 1] ?? 0) * 16),
    row * HALF,
  );
});
await Promise.all([
  Bun.write(join(OUT, 'encoder.onnx'), encoder),
  Bun.write(join(OUT, 'words.bin'), packed),
  Bun.write(join(OUT, 'steps.bin'), steps),
  Bun.write(join(OUT, 'words.txt'), kept.map(([word]) => word).join('\n')),
]);
console.log(`${kept.length} 語、0 の位置 ${zero}`);
