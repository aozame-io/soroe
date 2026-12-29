/** ガイドの検索の「意味の近いページ」（site/search/）。画面の動きは site/.vitepress/theme/MeaningResults.ts */
import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createEncoder, DIMENSIONS } from '../../packages/addon-semantic-search/src/encoder';
import { FileList } from '../../packages/addon-semantic-search/src/model/values';
import { readModel } from '../../packages/addon-semantic-search/src/modelFiles';
import { nearest } from '../../packages/addon-semantic-search/src/nearest';
import { wordsComeFirst } from '../../packages/addon-semantic-search/src/order';
import { FILE_LIST } from '../../packages/addon-semantic-search/src/pack';
import { writeMeaningSearch } from '../../site/search/build';
import { SEARCH_DIR, SHOWN_SECTIONS } from '../../site/search/files';
import { sectionsOf } from '../../site/search/sections';
import { read, readJson } from '../../src/model/read';

const heading = (level: number, id: string, title: string): string =>
  `<h${level} id="${id}" tabindex="-1">${title} <a class="header-anchor" href="#${id}">&#8203;</a></h${level}>`;
const page = (...parts: string[]): string => `<header>menu</header><main>${parts.join('')}</main>`;

describe('sectionsOf', () => {
  test('見出しごとに分け、上の見出しも付ける', () => {
    const html = page(
      heading(1, 'mocks', 'Mocks &amp; data'),
      '<p>Fake the network.</p>',
      heading(2, 'setup', 'Setup'),
      '<p>Add it.</p><div class="language-sh"><pre>bun add msw</pre></div>',
      heading(4, 'deep', 'Deep'),
      heading(2, 'next', 'Next'),
      '<div class="language-sh"><pre>bun dev</pre></div>',
    );
    expect(sectionsOf('ja/mocks/index.html', html)).toEqual([
      { path: 'ja/mocks/#mocks', titles: ['Mocks & data'], text: 'Fake the network.' },
      { path: 'ja/mocks/#setup', titles: ['Mocks & data', 'Setup'], text: 'Add it.' },
      { path: 'ja/mocks/#deep', titles: ['Mocks & data', 'Setup', 'Deep'], text: '' },
      { path: 'ja/mocks/#next', titles: ['Mocks & data', 'Next'], text: 'bun dev' },
    ]);
  });

  test('一覧や知らせのページは、どの言語でも載せない', () => {
    const html = page(heading(1, 'new', 'New'), '<p>…</p>');
    expect(
      ['whats-new.html', 'zh/whats-new.html', 'gallery.html'].map((f) => sectionsOf(f, html)),
    ).toEqual([[], [], []]);
  });
});

describe('wordsComeFirst', () => {
  test.each([
    'MSW',
    'staticDirs',
    'visual tests',
    '印刷',
    '差分',
    'スクリーンリーダー',
    'ダークモード',
  ])('単語（%s）なら、今の検索の結果を上のままにする', (query) => {
    expect(wordsComeFirst(query, [])).toBe(true);
  });

  test.each([
    'how do I show my team what changed',
    '変えたところだけ友達に見せたい',
    '怎么把改动给同事看',
  ])('文（%s）なら、意味の近いページを上に出す', (query) => {
    expect(wordsComeFirst(query, ['Compare before and after', '変更前後の比較'])).toBe(false);
  });

  test('文でも、見出しにそのまま載っていれば、今の検索の結果を上のままにする', () => {
    expect(wordsComeFirst('How do I report a bug?', ['FAQ > How do I report a bug?'])).toBe(true);
    expect(
      wordsComeFirst('ベースブランチと比べる', ['ビジュアルテスト > ベースブランチと比べる']),
    ).toBe(true);
  });
});

test('nearest は、近い順に 1 組 1 つずつ選ぶ', () => {
  const sections =
    read(
      SHOWN_SECTIONS,
      ['a#1', 'a#2', 'b#1', 'c#1'].map((path) => ({ path, titles: [path] })),
    ) ?? [];
  const vectors = new Int8Array([1, 0, 9, 0, 5, 0, 0, 9]);
  const found = nearest(new Float32Array([1, 0]), vectors, sections, {
    count: 2,
    groupOf: ({ path }) => path.replace(/#.*$/u, ''),
  });
  expect(found.map(({ path }) => String(path))).toEqual(['a#2', 'b#1']);
});

test('コミットしてあるモデルは、違う言語の同じ文をいちばん近いと見る', async () => {
  const embed = await createEncoder(await readModel());
  // 同じ行が同じ意味
  const languages = [
    [
      'Compare the screens before and after a change',
      'Install the tool',
      'Use dark colors at night',
    ],
    ['変更の前と後の画面を比べる', 'ツールをインストールする', '夜は暗い色にする'],
    ['比较更改前后的画面', '安装工具', '晚上使用深色'],
  ];
  const vectors = await Promise.all(
    languages.map((texts) => Promise.all(texts.map((text) => embed(text)))),
  );
  const closest = (asked: Float32Array, texts: Float32Array[]): number => {
    const scores = texts.map((text) =>
      text.reduce((sum, value, i) => sum + value * (asked[i] ?? 0), 0),
    );
    return scores.indexOf(Math.max(...scores));
  };
  const pairs = vectors.flatMap((from) =>
    vectors.map((to) => from.map((asked) => closest(asked, to))),
  );
  expect(pairs).toEqual(Array.from({ length: 9 }, () => [0, 1, 2]));
});

test('writeMeaningSearch は、どの言語でも同じ節が同じ順に並ぶファイルを作る', async () => {
  const dist = await mkdtemp(join(tmpdir(), 'soroe-guide-search-'));
  try {
    const two = (a: string, b: string): string =>
      page(heading(1, 'a', a), '<p>x</p>', heading(2, 'b', b), '<p>y</p>');
    const html = new Map([
      ['mocks.html', two('Mocks', 'Setup')],
      ['ja/mocks.html', two('モック', '準備')],
      // 訳が古くて、節が足りない
      ['zh/mocks.html', page(heading(1, 'a', '模拟'))],
    ]);
    await writeMeaningSearch(html, dist);
    const files = readJson(FileList, await Bun.file(join(dist, SEARCH_DIR, FILE_LIST)).text());
    const kinds = new Map(Object.entries(files ?? {}));
    const unpacked = async (kind: string): Promise<Uint8Array> => {
      const body = Bun.file(join(dist, SEARCH_DIR, kinds.get(kind) ?? kind)).stream();
      return new Response(body.pipeThrough(new DecompressionStream('gzip'))).bytes();
    };
    const titles = async (code: string): Promise<string[]> => {
      const text = new TextDecoder().decode(await unpacked(`sections-${code}`));
      return (readJson(SHOWN_SECTIONS, text) ?? []).map((section) => section.titles.join(' > '));
    };
    expect(await titles('root')).toEqual(['Mocks', 'Mocks > Setup']);
    expect(await titles('ja')).toEqual(['モック', 'モック > 準備']);
    expect(await titles('zh')).toEqual(['Mocks', 'Mocks > Setup']);
    expect(await unpacked('vectors')).toHaveLength(2 * DIMENSIONS);
    const { encoder } = await readModel();
    expect(await unpacked('encoder')).toEqual(encoder);
  } finally {
    await rm(dist, { recursive: true });
  }
}, 30_000);
