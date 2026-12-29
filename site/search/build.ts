/**
 * 意味で探す検索のファイルを、サイトの `search/` に置く。`mise run site:build` が作る。
 * 節のベクトルは 3 つの言語の平均で、どの言語で聞いても同じ並びから探せる。
 */
import { join } from 'node:path';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

import { read } from '../../src/model/read';
import { LOCALES } from '../locales';
import { DIMENSIONS } from './encoder';
import { INDEX, SEARCH_DIR, SHOWN_SECTIONS } from './files';
import { readModel } from './modelFiles';
import { sectionsOf, type Section } from './sections';

/** 節の文は初めだけを読む（モデルが読むのも初めの 160 語まで） */
const READ = 1500;
const compress = promisify(gzip);

/** `texts` を 1 つの worker で計算する */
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
  worker.postMessage(texts);
  try {
    return await promise;
  } finally {
    worker.terminate();
  }
}

async function embedAll(texts: readonly string[]): Promise<Float32Array[]> {
  const count = Math.min(navigator.hardwareConcurrency, 8);
  const parts = await Promise.all(
    Array.from({ length: count }, (_, i) => embedPart(texts.filter((__, at) => at % count === i))),
  );
  return texts.map((_, at) => parts[at % count]?.[Math.floor(at / count)] ?? new Float32Array());
}

/** 言語ごとの節。どの言語も、同じ節が同じ順に並ぶ */
function alignedSections(html: ReadonlyMap<string, string>): Record<string, Section[]> {
  const files = [...html.keys()].toSorted();
  const codes = Object.keys(LOCALES);
  const source = files.filter((file) => !codes.some((code) => file.startsWith(`${code}/`)));
  const inLanguage = (code: string): Section[][] =>
    source.map((file) => {
      const path = code === '' ? file : `${code}/${file}`;
      return sectionsOf(path, html.get(path) ?? '');
    });
  const original = inLanguage('');
  return Object.fromEntries(
    ['', ...codes].map((code) => [
      code,
      // 訳が古くて節の数が違うページは、原文を出す
      inLanguage(code).flatMap((sections, i) => {
        const same = original[i] ?? [];
        return sections.length === same.length ? sections : same;
      }),
    ]),
  );
}

/** 節 × 384 の並び。全部に同じ倍率を掛けて 8 ビットにする（近さの順は変わらない） */
async function sectionVectors(
  languages: Record<string, Section[]>,
): Promise<Int8Array<ArrayBuffer>> {
  const lists = Object.values(languages);
  const vectors = await embedAll(
    lists.flatMap((sections) =>
      sections.map(({ titles, text }) => `${titles.join(' > ')}\n${text.slice(0, READ)}`),
    ),
  );
  const count = lists[0]?.length ?? 0;
  const means = Array.from({ length: count }, (_, row) => {
    const sum = new Float32Array(DIMENSIONS).map((__, i) =>
      lists.reduce((total, ___, list) => total + (vectors[list * count + row]?.[i] ?? 0), 0),
    );
    const length = Math.hypot(...sum);
    return sum.map((value) => value / length);
  });
  const largest = means.reduce(
    (max, mean) => mean.reduce((m, v) => Math.max(m, Math.abs(v)), max),
    0,
  );
  const packed = new Int8Array(count * DIMENSIONS);
  means.forEach((mean, row) => {
    packed.set(
      mean.map((value) => Math.round((value / largest) * 127)),
      row * DIMENSIONS,
    );
  });
  return packed;
}

/** GitHub Pages は知らない種類のファイルを縮めないので、縮めてから置く */
export async function writeMeaningSearch(
  html: ReadonlyMap<string, string>,
  dist: string,
): Promise<void> {
  const languages = alignedSections(html);
  const [vectors, model] = await Promise.all([sectionVectors(languages), readModel()]);
  const put = async (kind: string, bytes: Uint8Array | string) => {
    const packed = await compress(bytes, { level: 9 });
    const name = `${kind}-${new Bun.CryptoHasher('sha256').update(packed).digest('hex').slice(0, 12)}.gz`;
    await Bun.write(join(dist, SEARCH_DIR, name), packed);
    return [kind, name] as const;
  };
  const shown = Object.entries(languages).map(([code, sections]) => {
    const list = read(SHOWN_SECTIONS, sections);
    if (list === undefined) throw new Error(`${code} の節に、長すぎる見出しがある`);
    return put(`sections-${code === '' ? 'root' : code}`, JSON.stringify(list));
  });
  const names = await Promise.all([
    ...shown,
    put('vectors', new Uint8Array(vectors.buffer)),
    put('runtime', model.runtime),
    put('encoder', model.encoder),
    put('words', model.words),
    put('steps', new Uint8Array(model.steps.buffer)),
    put('names', JSON.stringify(model.names)),
  ]);
  // Vite も同じ wasm を置くが、縮めたものを渡しているので読まれない
  const unused = await Array.fromAsync(new Bun.Glob('assets/ort-wasm-*.wasm').scan({ cwd: dist }));
  await Promise.all(unused.map((file) => Bun.file(join(dist, file)).delete()));
  await Bun.write(join(dist, SEARCH_DIR, INDEX), JSON.stringify(Object.fromEntries(names)));
}
