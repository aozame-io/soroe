/**
 * 意味で探す検索のファイルを、サイトの `search/` に置く。`mise run site:build` が作る。
 * 節のベクトルは 3 つの言語の平均で、どの言語で聞いても同じ並びから探せる。
 */
import { join } from 'node:path';

import { embedAll, packVectors } from '../../packages/addon-semantic-search/src/embedAll';
import { DIMENSIONS } from '../../packages/addon-semantic-search/src/encoder';
import { modelSources } from '../../packages/addon-semantic-search/src/modelFiles';
import { FILE_LIST, fileList, pack } from '../../packages/addon-semantic-search/src/pack';
import { read } from '../../src/model/read';
import { LOCALES } from '../locales';
import { SEARCH_DIR, SHOWN_SECTIONS } from './files';
import { sectionsOf, type Section } from './sections';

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

/** 節 × 384 の並び */
async function sectionVectors(
  languages: Record<string, Section[]>,
): Promise<Int8Array<ArrayBuffer>> {
  const lists = Object.values(languages);
  const vectors = await embedAll(
    lists.flatMap((sections) =>
      sections.map(({ titles, text }) => `${titles.join(' > ')}\n${text}`),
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
  return packVectors(means);
}

export async function writeMeaningSearch(
  html: ReadonlyMap<string, string>,
  dist: string,
): Promise<void> {
  const languages = alignedSections(html);
  const vectors = await sectionVectors(languages);
  const shown = Object.entries(languages).map(([code, sections]) => {
    const list = read(SHOWN_SECTIONS, sections);
    if (list === undefined) throw new Error(`${code} の節に、長すぎる見出しがある`);
    return pack(`sections-${code === '' ? 'root' : code}`, JSON.stringify(list));
  });
  const files = await Promise.all([
    ...shown,
    pack('vectors', new Uint8Array(vectors.buffer)),
    ...Object.entries(modelSources()).map(async ([kind, file]) => pack(kind, await file.bytes())),
  ]);
  const out = join(dist, SEARCH_DIR);
  await Promise.all(files.map(({ name, bytes }) => Bun.write(join(out, name), bytes)));
  // Vite も同じ wasm を置くが、縮めたものを渡しているので読まれない
  const unused = await Array.fromAsync(new Bun.Glob('assets/ort-wasm-*.wasm').scan({ cwd: dist }));
  await Promise.all(unused.map((file) => Bun.file(join(dist, file)).delete()));
  await Bun.write(join(out, FILE_LIST), fileList(files));
}
