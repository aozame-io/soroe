/** Screenshots of a pull request as one page (scripts/prShots.ts). */
import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  commentBody,
  main,
  MARKER,
  pageHtml,
  parseRecipe,
  type Taken,
} from '../../scripts/prShots';

const work = await mkdtemp(join(tmpdir(), 'soroe-pr-shots-test-'));
afterAll(() => rm(work, { recursive: true, force: true }));

const recipe = (json: string): string => `## 📸\n\n<!-- soroe-shots\n${json}\n-->\n`;
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47]);

describe('the list of screens in the PR description', () => {
  test('no list: nothing to take', () => {
    expect(parseRecipe('## 背景\n\n何もない')).toEqual([]);
  });

  test('a screen gets the usual size; its own size, dark and fullPage are kept', () => {
    const shots = parseRecipe(
      recipe(
        '[{"name":" 一覧 ","catalog":"examples/react","path":"/?path=/grid"},{"name":"狭い","catalog":"packages/ui-catalog/dom","path":"/iframe.html?id=a--b","width":390,"height":844,"dark":true,"fullPage":true}]',
      ),
    );
    expect(shots).toEqual([
      {
        name: '一覧',
        catalog: 'examples/react',
        path: '/?path=/grid',
        width: 1280,
        height: 720,
        dark: false,
        fullPage: false,
      },
      {
        name: '狭い',
        catalog: 'packages/ui-catalog/dom',
        path: '/iframe.html?id=a--b',
        width: 390,
        height: 844,
        dark: true,
        fullPage: true,
      },
    ]);
  });

  test.each([
    ['[{"name":"a","catalog":"../secrets","path":"/"}]', 'catalog'],
    ['[{"name":"a","catalog":"examples/../..","path":"/"}]', 'catalog'],
    ['[{"name":"a","catalog":"/etc","path":"/"}]', 'catalog'],
    ['[{"name":"a","catalog":"examples/react","path":"https://example.com/"}]', 'path'],
    ['[{"name":"a","catalog":"examples/react","path":"//example.com/"}]', 'path'],
    ['[{"name":"","catalog":"examples/react","path":"/"}]', 'name'],
    ['[{"name":"a","catalog":"examples/react","path":"/","width":99999}]', 'width'],
    ['[{"name":"a","catalog":"examples/react","path":"/","height":1.5}]', 'height'],
    ['["a"]', '1 件目'],
    ['{"name":"a"}', '配列'],
    ['[{"name":', 'JSON'],
  ])('refuses %s', (json, word) => {
    expect(() => parseRecipe(recipe(json))).toThrow(word);
  });

  test('refuses a list that is not closed, and one that is too long', () => {
    expect(() => parseRecipe('<!-- soroe-shots\n[]')).toThrow('-->');
    const many = Array.from({ length: 13 }, () => ({
      name: 'a',
      catalog: 'examples/react',
      path: '/',
    }));
    expect(() => parseRecipe(recipe(JSON.stringify(many)))).toThrow('12 枚まで');
  });
});

const shot = {
  catalog: 'examples/react',
  path: '/?path=/grid',
  width: 1280,
  height: 720,
  dark: false,
  fullPage: false,
};
const taken: Taken = {
  title: '画面写真: <b>題</b>',
  url: 'https://github.com/o/r/pull/1',
  results: [
    { ...shot, name: '前後とも', before: 'before-1.png', after: 'after-1.png' },
    {
      ...shot,
      name: '新しい画面',
      dark: true,
      after: 'after-2.png',
      note: '変更前: ビルドできなかった',
    },
    { ...shot, name: '消えた | 画面', before: 'before-3.png' },
    { ...shot, name: '@someone', note: '変更後: 配信が始まらなかった' },
  ],
};

describe('the page and the comment', () => {
  test('the page holds the pictures itself and reads nothing from outside', async () => {
    await Promise.all(
      ['before-1.png', 'after-1.png', 'after-2.png', 'before-3.png'].map((f) =>
        Bun.write(join(work, f), PNG),
      ),
    );
    const html = await pageHtml(work, taken);
    expect(html.match(/src="data:image\/png;base64,iVBORw==/gu)).toHaveLength(4);
    expect(html.match(/撮れませんでした/gu)).toHaveLength(4);
    expect(html).not.toMatch(/src="(?!data:)|<script|@import|url\(/u);
    expect(html).toContain('&lt;b&gt;題&lt;/b&gt;');
    expect(html).toContain('examples/react/?path=/grid · 1280×720 · dark');
    expect(html).toContain('変更前: ビルドできなかった');
  });

  test('the comment says what was taken for each screen, and links the page', () => {
    const body = commentBody(taken, 'https://github.com/o/r/actions/runs/1/artifacts/2');
    expect(body.startsWith(MARKER)).toBe(true);
    expect(body).toContain('[画面写真を開く](https://github.com/o/r/actions/runs/1/artifacts/2)');
    expect(body).toContain('| 前後とも | `examples/react/?path=/grid` | 前後とも |');
    expect(body).toContain(
      '| 新しい画面 | `examples/react/?path=/grid` | 変更後だけ（変更前: ビルドできなかった） |',
    );
    expect(body).toContain(String.raw`| 消えた \| 画面 |`);
    expect(body).toContain('変更前だけ');
    expect(body).toContain('| @\u200Bsomeone |');
    expect(body).toContain('撮れなかった（変更後: 配信が始まらなかった）');
    expect(commentBody(taken)).toContain('ページは上げられませんでした');
  });
});

describe('the command', () => {
  test('writes the page, and the comment for the next job', async () => {
    await Bun.write(join(work, 'shots.json'), JSON.stringify(taken));
    const out = join(work, 'page.html');
    expect(await main(['page', work, out])).toBe(0);
    expect(await Bun.file(out).text()).toContain('<title>画面写真: &lt;b&gt;題&lt;/b&gt;</title>');
    const output = join(work, 'output');
    await Bun.write(output, '');
    expect(await main(['comment', work, 'https://example.com/a'], output)).toBe(0);
    const written = await Bun.file(output).text();
    expect(written).toMatch(/^body<<END_[\w-]+\n<!-- soroe-review-shots -->/u);
    expect(written).toContain('(https://example.com/a)');
  });

  test('prints the comment without a file for outputs; says how to call it; refuses another shape', async () => {
    const lines: string[] = [];
    const keep = (line: string): void => void lines.push(line);
    const log = spyOn(console, 'log').mockImplementation(keep);
    const error = spyOn(console, 'error').mockImplementation(keep);
    try {
      expect(await main(['comment', work], '')).toBe(0);
      expect(lines.join('\n')).toContain(MARKER);
      expect(await main(['page', work])).toBe(2);
      expect(await main(['other', work])).toBe(2);
      expect(await main([])).toBe(2);
      const bad = join(work, 'bad');
      await Bun.write(join(bad, 'shots.json'), '[]');
      expect(await main(['comment', bad], '')).toBe(1);
      expect(lines.join('\n')).toContain('使い方');
    } finally {
      log.mockRestore();
      error.mockRestore();
    }
  });
});
