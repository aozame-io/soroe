/** AI が読むドキュメント: llms.txt と、ページごとの Markdown（site/llms.ts）。 */
import { describe, expect, test } from 'bun:test';

import { sidebarFromReadme } from '../../site/docs';
import { llmsText, pageMarkdown } from '../../site/llms';
import { REPO, SITE } from '../../site/meta';
import { HELP } from '../../src/cli/cliOptions';

describe('llms.txt', () => {
  const sections = sidebarFromReadme(
    '## Start\n- [Install](./start/install.md)\n## API\n- [CLI](./api/cli.md)',
  );

  test('目次の見出しごとに、Markdown のページへの絶対 URL を並べる', () => {
    expect(llmsText('https://example.com/soroe/alpha/', 'A catalog.', sections)).toBe(
      [
        '# Soroe',
        '',
        '> A catalog.',
        '',
        'Every link below is a page of the documentation as Markdown.',
        '',
        '## Start',
        '',
        '- [Install](https://example.com/soroe/alpha/start/install.md)',
        '',
        '## API',
        '',
        '- [CLI](https://example.com/soroe/alpha/api/cli.md)',
        '',
      ].join('\n'),
    );
  });

  test('CLI のヘルプが案内する場所と同じ', () => {
    expect(HELP).toContain(`${SITE}llms.txt`);
  });
});

describe('ページごとの Markdown', () => {
  const HOME = 'https://example.com/soroe/main/';
  const markdownOf = (file: string, markdown: string, version?: string): string =>
    pageMarkdown({ file, markdown, home: HOME, version });
  const bodyOf = (file: string, markdown: string, version?: string): string =>
    markdownOf(file, markdown, version).split('---\n\n')[1] ?? '';

  test('頭に、題名・URL・版を書く。まだ出していなければ、そう書く', () => {
    expect(markdownOf('api/cli.md', '# The "CLI" {#cli}\n\nText\n', '0.2.0')).toBe(
      [
        '---',
        String.raw`title: "The \"CLI\""`,
        `url: ${HOME}api/cli`,
        'soroe: 0.2.0',
        '---',
        '',
        '# The "CLI"',
        '',
        'Text',
        '',
      ].join('\n'),
    );
    const unreleased = markdownOf('ja/get-started/index.md', '# はじめに\n');
    expect(unreleased).toContain(`url: ${HOME}ja/get-started/\n`);
    expect(unreleased).toContain('soroe: main (not released on npm yet)');
  });

  test('リンクは、どこに貼っても開ける絶対 URL になる', () => {
    expect(
      bodyOf(
        'ja/api/cli.md',
        '[a](../faq.md#x) [b](#here) [c](https://example.org/) [d](../../../README.md)',
      ),
    ).toBe(
      `[a](${HOME}ja/faq.md#x) [b](#here) [c](https://example.org/) [d](${REPO}/blob/main/README.md)\n`,
    );
    expect(bodyOf('examples.md', `[demo](${SITE}demo/react/)`)).toBe(
      `[demo](${HOME}demo/react/)\n`,
    );
  });

  test('画像と動画は、その版の GitHub のファイルを指す', () => {
    const raw = 'https://raw.githubusercontent.com/aozame-io/soroe';
    const page = '![A](../images/a.png)\n\n<video\nsrc="../images/a.mp4"\n></video>';
    expect(bodyOf('api/cli.md', page, '0.2.0')).toBe(
      `![A](${raw}/v0.2.0/docs/images/a.png)\n\n<video\nsrc="${raw}/v0.2.0/docs/images/a.mp4"\n></video>\n`,
    );
    expect(bodyOf('api/cli.md', page)).toContain(`${raw}/main/docs/images/a.png`);
  });

  test('コードはそのまま残す', () => {
    const code = [
      '- In a list:',
      '',
      '  ```mdx',
      '  [a](./b.md)',
      '  ## Title {#id}',
      '  ```',
      '',
      '````md',
      '```tsx',
      '<Meta />',
      '```',
      '</div>',
      '````',
      '',
      'Write `[a](./b.md)`.',
    ].join('\n');
    expect(bodyOf('api/cli.md', code)).toBe(`${code}\n`);
  });

  test('画面と GitHub のためだけの印は消す', () => {
    const page = [
      '## 一覧 {#list}',
      '<CatalogGallery />',
      '<div class="soroe-github-only">',
      '中身',
      '</div>',
      '<!-- translated from: 0123456789ab -->',
    ].join('\n\n');
    expect(bodyOf('ja/gallery.md', page).split(/\n+/u)).toEqual(['## 一覧', '中身', '']);
  });
});
