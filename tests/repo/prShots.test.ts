/** Screenshots of a pull request as one page (scripts/prShots.ts). */
import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  attachments,
  commentBody,
  inlineBody,
  main,
  MARKER,
  pageHtml,
  type Taken,
} from '../../scripts/prShots';
import { parseRecipe } from '../../scripts/prShotsRecipe';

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
        steps: [],
        video: false,
      },
      {
        name: '狭い',
        catalog: 'packages/ui-catalog/dom',
        path: '/iframe.html?id=a--b',
        width: 390,
        height: 844,
        dark: true,
        fullPage: true,
        steps: [],
        video: false,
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

  test('steps before the picture, and a video of them', () => {
    const [shot] = parseRecipe(
      recipe(
        '[{"name":"a","catalog":"examples/react","path":"/","video":true,"steps":[{"click":"role=button[name=Settings]"},{"hover":"button","frame":true},{"press":"Control+K"},{"wait":300}]}]',
      ),
    );
    expect(shot?.video).toBe(true);
    expect(shot?.steps).toEqual([
      { click: 'role=button[name=Settings]', frame: false },
      { hover: 'button', frame: true },
      { press: 'Control+K' },
      { wait: 300 },
    ]);
  });

  test.each([
    '[{"evaluate":"fetch(1)"}]',
    '[{"click":""}]',
    '[{"press":"a; rm"}]',
    '[{"wait":60000}]',
    '["click"]',
    '{"click":"a"}',
    JSON.stringify(Array.from({ length: 11 }, () => ({ wait: 1 }))),
  ])('refuses the steps %s', (steps) => {
    expect(() =>
      parseRecipe(recipe(`[{"name":"a","catalog":"examples/react","path":"/","steps":${steps}}]`)),
    ).toThrow('steps');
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
  steps: [],
  video: false,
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

describe('the comment that shows the pictures itself', () => {
  const withVideo: Taken = {
    ...taken,
    results: [
      {
        ...shot,
        name: '開いたメニュー',
        steps: [{ click: 'button', frame: false }],
        video: true,
        before: 'before-1.png',
        after: 'after-1.png',
        videoBefore: 'before-1.webm',
        videoAfter: 'after-1.webm',
      },
      { ...shot, name: '新しい画面', after: 'after-2.png', note: '変更前: ビルドできなかった' },
    ],
  };

  test('pictures are named by their files, for gh to replace; videos come last, in the order told', () => {
    const body = inlineBody(withVideo, 'https://example.com/page');
    expect(body.startsWith(MARKER)).toBe(true);
    expect(body).toContain(
      '| ![開いたメニュー（変更前）](./before-1.png) | ![開いたメニュー（変更後）](./after-1.png) |',
    );
    expect(body).toContain('（操作 1 つのあと）');
    expect(body).toContain('| 撮れなかった | ![新しい画面（変更後）](./after-2.png) |');
    expect(body).toContain('（変更前: ビルドできなかった）');
    expect(body).toContain('[1 枚のページ](https://example.com/page)');
    expect(body).toContain('開いたメニュー（変更前）、開いたメニュー（変更後）');
    expect(body).not.toContain('.webm');
    expect(attachments(withVideo)).toEqual([
      'before-1.png',
      'after-1.png',
      'after-2.png',
      'before-1.webm',
      'after-1.webm',
    ]);
  });

  test('without a page and without videos, nothing is said about them', () => {
    const body = inlineBody(taken);
    expect(body).not.toContain('1 枚のページ');
    expect(body).not.toContain('動画');
  });

  test('the page plays the videos from itself', async () => {
    await Promise.all(
      ['before-1.png', 'after-1.png', 'after-2.png', 'before-1.webm', 'after-1.webm'].map((f) =>
        Bun.write(join(work, 'v', f), PNG),
      ),
    );
    const html = await pageHtml(join(work, 'v'), withVideo);
    expect(html.match(/<video controls muted src="data:video\/webm;base64,/gu)).toHaveLength(2);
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
    expect(written).toMatch(/\ninline<<END_[\w-]+\n<!-- soroe-review-shots -->/u);
    expect(written).toContain('\nfiles=before-1.png after-1.png after-2.png before-3.png\n');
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
