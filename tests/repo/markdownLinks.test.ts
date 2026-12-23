/** Markdown のリンクの検査（scripts/markdownLinks.ts。`mise run lint:md`） */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { lint } from 'markdownlint/sync';

import { anchorsOf, linkProblem, relativeLinks } from '../../scripts/markdownLinks';

describe('anchorsOf', () => {
  test('GitHub と同じ id。同じ見出しは 2 つ目から番号が付き、リンクは文字だけになる', () => {
    const text =
      '# Main `config`\n\n## Usage\n\n## Usage\n\n### See [the CLI](./cli.md#a), please\n';
    expect([...anchorsOf(text)]).toEqual(['main-config', 'usage', 'usage-1', 'see-the-cli-please']);
  });

  test('訳の見出しは {#id} だけが id になり、HTML の id も拾う', () => {
    const text = '## 設定 {#configuration}\n\n<a name="old"></a><p class="x" id="para">x</p>\n';
    expect([...anchorsOf(text)]).toEqual(['configuration', 'old', 'para']);
  });

  test('コードブロックの中の # は見出しではない（長い囲みの中の短い囲みも）', () => {
    expect([...anchorsOf('````md\n# A\n```sh\n# B\n```\n# C\n````\n# D\n')]).toEqual(['d']);
  });
});

describe('linkProblem', () => {
  let dir = '';
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'soroe-md-'));
    await mkdir(join(dir, 'guide'));
    await writeFile(join(dir, 'guide/page.md'), '# Page\n\n## Setup\n');
    await writeFile(join(dir, 'my file.png'), '');
  });
  afterAll(() => rm(dir, { recursive: true }));
  const check = (href: string, page = 'README.md'): string | undefined =>
    linkProblem(join(dir, page), href);

  test('ファイルと見出しがあれば通す', () => {
    for (const href of ['./guide/page.md', 'guide/page.md#setup', 'guide/', 'my%20file.png']) {
      expect(check(href)).toBeUndefined();
    }
    expect(check('../my%20file.png', 'guide/page.md')).toBeUndefined();
  });

  test('ファイルか見出しが無ければ知らせる', () => {
    expect(check('./guide/nope.md')).toBe('リンク先のファイルが無い');
    expect(check('./guide/page.md#nope')).toBe('リンク先に見出しが無い');
    expect(check('nope/')).toBe('リンク先のファイルが無い');
  });

  test('外の URL・同じページの中・サイトの絶対パスは見ない', () => {
    for (const href of [
      'https://example.com/x',
      'mailto:a@example.com',
      '#nope',
      '/logo.svg',
      '',
    ]) {
      expect(check(href)).toBeUndefined();
    }
  });

  test('MDX からのフォルダーへのリンクは、配信先の URL なので見ない', () => {
    expect(check('../react/', 'guide/Welcome.mdx')).toBeUndefined();
    expect(check('./nope.md', 'guide/Welcome.mdx')).toBe('リンク先のファイルが無い');
  });

  test('markdownlint の規則として、リンク・画像・参照の定義を行番号つきで知らせる', () => {
    const page = join(dir, 'README.md');
    const text = [
      '# T',
      '',
      'See [ok](./guide/page.md#setup) and [**bad**](./nope.md).',
      '',
      '![shot](./shot.png)',
      '',
      '- [ref][r]',
      '',
      '[r]: ./guide/page.md#gone',
      '',
      '`[code](./in-code.md)`',
    ].join('\n');
    const found = lint({
      strings: { [page]: text },
      customRules: [relativeLinks],
      config: { default: false, 'relative-links': true },
    })[page];
    expect(found?.map((e) => [e.lineNumber, e.errorContext, e.errorDetail])).toEqual([
      [3, './nope.md', 'リンク先のファイルが無い'],
      [5, './shot.png', 'リンク先のファイルが無い'],
      [9, './guide/page.md#gone', 'リンク先に見出しが無い'],
    ]);
  });
});
